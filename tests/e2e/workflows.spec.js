import { test, expect } from '@playwright/test';
import { PDFDocument, rgb } from 'pdf-lib';
import JSZip from 'jszip';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

let fixtures;

test.beforeAll(async () => {
  fixtures = await fs.mkdtemp(path.join(os.tmpdir(), 'mypdfbuilder-e2e-'));

  for (const [name, pageCount] of [['first.pdf', 1], ['two-pages.pdf', 2]]) {
    const pdf = await PDFDocument.create();
    pdf.setTitle('MyPDFBuilder test metadata');
    pdf.setAuthor('Workflow test');
    for (let index = 0; index < pageCount; index += 1) {
      const page = pdf.addPage([300, 400]);
      page.drawText(`Browser test page ${index + 1}`, {
        x: 30,
        y: 340,
        size: 16,
        color: rgb(0.1, 0.1, 0.2),
      });
    }
    await fs.writeFile(path.join(fixtures, name), await pdf.save());
  }

  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/8vkAAAAASUVORK5CYII=',
    'base64',
  );
  await fs.writeFile(path.join(fixtures, 'photo-a.png'), png);
  await fs.writeFile(path.join(fixtures, 'photo-b.png'), png);
  await fs.writeFile(path.join(fixtures, 'note.txt'), 'Text imported in the browser test.');
  await fs.writeFile(path.join(fixtures, 'table.csv'), 'Name,Value\nAlpha,12\nBeta,34\n');
  await fs.writeFile(path.join(fixtures, 'report.html'), '<h1>HTML fixture</h1><p>HTML conversion text.</p>');

  const docx = new JSZip();
  docx.file('[Content_Types].xml', '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
  docx.folder('_rels').file('.rels', '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
  docx.folder('word').file('document.xml', '<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>DOCX fixture text.</w:t></w:r></w:p><w:sectPr/></w:body></w:document>');
  await fs.writeFile(path.join(fixtures, 'report.docx'), await docx.generateAsync({ type: 'nodebuffer' }));

  const pptx = new JSZip();
  pptx.file('ppt/slides/slide1.xml', '<?xml version="1.0"?><p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:cSld><p:spTree><p:sp><p:txBody><a:p><a:r><a:t>Slide fixture text</a:t></a:r></a:p></p:txBody></p:sp></p:spTree></p:cSld></p:sld>');
  await fs.writeFile(path.join(fixtures, 'slides.pptx'), await pptx.generateAsync({ type: 'nodebuffer' }));
});

test.afterAll(async () => {
  if (fixtures) await fs.rm(fixtures, { recursive: true, force: true });
});

const toolRoutes = [
  ['text-to-pdf', 'Text to PDF'],
  ['jpg-to-pdf', 'JPG to PDF'],
  ['merge-pdf', 'Merge PDF'],
  ['split-pdf', 'Split PDF'],
  ['compress-pdf', 'Compress PDF'],
  ['pdf-to-jpg', 'PDF to JPG'],
  ['pdf-to-text', 'PDF to Text'],
  ['html-to-pdf', 'HTML to PDF'],
  ['word-to-pdf', 'Word to PDF'],
  ['powerpoint-to-pdf', 'PowerPoint to PDF'],
  ['excel-to-pdf', 'Excel to PDF'],
  ['pdf-to-word', 'PDF to Word'],
  ['pdf-to-powerpoint', 'PDF to PowerPoint'],
  ['pdf-to-excel', 'PDF to Excel'],
  ['pdf-to-pdfa', 'PDF Archive Metadata'],
  ['edit-pdf', 'Edit PDF'],
];

test('every direct tool URL opens its matching workflow', async ({ page }) => {
  for (const [slug, heading] of toolRoutes) {
    const response = await page.goto(`/${slug}/`);
    expect(response.status(), slug).toBe(200);
    await expect(page.locator('#generator h2').first()).toHaveText(heading);
    await expect(page.getByRole('button', { name: 'Choose files', exact: true })).toBeInViewport();
    expect(new URL(page.url()).pathname).toBe(`/${slug}/`);
  }
});

test('tool tabs keep URL, browser history, and file selection in sync', async ({ page }) => {
  await page.goto('/merge-pdf/');

  const chooseFile = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Choose files', exact: true }).click();
  const chooser = await chooseFile;
  await chooser.setFiles([path.join(fixtures, 'first.pdf'), path.join(fixtures, 'two-pages.pdf')]);
  await expect(page.locator('#generator ul li')).toHaveCount(2);
  await page.locator('#generator ul li').nth(1).getByRole('button').nth(0).click();
  await expect(page.locator('#generator ul li').nth(0)).toContainText('two-pages.pdf');
  await expect(page.locator('#generator ul li').nth(1)).toContainText('first.pdf');
  expect(new URL(page.url()).pathname).toBe('/merge-pdf/');

  const activeInput = page.locator('#generator input[type="file"]').first();
  await activeInput.setInputFiles(path.join(fixtures, 'first.pdf'));
  await expect(page.locator('#generator ul li')).toHaveCount(3);
  await page.locator('#generator ul li').nth(2).getByRole('button').nth(2).click();
  await expect(page.locator('#generator ul li')).toHaveCount(2);

  const [mergeDownload] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Merge & Download PDF' }).click(),
  ]);
  expect(mergeDownload.suggestedFilename()).toBe('merged-mypdfbuilder.pdf');
  const mergedPdf = await PDFDocument.load(await fs.readFile(await mergeDownload.path()));
  expect(mergedPdf.getPageCount()).toBe(3);
  expect(new URL(page.url()).pathname).toBe('/merge-pdf/');

  await page.locator('#generator').getByRole('button', { name: 'JPG to PDF', exact: true }).click();
  await page.waitForURL('**/jpg-to-pdf/');
  await page.goBack();
  await page.waitForURL('**/merge-pdf/');
  await expect(page.locator('#generator h2').first()).toHaveText('Merge PDF');
  await expect(page.locator('#generator ul li')).toHaveCount(0);
  await page.goForward();
  await page.waitForURL('**/jpg-to-pdf/');

  await page.locator('#generator input[type="file"]').first().setInputFiles([
    path.join(fixtures, 'photo-a.png'),
    path.join(fixtures, 'photo-b.png'),
  ]);
  await expect(page.locator('#generator img[alt^="photo-"]')).toHaveCount(2);
  expect(new URL(page.url()).pathname).toBe('/jpg-to-pdf/');
  const [imageDownload] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Convert to PDF' }).click(),
  ]);
  expect(imageDownload.suggestedFilename()).toBe('images-mypdfbuilder.pdf');
  expect(new URL(page.url()).pathname).toBe('/jpg-to-pdf/');
});

