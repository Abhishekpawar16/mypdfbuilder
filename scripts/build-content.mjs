import fs from 'node:fs';
import path from 'node:path';
import { toolSeo } from './read-tool-seo.mjs';

const dist = path.resolve('dist');
const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const tools = readJson('src/data/toolContent.json');
const guides = readJson('src/data/guides.json');
const info = readJson('src/data/infoPages.json');
const siteFaq = readJson('src/data/siteFaq.json');
const toolQuestions = readJson('src/data/toolQuestions.json');
const formats = readJson('src/data/toolFormats.json');
const examples = readJson('src/data/toolExamples.json');
const names = {
  'text-to-pdf':'Text to PDF','jpg-to-pdf':'JPG to PDF','merge-pdf':'Merge PDF',
  'split-pdf':'Split PDF','compress-pdf':'Compress PDF','pdf-to-jpg':'PDF to JPG',
  'pdf-to-text':'PDF to Text','html-to-pdf':'HTML to PDF','word-to-pdf':'Word to PDF',
  'powerpoint-to-pdf':'PowerPoint to PDF','excel-to-pdf':'Excel to PDF',
  'pdf-to-word':'PDF to Word','pdf-to-powerpoint':'PDF to PowerPoint',
  'pdf-to-excel':'PDF to Excel','pdf-to-pdfa':'PDF Archive Metadata','edit-pdf':'Edit PDF'
};
const related = readJson('src/data/relatedTools.json');
const esc = (s) => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
const link = (url, title) => `<a href="${esc(url)}">${esc(title)}</a>`;
const nav = `<header><nav aria-label="Site navigation">${link('/','MyPDFBuilder')}${link('/#tools','PDF tools')}${link('/merge-pdf/','Merge PDF')}${link('/split-pdf/','Split PDF')}${link('/compress-pdf/','Compress PDF')}${link('/jpg-to-pdf/','JPG to PDF')}${link('/guides/','Guides')}${link('/about/','About')}${link('/contact/','Contact')}</nav></header>`;
const footer = `<footer><nav aria-label="Footer">${[['/','Home'],['/guides/','Guides'],['/about/','About'],['/faq/','Frequently Asked Questions'],['/contact/','Contact'],['/privacy-policy/','Privacy Policy'],['/terms/','Terms'],['/disclaimer/','Disclaimer'],['/file-processing/','File processing']].map(([u,t])=>link(u,t)).join('')}</nav></footer>`;
const editorRoutes = [
  { slug:'crop-pdf', name:'Crop PDF', intro:'Adjust the visible page boundary with a preview or percentage controls.', steps:['Choose a PDF and open the crop controls.','Select the page and drag the crop handles or enter boundary percentages.','Apply to the current page or all pages and download the edited copy.'] },
  { slug:'watermark-pdf', name:'Watermark PDF', intro:'Add a text or image watermark with position, color and opacity options.', steps:['Choose a PDF and enter watermark text or select a PNG or JPG image.','Set the font, position, angle and opacity. Use Preview watermark to review the page.','Choose the current page or all pages, then apply edits and download.'] },
];
const toolCards = Object.keys(tools).map((slug)=>`<li>${link('/'+slug+'/',names[slug])}<p>${esc(tools[slug].intro)}</p></li>`).join('') + editorRoutes.map((t)=>`<li>${link('/'+t.slug+'/',t.name)}<p>${esc(t.intro)}</p></li>`).join('');
const guideCards = guides.map((g)=>`<li>${link('/guides/'+g.slug+'/',g.title)}<p>${esc(g.description)}</p></li>`).join('');
const home = `<main><h1>MyPDFBuilder – Everything You Need to Work with PDFs</h1><p class="intro">Create, combine and convert documents in your browser. Choose a tool to see its supported formats and available settings.</p><h2>Explore PDF tools</h2><ul class="cards">${toolCards}</ul><h2>How MyPDFBuilder works</h2><ol><li>Choose the tool for your task.</li><li>Select your files and adjust the available settings.</li><li>Download the result and check it before sharing.</li></ol><h2>What to expect</h2><p>The tools work in a modern browser without an account. Selected files are processed on your device. Some conversions extract text and can omit the original layout, so review the result before submitting it.</p><p>${link('/file-processing/','Read about file processing')}</p><h2>Common questions</h2><h3>Can I combine photos?</h3><p>JPG to PDF accepts multiple images. Choose a paper size or original image size, arrange the images and download one PDF.</p><h3>Why is a compressed PDF still large?</h3><p>Object stream optimization can reduce structural overhead. Image-heavy scans may remain large because the tool does not downsample images.</p><h2>Learn about PDF documents</h2><p>Read practical guides on page sizes, image quality and preparing documents.</p>${link('/guides/','Browse PDF guides')}<h2>About MyPDFBuilder</h2><p>${link('/about/','About the project')} · ${link('/privacy-policy/','Privacy policy')} · ${link('/faq/','Frequently asked questions')}</p></main>`;
const toolBody = (slug) => {
  const t=tools[slug];
  const questions=(toolQuestions[slug] || []).map(({question,answer})=>`<dt>${esc(question)}</dt><dd>${esc(answer)}</dd>`).join('');
  const guideLinks=guides.filter((g)=>g.tool===slug).map((g)=>`<li>${link('/guides/'+g.slug+'/',g.title)}</li>`).join('');
return `<main><p class="crumb">${link('/','MyPDFBuilder')} / ${esc(names[slug])}</p><h1>${esc(toolSeo[slug].h1)}</h1><p class="intro">${esc(t.intro)}</p><p>Enable JavaScript to use the interactive tool.</p><h2>Supported formats</h2><p>${esc(formats[slug])}</p><h2>How to use ${esc(names[slug])}</h2><ol>${t.steps.map((s)=>`<li>${esc(s)}</li>`).join('')}</ol><h2>What should I check?</h2><p>${esc(t.note)}</p><p>${esc(examples[slug])}</p>${questions ? `<h2>Frequently Asked Questions</h2><dl>${questions}</dl>` : ''}<h2>Related tools and guides</h2><ul>${related[slug].map((s)=>`<li>${link('/'+s+'/',names[s])}</li>`).join('')}${guideLinks}</ul></main>`;
};
const wrap = (body) => `<div class="content-page">${nav}${body}${footer}</div>`;
const base = fs.readFileSync(path.join(dist,'index.html'),'utf8');
const replaceRoot = (html, body) => html
  .replace(/<div id="root">[\s\S]*?<\/div>\s*<noscript>[\s\S]*?<\/noscript>/, `<div id="root">${wrap(body)}</div>`)
  .replace('</head>','<link rel="stylesheet" href="/content.css" />\n  </head>');
