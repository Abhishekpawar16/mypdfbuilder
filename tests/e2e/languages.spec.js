import { test, expect } from '@playwright/test';

test('each offered language translates navigation and tool instructions and persists across routes', async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto('/tools/');
  await page.getByRole('button', { name: 'Reject Non-Essential' }).click();
  const select = page.locator('header select').first();
  const englishMenu = await page.locator('#all-tools-trigger').innerText();
  for (const language of ['es','fr','de','hi','pt','zh','ar','ja','ko','ru','it','tr','id','bn']) {
    await select.selectOption(language);
    await expect(page.locator('html')).toHaveAttribute('lang', language);
    await expect(page.locator('#all-tools-trigger')).not.toHaveText(englishMenu);
    await page.goto('/jpg-to-pdf/');
    await expect(page.locator('html')).toHaveAttribute('lang', language);
    await expect(page.locator('article')).not.toContainText('Combine photos or screenshots into a PDF with one image per page.');
    await page.goto('/tools/');
  }
});

test('standalone guides and mobile navigation share the selected language', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Reject Non-Essential' }).click();
  await page.locator('#mobile-menu-trigger').click();
  await page.locator('header select').last().selectOption('ar');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await page.goto('/guides/');
  await expect(page.locator('#site-language')).toHaveValue('ar');
  await expect(page.locator('h1')).not.toHaveText('PDF Guides');
  await page.locator('#site-language').selectOption('fr');
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  await page.reload();
  await expect(page.locator('#site-language')).toHaveValue('fr');
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
});
