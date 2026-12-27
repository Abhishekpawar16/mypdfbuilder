import { test, expect } from '@playwright/test';

test('desktop tools menu groups links and supports keyboard dismissal', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto('/tools/');
  await page.getByRole('button', { name: 'Reject Non-Essential' }).click();
  const trigger = page.locator('#all-tools-trigger');
  await trigger.click();
  const menu = page.locator('#all-tools-menu');
  if (process.env.PREVIEW_SCREENSHOTS) await page.screenshot({ path: `${process.env.PREVIEW_SCREENSHOTS}/mypdfbuilder-menu-preview.png` });
  await expect(menu.getByRole('heading', { name: 'Organize PDF' })).toBeVisible();
  await expect(menu.getByRole('heading', { name: 'Convert from PDF' })).toBeVisible();
  await expect(menu.getByRole('link', { name: 'Merge PDF' })).toHaveAttribute('href', '/merge-pdf/');
  await page.keyboard.press('Escape');
  await expect(menu).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await trigger.click();
  await menu.getByRole('link', { name: 'Split PDF' }).click();
  await expect(page).toHaveURL(/\/split-pdf\//);
  await expect(menu).toHaveCount(0);
});

test('mobile tools grid opens the grouped menu', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Reject Non-Essential' }).click();
  const trigger = page.locator('#mobile-tools-trigger');
  await trigger.click();
  const menu = page.locator('#all-tools-menu');
  await expect(menu.getByRole('heading', { name: 'Edit PDF' })).toBeVisible();
  await menu.getByRole('link', { name: 'Crop PDF' }).click();
  await expect(page).toHaveURL(/\/crop-pdf\//);
});