function meta(html, title, description, url) {
  const replacements = [
    [/<title>[\s\S]*?<\/title>/,`<title>${esc(title)}</title>`],
    [/<meta\s+name="description"[\s\S]*?\/>/,`<meta name="description" content="${esc(description)}" />`],
    [/<link\s+rel="canonical"[\s\S]*?\/>/,`<link rel="canonical" href="${url}" />`],
    [/<meta\s+property="og:url"[\s\S]*?\/>/,`<meta property="og:url" content="${url}" />`],
    [/<meta\s+property="og:title"[\s\S]*?\/>/,`<meta property="og:title" content="${esc(title)}" />`],
    [/<meta\s+property="og:description"[\s\S]*?\/>/,`<meta property="og:description" content="${esc(description)}" />`],
    [/<meta\s+name="twitter:url"[\s\S]*?\/>/,`<meta name="twitter:url" content="${url}" />`],
    [/<meta\s+name="twitter:title"[\s\S]*?\/>/,`<meta name="twitter:title" content="${esc(title)}" />`],
    [/<meta\s+name="twitter:description"[\s\S]*?\/>/,`<meta name="twitter:description" content="${esc(description)}" />`]
  ];
  return replacements.reduce((h,[pattern,value])=>h.replace(pattern,()=>value),html);
}
function writePage(route, html) {
  const dir=path.join(dist,route);
  fs.mkdirSync(dir,{recursive:true});
  if (!html.includes('name="google-adsense-account"')) {
    html=html.replace('</head>', '<meta name="google-adsense-account" content="ca-pub-9543978037261848">\n</head>');
  }
  fs.writeFileSync(path.join(dir,'index.html'),html);
}
const origin='https://mypdfbuilder.com';
fs.writeFileSync(path.join(dist,'index.html'),meta(replaceRoot(base,home),'MyPDFBuilder – Free Online Client-Side PDF Tools & Text to PDF Converter','Create, combine and convert documents with free browser PDF tools. Explore formats, settings and practical PDF guides.',origin+'/'));
writePage('tools',meta(replaceRoot(base,`<main><h1>All PDF Tools</h1><p>Browse the available document tools or choose a tool to open its workspace.</p><ul class="cards">${toolCards}</ul></main>`),'All PDF Tools | MyPDFBuilder','Browse and search MyPDFBuilder tools for organizing, optimizing, converting and editing documents.',origin+'/tools/'));
for (const slug of Object.keys(tools)) {
  const existing=fs.readFileSync(path.join(dist,slug,'index.html'),'utf8');
  const html=meta(replaceRoot(existing,toolBody(slug)),toolSeo[slug].seoTitle,toolSeo[slug].seoDescription,origin+'/'+slug+'/');
  writePage(slug,html);
}
for (const tool of editorRoutes) {
  const body=`<main><p class="crumb">${link('/','MyPDFBuilder')} / ${esc(tool.name)}</p><h1>${esc(tool.name)}</h1><p class="intro">${esc(tool.intro)}</p><p>Enable JavaScript to use the interactive editor.</p><h2>How to use it</h2><ol>${tool.steps.map((s)=>`<li>${esc(s)}</li>`).join('')}</ol><p>${link('/edit-pdf/','More PDF editing options')}</p></main>`;
  writePage(tool.slug,meta(replaceRoot(base,body),tool.name+' | MyPDFBuilder',tool.intro,origin+'/'+tool.slug+'/'));
}
function staticPage(route,title,description,body,adPage='') {
  const url=origin+'/'+route+'/';
  const pageNav = nav.replace('</nav>', '<button type="button" data-theme-toggle>Change theme</button><select id="site-language" aria-label="Select language"><option value="en">English</option><option value="es">Español</option><option value="fr">Français</option><option value="de">Deutsch</option><option value="hi">हिन्दी</option><option value="pt">Português</option><option value="zh">中文</option><option value="ar">العربية</option><option value="ja">日本語</option><option value="ko">한국어</option><option value="ru">Русский</option><option value="it">Italiano</option><option value="tr">Türkçe</option><option value="id">Indonesia</option><option value="bn">বাংলা</option></select></nav>');
  const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><script src="/content-theme.js"></script><script type="module" src="/localize-content.js"></script><title>${esc(title)} | MyPDFBuilder</title><meta name="description" content="${esc(description)}"><link rel="canonical" href="${url}"><meta property="og:url" content="${url}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><link rel="icon" href="/favicon.svg"><link rel="stylesheet" href="/content.css">${adPage ? '<script type="module" src="/ad-loader.js"></script>' : ''}</head><body style="margin:0" ${adPage ? 'data-ad-page="'+adPage+'"' : ''}><div class="content-page">${pageNav}${body}${footer}</div></body></html>`;
  writePage(route,html);
}
staticPage('faq','Frequently Asked Questions','Answers to common questions about using MyPDFBuilder and its browser-based PDF tools.',`<main><p class="crumb">${link('/','MyPDFBuilder')} / FAQ</p><h1>MyPDFBuilder Frequently Asked Questions</h1><p class="intro">Find answers about file processing, PDF conversion and the available tools.</p>${siteFaq.map(({question,answer})=>`<section><h2>${esc(question)}</h2><p>${esc(answer)}</p></section>`).join('')}<p>${link('/tools/','Explore PDF tools')}</p></main>`);
staticPage('guides','PDF Guides','Practical guides to PDF conversion, page layout and document preparation.',`<main><p class="crumb">${link('/','MyPDFBuilder')} / Guides</p><h1>PDF Guides</h1><p class="intro">Practical instructions for common PDF tasks and page layout choices.</p><ul class="cards">${guideCards}</ul></main>`);
for (const g of guides) {
  const others=guides.filter((item)=>item.slug!==g.slug && item.tool===g.tool);
  const body=`<main><p class="crumb">${link('/','MyPDFBuilder')} / ${link('/guides/','Guides')} / ${esc(g.title)}</p><h1>${esc(g.title)}</h1><p class="intro">${esc(g.description)}</p><h2>Steps</h2><ol>${g.steps.map((s)=>`<li>${esc(s)}</li>`).join('')}</ol><h2>Example and considerations</h2><p class="note">${esc(g.example)}</p><p><a class="action" href="/${g.tool}/">Open ${esc(names[g.tool])}</a></p><aside hidden data-ad-placement="guide-article-end" aria-label="Advertisement"></aside><h2>Related reading</h2><ul>${others.map((item)=>`<li>${link('/guides/'+item.slug+'/',item.title)}</li>`).join('')}<li>${link('/guides/','All PDF guides')}</li></ul><aside hidden data-ad-placement="guide-footer" aria-label="Advertisement"></aside></main>`;
  staticPage('guides/'+g.slug,g.title,g.description,body,'guide');
}
for (const item of info) {
  const body=`<main><p class="crumb">${link('/','MyPDFBuilder')} / ${esc(item.title)}</p><h1>${esc(item.title)}</h1><p class="intro">${esc(item.description)}</p>${item.sections.map(([h,p])=>`<section><h2>${esc(h)}</h2><p>${esc(p)}</p></section>`).join('')}${item.slug==='contact' ? '<p><a class="action" href="mailto:support@mypdfbuilder.com">Open email draft</a> '+link('/#contact','Use the contact form')+'</p>' : ''}<p>${link('/guides/','Explore PDF guides')}</p></main>`;
  staticPage(item.slug,item.title,item.description,body);
}
const routes=['','tools',...Object.keys(tools), ...editorRoutes.map((t)=>t.slug), 'faq', 'guides',...guides.map((g)=>'guides/'+g.slug),...info.map((i)=>i.slug)];
const sitemap=`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${routes.map((r)=>`  <url><loc>${origin}/${r ? r+'/' : ''}</loc></url>`).join('\n')}\n</urlset>\n`;
fs.writeFileSync(path.join(dist,'sitemap.xml'),sitemap);
if (process.argv.includes('--sync-public')) fs.writeFileSync('public/sitemap.xml',sitemap);
console.log(`Generated ${routes.length} canonical pages with readable content.`);
