import fs from 'fs';
import path from 'path';
import { toolSeo } from './read-tool-seo.mjs';

const TOOLS = Object.values(toolSeo).map(({ slug, name, seoTitle, seoDescription }) => ({
  slug, name, title: seoTitle, desc: seoDescription,
}));

const distDir = path.resolve('dist');
const baseHtml = fs.readFileSync(path.join(distDir, 'index.html'), 'utf-8');
const escapeHtml = (value) => value
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#39;');

const buildSeoFallback = (tool) => `
      <main id="seo-fallback">
        <h1>${escapeHtml(tool.name)} online</h1>
        <p>${escapeHtml(tool.desc)}</p>
        <h2>Use ${escapeHtml(tool.name)} in your browser</h2>
        <p>Enable JavaScript to use this browser-based PDF tool.</p>
        <p><a href="/">Return to MyPDFBuilder</a></p>
      </main>`;

for (const tool of TOOLS) {
  const url = `https://mypdfbuilder.com/${tool.slug}/`;
  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        name: `${tool.name} – MyPDFBuilder`,
        url,
        description: tool.desc,
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'All',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'MyPDFBuilder', item: 'https://mypdfbuilder.com/' },
          { '@type': 'ListItem', position: 2, name: tool.name, item: url },
        ],
      },
    ],
  });

  let pageHtml = baseHtml
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${tool.title}</title>`)
    .replace(/<meta\s+name="description"[\s\S]*?\/>/, `<meta name="description" content="${tool.desc}" />`)
    .replace(/<link\s+rel="canonical"[\s\S]*?\/>/, `<link rel="canonical" href="${url}" />`)
    .replace(/<meta\s+property="og:url"[\s\S]*?\/>/, `<meta property="og:url" content="${url}" />`)
    .replace(/<meta\s+property="og:title"[\s\S]*?\/>/, `<meta property="og:title" content="${tool.title}" />`)
    .replace(/<meta\s+property="og:description"[\s\S]*?\/>/, `<meta property="og:description" content="${tool.desc}" />`)
    .replace(/<meta\s+name="twitter:url"[\s\S]*?\/>/, `<meta name="twitter:url" content="${url}" />`)
    .replace(/<meta\s+name="twitter:title"[\s\S]*?\/>/, `<meta name="twitter:title" content="${tool.title}" />`)
    .replace(/<meta\s+name="twitter:description"[\s\S]*?\/>/, `<meta name="twitter:description" content="${tool.desc}" />`)
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, `<script type="application/ld+json">${jsonLd}</script>`)
    .replace(/<main id="seo-fallback">[\s\S]*?<\/main>/, buildSeoFallback(tool));

  const outDir = path.join(distDir, tool.slug);
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'index.html'), pageHtml, 'utf-8');
}

console.log(`Generated ${TOOLS.length} dedicated SEO tool pages in dist/<slug>/index.html`);
