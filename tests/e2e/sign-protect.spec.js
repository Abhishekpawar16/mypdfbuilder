import { expect, test } from '@playwright/test';
import fs from 'node:fs/promises';
import { PDFDocument, StandardFonts, degrees } from 'pdf-lib';

const getDocument = async (options) => (await import('pdfjs-dist/legacy/build/pdf.mjs')).getDocument(options).promise;

async function sample(pages = 2, rotate = 0) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (let i = 1; i <= pages; i++) {
    const page = doc.addPage([400, 600]);
    page.drawText(`Agreement page ${i}`, { x: 40, y: 540, size: 18, font });
    if (rotate) page.setRotation(degrees(rotate));
  }
  return Buffer.from(await doc.save());
}
const pdfFile = (buffer, name = 'contract.pdf') => ({ name, mimeType: 'application/pdf', buffer });
async function upload(page, label, file) {
  await expect(page.getByRole('button', { name: 'Choose files' })).toBeEnabled();
  await page.getByLabel(label).setInputFiles(file);
}
async function download(page, button) {
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: button }).click()]);
  return { name: file.suggestedFilename(), bytes: await fs.readFile(await file.path()) };
}
const text = async (pdf, number) => (await (await pdf.getPage(number)).getTextContent()).items.map((item) => item.str).join('');

/** Boxes of images painted on a page, measured on the page as a viewer displays it. */
async function imageBoxes(bytes, number) {
  const { OPS, Util } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const pdf = await getDocument({ data: new Uint8Array(bytes) });
  const page = await pdf.getPage(number);
  const view = page.getViewport({ scale: 1 });
  const { fnArray, argsArray } = await page.getOperatorList();
  let matrix = [1, 0, 0, 1, 0, 0];
  const stack = [];
  const boxes = [];
  fnArray.forEach((fn, i) => {
    if (fn === OPS.save) stack.push(matrix);
    else if (fn === OPS.restore) matrix = stack.pop();
    else if (fn === OPS.transform) matrix = Util.transform(matrix, argsArray[i]);
    else if (fn === OPS.paintImageXObject) {
      const points = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y]) => {
        const userX = matrix[0] * x + matrix[2] * y + matrix[4], userY = matrix[1] * x + matrix[3] * y + matrix[5];
        const [vx, vy] = view.convertToViewportPoint(userX, userY);
        return [vx / view.width, vy / view.height, x, y];
      });
      const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
      // In image space (0,1) is the top-left corner; upright output keeps it at the top left.
      const topLeft = points[2];
      boxes.push({ x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys), upright: topLeft[0] <= Math.min(...xs) + 0.001 && topLeft[1] <= Math.min(...ys) + 0.001 });
    }
  });
  return boxes;
}

async function drawSignature(page) {
  // The cookie notice sits over the lower part of the screen until it is answered.
  const notice = page.getByRole('button', { name: 'Reject Non-Essential' });
  if (await notice.isVisible()) await notice.click();
  const pad = page.getByLabel('Draw your signature here');
  await pad.scrollIntoViewIfNeeded();
  const box = await pad.boundingBox();
  await page.mouse.move(box.x + 30, box.y + box.height / 2);
  await page.mouse.down();
  for (let i = 1; i <= 10; i++) await page.mouse.move(box.x + 30 + i * 18, box.y + box.height / 2 + (i % 2 ? -20 : 20));
  await page.mouse.up();
}
const placedBox = async (page) => {
  const item = await page.getByTestId('placed-signature').last().boundingBox();
  const stage = await page.getByTestId('sign-stage').boundingBox();
  return { x: (item.x - stage.x) / stage.width, y: (item.y - stage.y) / stage.height, w: item.width / stage.width, h: item.height / stage.height };
};
const near = (actual, expected) => { for (const key of ['x', 'y', 'w', 'h']) expect(Math.abs(actual[key] - expected[key]), key).toBeLessThan(0.02); };

