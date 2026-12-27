import { test, expect } from '@playwright/test';
import { PDFDocument } from 'pdf-lib';
import { readFile } from 'node:fs/promises';

test('homepage search and directory filters find working routes', async ({ page }) => {
  await page.goto('/');
  if (process.env.PREVIEW_SCREENSHOTS) { await page.getByRole('button', { name: 'Reject Non-Essential' }).click(); await page.screenshot({ path: `${process.env.PREVIEW_SCREENSHOTS}/mypdfbuilder-home-preview.png` }); await page.screenshot({ path: `${process.env.PREVIEW_SCREENSHOTS}/mypdfbuilder-full-preview.png`, fullPage: true }); }
  await expect(page.getByRole('heading', { name: 'One clean workspace for PDF, Audio & Video files.' })).toBeVisible();
  await page.getByRole('searchbox', { name: 'Search PDF tools' }).fill('combine');
  await expect(page.locator('#tools').getByRole('link', { name: /Merge PDF/ })).toBeVisible();
  await expect(page.locator('#tools').getByRole('link', { name: /Split PDF/ })).toHaveCount(0);
  await page.goto('/tools/?category=optimize');
  await expect(page.getByRole('button', { name: 'Optimize PDF' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#tools').getByRole('link', { name: /Compress PDF/ })).toBeVisible();
  await page.getByRole('button', { name: 'All Tools', exact: true }).click();
  await page.locator('#tools').getByRole('link', { name: /Merge PDF/ }).click();
  await expect(page).toHaveURL(/\/merge-pdf\//);
});

test('crop changes the downloaded page boundary', async ({ page }) => {
  const doc = await PDFDocument.create();
  doc.addPage([600, 800]);
  await page.goto('/crop-pdf/');
  await page.locator('#generator input[type=file]').first().setInputFiles({ name: 'sample.pdf', mimeType: 'application/pdf', buffer: Buffer.from(await doc.save()) });
  await expect(page.getByRole('button', { name: 'Crop page' })).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByLabel('PDF page 1 crop preview')).toBeVisible();
  await page.getByLabel('right %').fill('75');
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: /Apply Edits & Download PDF/ }).click();
  const download = await downloadPromise;
  const output = await PDFDocument.load(await readFile(await download.path()));
  expect(output.getPage(0).getCropBox().width).toBeCloseTo(450);
});

test('watermark workspace previews and downloads an edited PDF', async ({ page }) => {
  const doc = await PDFDocument.create();
  doc.addPage([600, 800]);
  const original = await doc.save();
  await page.goto('/watermark-pdf/');
  await page.locator('#generator input[type=file]').first().setInputFiles({ name: 'sample.pdf', mimeType: 'application/pdf', buffer: Buffer.from(original) });
  await page.getByPlaceholder('e.g. CONFIDENTIAL').fill('DRAFT');
  await page.getByRole('button', { name: 'Preview watermark' }).click();
  await expect(page.getByLabel('PDF page 1 crop preview')).toBeVisible();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: /Apply Edits & Download PDF/ }).click();
  const bytes = await readFile(await (await downloadPromise).path());
  const output = await PDFDocument.load(bytes);
  expect(output.getPageCount()).toBe(1);
  expect(bytes.length).toBeGreaterThan(original.length);
});

test('mobile navigation and theme remain usable', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  if (process.env.PREVIEW_SCREENSHOTS) { await page.getByRole('button', { name: 'Reject Non-Essential' }).click(); await page.screenshot({ path: `${process.env.PREVIEW_SCREENSHOTS}/mypdfbuilder-mobile-preview.png` }); }
  await page.getByRole('button', { name: 'Toggle navigation menu' }).click();
  await expect(page.getByRole('link', { name: 'All Tools', exact: true }).first()).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Toggle navigation menu' }).click();
  const theme = page.getByRole('button', { name: /Switch to (light|dark) mode/ });
  await theme.click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
