import { test, expect } from '@playwright/test';
import { PDFDocument, StandardFonts, PDFName, PDFDict } from 'pdf-lib';
import JSZip from 'jszip';
import fs from 'node:fs/promises';

async function download(page, button) {
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: button }).click();
  return fs.readFile(await (await pending).path());
}

async function imageCount(bytes) {
  const pdf = await PDFDocument.load(bytes);
  return pdf.getPages().reduce((total, p) => {
    const xObjects = p.node.Resources()?.lookupMaybe(PDFName.of('XObject'), PDFDict);
    return total + (xObjects?.keys().length ?? 0);
  }, 0);
}

async function textPdf(pageCount) {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  for (let i = 1; i <= pageCount; i += 1) pdf.addPage([300, 300]).drawText(`Page ${i}`, { x: 20, y: 200, font });
  return Buffer.from(await pdf.save());
}

const input = (page) => page.locator('#generator input[type=file]').first();

test('HTML to PDF draws Hindi as an image and keeps English as text', async ({ page }) => {
  await page.goto('/html-to-pdf/');
  await page.locator('#html-to-pdf-input').fill('<p>नमस्ते दुनिया</p>');
  expect(await imageCount(await download(page, 'Convert HTML to PDF'))).toBe(1);
  await page.locator('#html-to-pdf-input').fill('<p>Plain “quoted” text</p>');
  expect(await imageCount(await download(page, 'Convert HTML to PDF'))).toBe(0);
});

test('HTML to PDF keeps headings, paragraphs, lists and table cells apart', async ({ page }) => {
  await page.goto('/html-to-pdf/');
  await page.locator('#html-to-pdf-input').fill('<h1>Title</h1><p>Some <b>bold</b> words.</p><ul><li>One</li><li>Two</li></ul><table><tr><td>A</td><td>B</td></tr></table><style>p{}</style>');
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Convert HTML to PDF' }).click()]);
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const pdf = await pdfjs.getDocument({ data: new Uint8Array(await fs.readFile(await file.path())) }).promise;
  const content = await (await pdf.getPage(1)).getTextContent();
  expect(content.items.map((item) => item.str).filter((line) => line.trim())).toEqual(['Title', 'Some bold words.', '• One', '• Two', 'A | B']);
});

test('a Hindi watermark saves a PDF', async ({ page }) => {
  await page.goto('/watermark-pdf/');
  await input(page).setInputFiles({ name: 'two.pdf', mimeType: 'application/pdf', buffer: await textPdf(2) });
  await page.getByPlaceholder('e.g. CONFIDENTIAL').fill('गोपनीय');
  expect(await imageCount(await download(page, /Apply Edits/))).toBe(2);
});

test('Excel to PDF keeps rows past 500', async ({ page }) => {
  await page.goto('/excel-to-pdf/');
  const csv = Array.from({ length: 700 }, (_, i) => `row${i + 1},value`).join('\n');
  await input(page).setInputFiles({ name: 'long.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) });
  const pdf = await PDFDocument.load(await download(page, 'Convert Excel to PDF'));
  expect(pdf.getPageCount()).toBeGreaterThan(18);
});

test('PDF to Word converts more than 200 pages', async ({ page }) => {
  await page.goto('/pdf-to-word/');
  await input(page).setInputFiles({ name: 'long.pdf', mimeType: 'application/pdf', buffer: await textPdf(205) });
  const docx = await JSZip.loadAsync(await download(page, /Convert PDF to Word/));
  expect(await docx.file('word/document.xml').async('string')).toContain('Page 205');
});

test('PDF to PowerPoint says when pages were left out', async ({ page }) => {
  await page.goto('/pdf-to-powerpoint/');
  await input(page).setInputFiles({ name: 'long.pdf', mimeType: 'application/pdf', buffer: await textPdf(61) });
  await download(page, /Convert PDF to PowerPoint/);
  await expect(page.getByText('Only the first 60 of 61 pages were converted.', { exact: false })).toBeVisible();
});

test('PDF to PowerPoint writes a complete package that keeps the page shape', async ({ page }) => {
  await page.goto('/pdf-to-powerpoint/');
  await input(page).setInputFiles({ name: 'two.pdf', mimeType: 'application/pdf', buffer: await textPdf(2) });
  const pptx = await JSZip.loadAsync(await download(page, /Convert PDF to PowerPoint/));
  for (const part of ['ppt/slideMasters/slideMaster1.xml', 'ppt/slideLayouts/slideLayout1.xml', 'ppt/theme/theme1.xml', 'ppt/slides/slide2.xml']) {
    expect(pptx.file(part), part).not.toBeNull();
  }
  // The test pages are square, so the slide must be square too.
  expect(await pptx.file('ppt/presentation.xml').async('string')).toContain('cx="9144000" cy="9144000"');
});