test('draw, move, resize, undo and sign more than one page', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  await page.goto('/sign-pdf/');
  await upload(page, 'Choose a PDF to sign', pdfFile(await sample(3)));
  await drawSignature(page);
  await page.getByRole('button', { name: 'Add to this page' }).click();
  const start = await placedBox(page);

  const item = page.getByTestId('placed-signature');
  await item.scrollIntoViewIfNeeded();
  let box = await item.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 - 80, box.y + box.height / 2 - 120, { steps: 5 });
  await page.mouse.up();
  const moved = await placedBox(page);
  expect(moved.x).toBeLessThan(start.x);
  expect(moved.y).toBeLessThan(start.y);

  const handle = await page.getByTestId('resize-handle').boundingBox();
  await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
  await page.mouse.down();
  await page.mouse.move(handle.x + 50, handle.y + handle.height / 2, { steps: 5 });
  await page.mouse.up();
  const resized = await placedBox(page);
  expect(resized.w).toBeGreaterThan(moved.w);

  await page.getByRole('button', { name: 'Undo' }).click();
  near(await placedBox(page), moved);
  await page.getByRole('button', { name: 'Redo' }).click();
  near(await placedBox(page), resized);

  await page.getByRole('button', { name: 'Next page' }).click();
  await page.getByRole('button', { name: 'Next page' }).click();
  await page.getByRole('button', { name: 'Add to this page' }).click();
  const third = await placedBox(page);
  await expect(page.getByText('Signed pages: 1, 3')).toBeVisible();

  const result = await download(page, 'Download Signed PDF');
  expect(result.name).toBe('contract-signed.pdf');
  const pdf = await getDocument({ data: new Uint8Array(result.bytes) });
  expect(pdf.numPages).toBe(3);
  for (let i = 1; i <= 3; i++) expect(await text(pdf, i)).toBe(`Agreement page ${i}`);
  const first = await imageBoxes(result.bytes, 1);
  expect(first).toHaveLength(1);
  near(first[0], resized);
  expect(await imageBoxes(result.bytes, 2)).toHaveLength(0);
  near((await imageBoxes(result.bytes, 3))[0], third);
  expect(errors).toEqual([]);
});

for (const rotation of [90, 180, 270]) {
  test(`typed signature is upright and in place on a page rotated ${rotation} degrees`, async ({ page }) => {
    await page.goto('/sign-pdf/');
    await upload(page, 'Choose a PDF to sign', pdfFile(await sample(1, rotation)));
    await page.getByRole('button', { name: 'Type', exact: true }).click();
    await page.getByLabel('Your name').fill('Asha Verma');
    await page.getByRole('button', { name: 'Add to this page' }).click();
    const shown = await placedBox(page);
    const [signature] = await imageBoxes((await download(page, 'Download Signed PDF')).bytes, 1);
    near(signature, shown);
    expect(signature.upright).toBe(true);
  });
}

test('uploaded signature image can be cropped and copied to all pages', async ({ page }) => {
  await page.goto('/sign-pdf/');
  await upload(page, 'Choose a PDF to sign', pdfFile(await sample(3)));
  const png = await page.evaluate(() => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 300, height: 100 });
    const context = canvas.getContext('2d');
    context.fillStyle = '#fff'; context.fillRect(0, 0, 300, 100);
    context.fillStyle = '#000'; context.fillRect(60, 40, 180, 20);
    return canvas.toDataURL('image/png').split(',')[1];
  });
  await page.getByRole('button', { name: 'Upload image' }).click();
  await page.getByLabel('PNG or JPG signature image').setInputFiles({ name: 'sign.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
  const preview = page.getByRole('img', { name: 'Signature preview' });
  await expect(preview).toBeVisible();
  // The white paper is removed, leaving only the 180 x 20 ink.
  await expect.poll(() => preview.evaluate((image) => [image.naturalWidth, image.naturalHeight])).toEqual([180, 20]);
  await page.getByLabel('Crop left').fill('40');
  await expect.poll(() => preview.evaluate((image) => image.naturalWidth)).toBe(120);
  await page.getByRole('button', { name: 'Add to this page' }).click();
  await page.getByRole('button', { name: 'Copy to all pages' }).click();
  await expect(page.getByText('Signed pages: 1, 2, 3')).toBeVisible();
  const { bytes } = await download(page, 'Download Signed PDF');
  for (let i = 1; i <= 3; i++) expect(await imageBoxes(bytes, i)).toHaveLength(1);
});

test('sign rejects files that are not PDFs', async ({ page }) => {
  await page.goto('/sign-pdf/');
  await upload(page, 'Choose a PDF to sign', pdfFile(Buffer.from('just text'), 'fake.pdf'));
  await expect(page.getByRole('alert')).toHaveText('This is not a PDF file.');
  await upload(page, 'Choose a PDF to sign', pdfFile(Buffer.from('%PDF-1.7 broken'), 'broken.pdf'));
  await expect(page.getByRole('alert')).toHaveText('This file could not be read as a PDF. It may be damaged.');
});

