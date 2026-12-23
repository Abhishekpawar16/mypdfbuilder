import { test, expect } from '@playwright/test';

test('homepage exposes consistent brand signals and core tool links in HTML', async ({ request, page }) => {
  const response = await request.get('/');
  expect(response.status()).toBe(200);
  const html = await response.text();
  expect(html).toContain('<title>MyPDFBuilder – Free Online Client-Side PDF Tools &amp; Text to PDF Converter</title>');
  expect(html).toContain('rel="canonical" href="https://mypdfbuilder.com/"');
  expect(html).toContain('<h1>MyPDFBuilder – Everything You Need to Work with PDFs</h1>');
  const schema = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  const website = schema['@graph'].find(item => item['@type'] === 'WebSite');
  expect(website).toMatchObject({ name: 'MyPDFBuilder', url: 'https://mypdfbuilder.com/', alternateName: ['mypdfbuilder', 'MyPDFBuilder.com'] });
  for (const slug of ['merge-pdf', 'split-pdf', 'jpg-to-pdf', 'compress-pdf', 'text-to-pdf', 'about', 'privacy-policy', 'faq']) {
    expect(html).toContain(`href="/${slug}/"`);
  }
  await page.goto('/');
  await expect(page).toHaveTitle('MyPDFBuilder – Free Online Client-Side PDF Tools & Text to PDF Converter');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('MyPDFBuilder – Everything You Need to Work with PDFs');
});

test('FAQ is a standalone canonical page with useful answers', async ({ request }) => {
  const response = await request.get('/faq/');
  expect(response.status()).toBe(200);
  const html = await response.text();
  expect(html).toContain('rel="canonical" href="https://mypdfbuilder.com/faq/"');
  expect(html).toContain('MyPDFBuilder Frequently Asked Questions');
  expect(html).toContain('Can I edit text already in a PDF?');
  expect(html).toContain('https://mypdfbuilder.com/faq/');
});

test('tool pages expose descriptive search metadata before and after app navigation', async ({ request, page }) => {
  const targets = [
    ['text-to-pdf', 'Text to PDF Converter'],
    ['merge-pdf', 'Merge PDF Online'],
    ['compress-pdf', 'Compress PDF Online'],
    ['jpg-to-pdf', 'JPG to PDF Converter'],
    ['pdf-to-word', 'PDF to Word Converter'],
    ['split-pdf', 'Split PDF Online'],
    ['word-to-pdf', 'Word to PDF Converter'],
    ['edit-pdf', 'Edit PDF Online'],
  ];
  for (const [slug, keyword] of targets) {
    const html = await (await request.get(`/${slug}/`)).text();
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
    expect(title, slug).toContain(keyword);
    expect(html, slug).toContain(`rel="canonical" href="https://mypdfbuilder.com/${slug}/"`);
    expect(html, slug).toMatch(/<meta name="description" content="[^"]+"/);
  }
  await page.goto('/text-to-pdf/');
  await expect(page).toHaveTitle(/Text to PDF Converter/);
  await page.locator('footer').getByRole('link', { name: 'Merge PDF', exact: true }).click();
  await expect(page).toHaveTitle(/Merge PDF Online/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Merge PDF Files Online');
});

test('priority tool pages explain practical limits in static and interactive content', async ({ request, page }) => {
  const html = await (await request.get('/compress-pdf/')).text();
  expect(html).toContain('Can I compress a PDF to exactly 1 MB?');
  expect(html).toContain('does not offer a target-size setting');
  await page.goto('/compress-pdf/');
  await expect(page.getByText('Can I compress a PDF to exactly 1 MB?')).toBeVisible();
  const wordHtml = await (await request.get('/pdf-to-word/')).text();
  expect(wordHtml).toContain('Can I convert a scanned PDF to editable Word text?');
});