test('Split PDF and Text to PDF keep their selected routes after file input', async ({ page }) => {
  await page.goto('/split-pdf/');
  await page.locator('#generator input[type="file"]').first().setInputFiles(path.join(fixtures, 'two-pages.pdf'));
  await expect(page.getByText(/two-pages\.pdf \(2 pages\)/)).toBeVisible();
  await page.locator('#generator input[type="text"]').fill('1-1');
  const [splitDownload] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Extract & Download PDF' }).click(),
  ]);
  expect(splitDownload.suggestedFilename()).toBe('split-two-pages.pdf');
  expect(new URL(page.url()).pathname).toBe('/split-pdf/');

  await page.goto('/text-to-pdf/');
  await page.locator('#generator input[type="file"]').first().setInputFiles(path.join(fixtures, 'note.txt'));
  await expect(page.locator('#generator textarea[aria-label="Document text editor"]')).toHaveValue(
    'Text imported in the browser test.',
  );
  expect(new URL(page.url()).pathname).toBe('/text-to-pdf/');
  const [textDownload] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Generate & Download PDF' }).click(),
  ]);
  expect(textDownload.suggestedFilename()).toMatch(/\.pdf$/i);
});

test('the shared chooser is the only visible PDF picker and preserves the active tool', async ({ page }) => {
  await page.goto('/compress-pdf/');
  await expect(page.getByRole('button', { name: 'Choose files', exact: true })).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Choose files', exact: true })).toBeInViewport();
  const activeInput = page.locator('#generator input[type="file"]');
  await expect(activeInput).toHaveCount(1);
  await expect(activeInput).toHaveAttribute('accept', '.pdf,application/pdf');

  const chooserEvent = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Choose files', exact: true }).click();
  const chooser = await chooserEvent;
  await chooser.setFiles(path.join(fixtures, 'first.pdf'));
  await expect(page.getByText(/first\.pdf \(.+\)/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Compress & Download PDF' })).toBeEnabled();
  expect(new URL(page.url()).pathname).toBe('/compress-pdf/');

  await page.goto('/text-to-pdf/');
  await expect(page.getByRole('button', { name: 'Choose files', exact: true })).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Upload TXT File' })).toHaveCount(0);
});

test('the shared chooser selects the right file type and workflow for every tool', async ({ page }) => {
  const cases = [
    ['text-to-pdf', 'note.txt', '.txt,text/plain', 'editor'],
    ['jpg-to-pdf', 'photo-a.png', '.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp', 'image'],
    ['merge-pdf', 'first.pdf', '.pdf,application/pdf', 'merge'],
    ['split-pdf', 'two-pages.pdf', '.pdf,application/pdf', 'split'],
    ['compress-pdf', 'first.pdf', '.pdf,application/pdf', 'compress'],
    ['pdf-to-jpg', 'first.pdf', '.pdf,application/pdf', 'pdf-to-jpg'],
    ['pdf-to-text', 'first.pdf', '.pdf,application/pdf', 'pdf-to-text'],
    ['html-to-pdf', 'report.html', '.html,.htm,text/html', 'html'],
    ['word-to-pdf', 'report.docx', '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'word'],
    ['powerpoint-to-pdf', 'slides.pptx', '.pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation', 'powerpoint'],
    ['excel-to-pdf', 'table.csv', '.xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv', 'excel'],
    ['pdf-to-word', 'first.pdf', '.pdf,application/pdf', 'pdf-to-word'],
    ['pdf-to-powerpoint', 'first.pdf', '.pdf,application/pdf', 'pdf-to-powerpoint'],
    ['pdf-to-excel', 'first.pdf', '.pdf,application/pdf', 'pdf-to-excel'],
    ['pdf-to-pdfa', 'first.pdf', '.pdf,application/pdf', 'pdfa'],
    ['edit-pdf', 'two-pages.pdf', '.pdf,application/pdf', 'edit'],
  ];

  for (const [slug, fileName, expectedAccept, workflow] of cases) {
    await page.goto(`/${slug}/`);
    await expect(page.getByRole('button', { name: 'Choose files', exact: true })).toBeInViewport();
    await expect(page.locator('#generator input[type="file"]')).toHaveCount(1);
    await expect(page.locator('#generator input[type="file"]')).toHaveAttribute('accept', expectedAccept);
    const chooserEvent = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: 'Choose files', exact: true }).click();
    const chooser = await chooserEvent;
    await chooser.setFiles(path.join(fixtures, fileName));

    if (workflow === 'editor') await expect(page.locator('#generator textarea[aria-label="Document text editor"]')).toHaveValue('Text imported in the browser test.');
    if (workflow === 'image') await expect(page.locator('#generator img[alt="photo-a.png"]')).toBeVisible();
    if (workflow === 'merge') await expect(page.locator('#generator ul li')).toContainText('first.pdf');
    if (workflow === 'split') await expect(page.getByText(/two-pages\.pdf \(2 pages\)/)).toBeVisible();
    if (workflow === 'compress') await expect(page.getByText(/first\.pdf \(.+\)/)).toBeVisible();
    if (workflow === 'pdf-to-jpg') await expect(page.getByRole('img', { name: 'Page 1' })).toBeVisible();
    if (workflow === 'pdf-to-text') await expect(page.locator('#generator textarea[readonly]')).toContainText('Browser test page 1');
    if (workflow === 'html') await expect(page.locator('#html-to-pdf-input')).toContainText('HTML conversion text.');
    if (workflow === 'word') await expect(page.locator('#generator textarea')).toContainText('DOCX fixture text.');
    if (workflow === 'powerpoint') await expect(page.getByText(/Loaded "slides\.pptx" \(1 slides\)/)).toBeVisible();
    if (workflow === 'excel') await expect(page.getByText(/Loaded "table\.csv" \(1 sheet\(s\)\)/)).toBeVisible();
    if (workflow === 'pdf-to-word') await expect(page.getByText(/first\.pdf \(.+\)/)).toBeVisible();
    if (workflow === 'pdf-to-powerpoint') await expect(page.getByText(/first\.pdf \(.+\)/)).toBeVisible();
    if (workflow === 'pdf-to-excel') await expect(page.getByText(/first\.pdf \(.+\)/)).toBeVisible();
    if (workflow === 'pdfa') await expect(page.getByText(/first\.pdf \(.+\)/)).toBeVisible();
    if (workflow === 'edit') await expect(page.getByText(/two-pages\.pdf \(.+\)/)).toBeVisible();
    expect(new URL(page.url()).pathname).toBe(`/${slug}/`);
  }
});

test('image-to-PDF uses the selected page size, orientation, and custom dimensions', async ({ page }) => {
  const cases = [
    { size: 'a4', orientation: 'portrait', width: 595.28, height: 841.89 },
    { size: 'a4', orientation: 'landscape', width: 841.89, height: 595.28 },
    { size: 'letter', orientation: 'portrait', width: 612, height: 792 },
    { size: 'legal', orientation: 'portrait', width: 612, height: 1008 },
    { size: 'original', margin: '0', width: 0.75, height: 0.75 },
    { size: 'custom', customWidth: '200', customHeight: '300', width: 566.93, height: 850.39 },
  ];

  for (const item of cases) {
    await page.goto('/jpg-to-pdf/');
    const chooserEvent = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: 'Choose files', exact: true }).click();
    const chooser = await chooserEvent;
    await chooser.setFiles(path.join(fixtures, 'photo-a.png'));
    await page.getByLabel('Page size').selectOption(item.size);
    if (item.orientation) await page.getByLabel('Orientation').selectOption(item.orientation);
    if (item.margin) await page.getByLabel('Margins (mm)').selectOption(item.margin);
    if (item.customWidth) {
      await page.getByLabel('Page width (mm)').fill(item.customWidth);
      await page.getByLabel('Page height (mm)').fill(item.customHeight);
    }

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Convert to PDF' }).click(),
    ]);
    const pdf = await PDFDocument.load(await fs.readFile(await download.path()));
    const { width, height } = pdf.getPage(0).getSize();
    expect(width).toBeCloseTo(item.width, 1);
    expect(height).toBeCloseTo(item.height, 1);
    expect(pdf.getPageCount()).toBe(1);
  }
});