test('protect makes an AES-256 PDF that unlock can open only with the right password', async ({ page }) => {
  const password = 'Pärol @1 long pass';
  const logged = [];
  page.on('console', (message) => logged.push(message.text()));
  const requests = [];
  page.on('request', (request) => requests.push(`${request.method()} ${request.url()} ${request.postData() || ''}`));
  await page.goto('/protect-pdf/');
  await upload(page, 'Choose a PDF to protect', pdfFile(await sample(2)));
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByLabel('Confirm password').fill('different');
  await page.getByRole('button', { name: 'Protect & Download PDF' }).click();
  await expect(page.getByRole('alert')).toHaveText('The passwords do not match.');
  await page.getByLabel('Confirm password').fill(password);
  const locked = await download(page, 'Protect & Download PDF');
  expect(locked.name).toBe('contract-protected.pdf');
  await expect(page.getByLabel('Password', { exact: true })).toHaveValue('');
  expect(locked.bytes.toString('latin1')).toContain('/AESV3');
  await expect(getDocument({ data: new Uint8Array(locked.bytes) })).rejects.toThrow(/password/i);
  await expect(getDocument({ data: new Uint8Array(locked.bytes), password: 'wrong' })).rejects.toThrow(/password/i);
  const opened = await getDocument({ data: new Uint8Array(locked.bytes), password });
  expect(opened.numPages).toBe(2);
  expect(await text(opened, 2)).toBe('Agreement page 2');

  const stored = await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, document.cookie, location.href]));
  for (const secret of [password, encodeURIComponent(password)]) {
    expect(stored).not.toContain(secret);
    expect(logged.join('\n')).not.toContain(secret);
    expect(requests.join('\n')).not.toContain(secret);
  }
  expect(requests.filter((request) => !request.startsWith('GET '))).toEqual([]);
  // The encryption engine prints details that include the password; none of it may reach the console.
  expect(logged.join('\n')).not.toMatch(/User password|encryption method|invalid password/i);

  // Already protected
  await upload(page, 'Choose a PDF to protect', pdfFile(locked.bytes));
  await page.getByLabel('Password', { exact: true }).fill('another-password');
  await page.getByLabel('Confirm password').fill('another-password');
  await page.getByRole('button', { name: 'Protect & Download PDF' }).click();
  await expect(page.getByRole('alert')).toContainText('already encrypted');

  await page.goto('/unlock-pdf/');
  await upload(page, 'Choose a PDF to unlock', pdfFile(locked.bytes));
  await page.getByLabel('PDF password').fill('wrong');
  await page.getByRole('button', { name: 'Unlock & Download PDF' }).click();
  await expect(page.getByRole('alert')).toHaveText('That password is not correct.');
  await page.getByLabel('PDF password').fill(password);
  const unlocked = await download(page, 'Unlock & Download PDF');
  const plain = await getDocument({ data: new Uint8Array(unlocked.bytes) });
  expect(plain.numPages).toBe(2);
  expect(await text(plain, 1)).toBe('Agreement page 1');

  await upload(page, 'Choose a PDF to unlock', pdfFile(unlocked.bytes));
  await page.getByLabel('PDF password').fill('anything');
  await page.getByRole('button', { name: 'Unlock & Download PDF' }).click();
  await expect(page.getByRole('alert')).toContainText('not password protected');

  // Sign PDF explains what to do with a locked file.
  await page.goto('/sign-pdf/');
  await upload(page, 'Choose a PDF to sign', pdfFile(locked.bytes));
  await expect(page.getByRole('alert')).toContainText('password protected');
});

test('new tools fit a phone screen and sign by touch', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  for (const [route, label] of [['sign-pdf', 'Choose a PDF to sign'], ['protect-pdf', 'Choose a PDF to protect'], ['unlock-pdf', 'Choose a PDF to unlock']]) {
    await page.goto(`/${route}/`);
    await upload(page, label, pdfFile(await sample(2)));
    if (route === 'sign-pdf') {
      await drawSignature(page);
      await page.getByRole('button', { name: 'Add to this page' }).tap();
      await expect(page.getByTestId('placed-signature')).toBeVisible();
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), route).toBeLessThanOrEqual(0);
  }
  await context.close();
});

test('the size control changes how large a typed signature is placed', async ({ page }) => {
  await page.goto('/sign-pdf/');
  await upload(page, 'Choose a PDF to sign', pdfFile(await sample(1)));
  await page.getByRole('button', { name: 'Type', exact: true }).click();
  await page.getByLabel('Your name').fill('Asha Verma');
  const widths = [];
  for (const size of ['20', '50']) {
    await page.getByLabel('Size on page').fill(size);
    await page.getByRole('button', { name: 'Add to this page' }).click();
    widths.push((await placedBox(page)).w);
  }
  near({ x: widths[0], y: widths[1], w: 0, h: 0 }, { x: 0.2, y: 0.5, w: 0, h: 0 });
});
