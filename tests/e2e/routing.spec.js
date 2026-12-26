import { test, expect } from '@playwright/test';

test('every PDF tool card opens its own route with a PDF hub breadcrumb', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('/tools/');
  const routes = await page.locator('#tools .mpb-card-grid a.mpb-tool-card').evaluateAll((cards) =>
    cards.map((card) => card.getAttribute('href')).filter(Boolean),
  );
  expect(routes.length).toBeGreaterThanOrEqual(18);
  expect(new Set(routes).size).toBe(routes.length);

  for (const route of routes) {
    const response = await page.goto(route, { waitUntil: 'domcontentloaded' });
    expect(response?.status(), route).toBe(200);
    await expect(page.locator('h1').first(), route).toBeVisible();
    await expect(page).toHaveTitle(/MyPDFBuilder/);
    expect(new URL(page.url()).pathname).toBe(route);
    await expect(page.locator('main a[href="/tools/"]').first(), route).toBeVisible();
  }
});

test('every Audio & Video tool card opens its own route with an Audio & Video hub breadcrumb', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('/audio-video-tools/');
  const routes = await page.locator('#tools a[href^="/audio-video-tools/"]').evaluateAll((cards) =>
    cards.map((card) => card.getAttribute('href')).filter(Boolean),
  );
  expect(routes.length).toBeGreaterThanOrEqual(20);
  expect(new Set(routes).size).toBe(routes.length);

  for (const route of routes) {
    const response = await page.goto(route, { waitUntil: 'domcontentloaded' });
    expect(response?.status(), route).toBe(200);
    await expect(page.locator('h1').first(), route).toBeVisible();
    await expect(page).toHaveTitle(/MyPDFBuilder/);
    expect(new URL(page.url()).pathname).toBe(route);
    await expect(page.locator('main a[href="/audio-video-tools/"]').first(), route).toBeVisible();
  }
});
