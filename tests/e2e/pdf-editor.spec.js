import { test, expect } from '@playwright/test';
import { PDFDocument, PDFArray, PDFRawStream, decodePDFRawStream } from 'pdf-lib';
import fs from 'node:fs/promises';

function pageOperators(doc, index) {
  const contents = doc.getPage(index).node.Contents();
  const streams = contents instanceof PDFArray
    ? Array.from({ length: contents.size() }, (_, i) => doc.context.lookup(contents.get(i)))
    : [contents];
  return streams.filter(stream => stream instanceof PDFRawStream)
    .map(stream => Buffer.from(decodePDFRawStream(stream).decode()).toString('latin1')).join('\n').toLowerCase();
}

test('place, edit, undo and export text on separate PDF pages', async ({ page }) => {
  const fixture = await PDFDocument.create();
  fixture.addPage([300, 400]);
  fixture.addPage([400, 300]);
  await page.goto('/edit-pdf/');
  await page.locator('#generator input[type="file"]').first().setInputFiles({
    name: 'sample.pdf', mimeType: 'application/pdf', buffer: Buffer.from(await fixture.save()),
  });
  const text = page.getByLabel('Text', { exact: true });
  const add = page.getByRole('button', { name: 'Add at default position' });
  await text.fill('First note');
  await expect(add).toBeEnabled();
  await add.click();
  await page.getByRole('button', { name: 'First note' }).click();
  await page.getByRole('button', { name: 'Move text' }).click();
  await page.getByLabel('PDF page preview').click({ position: { x: 45, y: 60 } });
  await text.fill('Updated note');
  await page.getByRole('button', { name: 'Update text' }).click();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByRole('button', { name: 'First note' })).toBeVisible();
  await page.getByRole('button', { name: 'Redo' }).click();
  await expect(page.getByRole('button', { name: 'Updated note' })).toBeVisible();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await page.getByRole('button', { name: /Rotate \+90/ }).click();
  await text.fill('Second note');
  await expect(add).toBeEnabled();
  await page.getByRole('button', { name: 'Place text on page' }).click();
  const canvas = page.getByLabel('PDF page preview');
  await canvas.click({ position: { x: 30, y: 40 } });
  await expect(page.getByRole('button', { name: 'Second note' })).toBeVisible();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Apply Edits & Download PDF' }).click(),
  ]);
  const result = await PDFDocument.load(await fs.readFile(await download.path()));
  expect(result.getPageCount()).toBe(2);
  expect(result.getPage(1).getRotation().angle).toBe(90);
  expect(pageOperators(result, 0)).toContain(Buffer.from('Updated note').toString('hex'));
  expect(pageOperators(result, 1)).toContain(Buffer.from('Second note').toString('hex'));
});

test('exports text outside the standard PDF font encoding', async ({ page }) => {
  const fixture = await PDFDocument.create();
  fixture.addPage([300, 400]);
  await page.goto('/edit-pdf/');
  await page.locator('#generator input[type="file"]').first().setInputFiles({
    name: 'unicode.pdf', mimeType: 'application/pdf', buffer: Buffer.from(await fixture.save()),
  });
  await page.getByLabel('Text', { exact: true }).fill('नमस्ते');
  await page.getByRole('button', { name: 'Add at default position' }).click();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Apply Edits & Download PDF' }).click(),
  ]);
  const result = await PDFDocument.load(await fs.readFile(await download.path()));
  expect(pageOperators(result, 0)).toMatch(/\/\S+\s+do/);
});

test('keeps separate crop boundaries when moving between pages', async ({ page }) => {
  const fixture = await PDFDocument.create();
  fixture.addPage([300, 400]);
  fixture.addPage([300, 400]);
  await page.goto('/crop-pdf/');
  await page.locator('#generator input[type="file"]').first().setInputFiles({
    name: 'crop.pdf', mimeType: 'application/pdf', buffer: Buffer.from(await fixture.save()),
  });
  await page.getByLabel('left %').fill('10');
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await page.getByLabel('right %').fill('80');
  await page.getByRole('button', { name: 'Prev', exact: true }).click();
  await expect(page.getByLabel('left %')).toHaveValue('10');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Apply Edits & Download PDF' }).click(),
  ]);
  const result = await PDFDocument.load(await fs.readFile(await download.path()));
  expect(result.getPage(0).getCropBox()).toMatchObject({ x: 30, width: 270 });
  expect(result.getPage(1).getCropBox()).toMatchObject({ x: 0, width: 240 });
});
