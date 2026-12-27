import { test, expect } from '@playwright/test';
import { PDFDocument } from 'pdf-lib';

test('landing page offers only real features and switches products', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Reject Non-Essential' }).click();
  await expect(page.getByText(/Log in|Video to MP3|Preview:/)).toHaveCount(0);
  await page.getByRole('button', { name: 'Extract Audio', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Try Audio Extraction' })).toHaveAttribute('href', '/audio-video-tools/extract-audio/');
  const products = page.getByRole('navigation', { name: 'Products' }).first();
  await products.getByRole('link', { name: /Audio & Video Tools/ }).click();
  await expect(page).toHaveURL(/\/audio-video-tools\/$/);
  await expect(products.getByRole('link', { name: /Audio & Video Tools/ })).toHaveAttribute('aria-current', 'true');
  await products.getByRole('link', { name: /PDF Tools/ }).click();
  await expect(page).toHaveURL(/\/tools\/$/);
});

test('files dropped on the landing card open in Merge PDF', async ({ page }) => {
  const doc = await PDFDocument.create();
  doc.addPage();
  const bytes = Array.from(await doc.save());
  await page.goto('/');
  const data = await page.evaluateHandle((content) => {
    const transfer = new DataTransfer();
    transfer.items.add(new File([new Uint8Array(content)], 'dropped.pdf', { type: 'application/pdf' }));
    return transfer;
  }, bytes);
  await page.getByText('Drop PDF files to merge').dispatchEvent('drop', { dataTransfer: data });
  await expect(page).toHaveURL(/\/merge-pdf\//);
  await expect(page.locator('#generator').getByText('dropped.pdf')).toBeVisible();
});

test('header search finds tools from both products', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Search all tools' }).click();
  const box = page.getByRole('searchbox', { name: 'Search all tools' });
  await box.fill('webm');
  await expect(page.getByRole('link', { name: /Video to WebM/ }).first()).toBeVisible();
  await box.fill('merge');
  await expect(page.getByRole('link', { name: /Merge PDF/ }).first()).toBeVisible();
});