test('compression options preserve or remove metadata as selected', async ({ page }) => {
  await page.goto('/compress-pdf/');
  const removeMetadata = page.getByLabel('Remove document metadata');
  await expect(removeMetadata).toBeChecked();
  const chooserEvent = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Choose files', exact: true }).click();
  const chooser = await chooserEvent;
  await chooser.setFiles(path.join(fixtures, 'first.pdf'));

  const [strippedDownload] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Compress & Download PDF' }).click(),
  ]);
  const stripped = await PDFDocument.load(await fs.readFile(await strippedDownload.path()));
  expect(stripped.getTitle()).toBe('');

  await page.goto('/compress-pdf/');
  await page.getByLabel('Remove document metadata').uncheck();
  await page.getByLabel('Use PDF object stream compression').uncheck();
  const secondChooserEvent = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Choose files', exact: true }).click();
  await (await secondChooserEvent).setFiles(path.join(fixtures, 'first.pdf'));
  const [preservedDownload] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Compress & Download PDF' }).click(),
  ]);
  const preserved = await PDFDocument.load(await fs.readFile(await preservedDownload.path()));
  expect(preserved.getTitle()).toBe('MyPDFBuilder test metadata');
});

test('drag and drop routes supported files to the active tool and rejects mismatches', async ({ page }) => {
  const imageBytes = (await fs.readFile(path.join(fixtures, 'photo-a.png'))).toString('base64');
  await page.goto('/jpg-to-pdf/');
  const acceptedDrop = await page.evaluate((base64) => {
    const data = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
    const transfer = new DataTransfer();
    transfer.items.add(new File([data], 'dropped.png', { type: 'image/png' }));
    document.getElementById('upload-zone').dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: transfer }));
    return true;
  }, imageBytes);
  expect(acceptedDrop).toBe(true);
  await expect(page.locator('#generator img[alt="dropped.png"]')).toBeVisible();

  await page.evaluate(() => {
    const transfer = new DataTransfer();
    transfer.items.add(new File(['not an image'], 'wrong.pdf', { type: 'application/pdf' }));
    document.getElementById('upload-zone').dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: transfer }));
  });
  await expect(page.getByRole('status').filter({ hasText: 'Some files do not match this tool' })).toBeVisible();
  await expect(page.locator('#generator img[alt="wrong.pdf"]')).toHaveCount(0);
});

test('language selection updates page copy and mobile appearance control works', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/compress-pdf/');
  await page.locator('select[aria-label="Select language"]').selectOption('es');
  await expect(page.locator('#generator h2').first()).toHaveText('Comprimir PDF');
  await expect(page.locator('#generator h3').first()).toHaveText('Comprimir y optimizar PDF');
  await expect(page.getByRole('heading', { name: /Preguntas frecuentes/i })).toBeVisible();

  const appearance = page.locator('select[aria-label="Apariencia"]');
  await expect(appearance).toBeVisible();
  await appearance.selectOption('dark');
  await expect(page.locator('html')).toHaveClass(/dark/);
  await appearance.selectOption('light');
  await expect(page.locator('html')).not.toHaveClass(/dark/);
});

test('cookie choices can be customized, saved, reopened, and changed', async ({ page }) => {
  await page.goto('/text-to-pdf/');
  const banner = page.getByRole('region', { name: 'Privacy and cookie preferences' });
  await expect(banner).toBeVisible();
  await banner.getByRole('button', { name: 'Customize' }).click();

  const checks = banner.locator('input[type="checkbox"]');
  await expect(checks).toHaveCount(3);
  await expect(checks.nth(0)).toBeChecked();
  await checks.nth(1).check();
  await checks.nth(2).check();
  await banner.getByRole('button', { name: 'Save Preferences' }).click();
  await expect(banner).toHaveCount(0);
  let saved = await page.evaluate(() => JSON.parse(localStorage.getItem('mypdfbuilder_cookie_consent_v2')));
  expect(saved).toMatchObject({ essential: true, analytics: true, ads: true });

  await page.reload();
  await expect(page.getByRole('region', { name: 'Privacy and cookie preferences' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Cookie Settings' }).click();
  await expect(banner).toBeVisible();
  const reopened = banner.locator('input[type="checkbox"]');
  await expect(reopened.nth(1)).toBeChecked();
  await reopened.nth(1).uncheck();
  await banner.getByRole('button', { name: 'Save Preferences' }).click();
  saved = await page.evaluate(() => JSON.parse(localStorage.getItem('mypdfbuilder_cookie_consent_v2')));
  expect(saved).toMatchObject({ essential: true, analytics: false, ads: true });

  await page.getByRole('button', { name: 'Cookie Settings' }).click();
  await banner.getByRole('button', { name: 'Reject Non-Essential' }).click();
  saved = await page.evaluate(() => JSON.parse(localStorage.getItem('mypdfbuilder_cookie_consent_v2')));
  expect(saved).toMatchObject({ essential: true, analytics: false, ads: false });
  await page.getByRole('button', { name: 'Cookie Settings' }).click();
  await banner.getByRole('button', { name: 'Accept All' }).click();
  saved = await page.evaluate(() => JSON.parse(localStorage.getItem('mypdfbuilder_cookie_consent_v2')));
  expect(saved).toMatchObject({ essential: true, analytics: true, ads: true });
});

test('policy links explain inactive analytics/ads and the regional CMP requirement', async ({ page }) => {
  await page.goto('/text-to-pdf/');
  await page
    .getByRole('region', { name: 'Privacy and cookie preferences' })
    .getByRole('button', { name: 'Reject Non-Essential' })
    .click();
  await expect(
    page.locator('script[src*="googletagmanager"], script[src*="google-analytics"], script[src*="adsbygoogle"]'),
  ).toHaveCount(0);

  await page.getByRole('button', { name: 'Privacy Policy' }).click();
  let dialog = page.getByRole('dialog');
  await expect(dialog).toContainText(/retention periods/i);
  await dialog.getByRole('button', { name: 'Close modal' }).click();

  await page.getByRole('button', { name: 'Cookie Policy' }).click();
  dialog = page.getByRole('dialog');
  await expect(dialog).toContainText(/not a certified CMP/i);
  await expect(dialog).toContainText(/EEA, UK, or Switzerland/i);
});

test('tool layout stays within desktop, tablet, and mobile viewports', async ({ page }) => {
  for (const viewport of [{ width: 1365, height: 900 }, { width: 768, height: 1024 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    await page.goto('/merge-pdf/');
    const dimensions = await page.evaluate(() => ({
      viewport: innerWidth,
      document: document.documentElement.scrollWidth,
      body: document.body.scrollWidth,
    }));
    expect(Math.max(dimensions.document, dimensions.body), JSON.stringify(viewport)).toBeLessThanOrEqual(dimensions.viewport + 1);
  }
});

