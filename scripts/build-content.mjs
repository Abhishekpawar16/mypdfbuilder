import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { toolSeo } from './read-tool-seo.mjs';

const dist = path.resolve('dist');
const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const tools = readJson('src/data/toolContent.json');
const guides = readJson('src/data/guides.json');
const info = readJson('src/data/infoPages.json');
const siteFaq = readJson('src/data/siteFaq.json');
const toolQuestions = readJson('src/data/toolQuestions.json');
const audioVideoTools = readJson('src/data/audioVideoTools.json');
const formats = readJson('src/data/toolFormats.json');
const examples = readJson('src/data/toolExamples.json');
const names = {
  'text-to-pdf':'Text to PDF','jpg-to-pdf':'JPG to PDF','merge-pdf':'Merge PDF',
  'split-pdf':'Split PDF','compress-pdf':'Compress PDF','pdf-to-jpg':'PDF to JPG',
  'pdf-to-text':'PDF to Text','html-to-pdf':'HTML to PDF','word-to-pdf':'Word to PDF',
  'powerpoint-to-pdf':'PowerPoint to PDF','excel-to-pdf':'Excel to PDF',
  'pdf-to-word':'PDF to Word','pdf-to-powerpoint':'PDF to PowerPoint',
  'pdf-to-excel':'PDF to Excel','pdf-to-pdfa':'PDF Archive Metadata','edit-pdf':'Edit PDF',
  'sign-pdf':'Sign PDF','protect-pdf':'Protect PDF','unlock-pdf':'Unlock PDF'
};
const related = readJson('src/data/relatedTools.json');
const editorPages = readJson('src/data/editorPages.json');
const extraLinks = readJson('src/data/extraLinks.json');
const toolDetails = readJson('src/data/toolDetails.json');
const mediaDetails = readJson('src/data/mediaDetails.json');
const mediaCategories = readJson('src/data/mediaCategories.json');
const esc = (s) => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
const link = (url, title) => `<a href="${esc(url)}">${esc(title)}</a>`;
const languageOptions = Object.entries({en:'EN',es:'ES',fr:'FR',de:'DE',hi:'HI',pt:'PT',zh:'ZH',ar:'AR',ja:'JA',ko:'KO',ru:'RU',it:'IT',tr:'TR',id:'ID',bn:'BN'}).map(([code,label])=>`<option value="${code}">${label}</option>`).join('');
const footerLanguageOptions = Object.entries({en:'English',es:'Español',fr:'Français',de:'Deutsch',hi:'हिन्दी',pt:'Português',zh:'中文',ar:'العربية',ja:'日本語',ko:'한국어',ru:'Русский',it:'Italiano',tr:'Türkçe',id:'Indonesia',bn:'বাংলা'}).map(([code,label])=>`<option value="${code}">${label}</option>`).join('');
const staticNavLinks = `${link('/tools/','All Tools')}${link('/tools/?category=organize','Organize PDF')}${link('/tools/?category=optimize','Optimize PDF')}${link('/tools/?category=edit','Edit PDF')}${link('/guides/','Guides')}${link('/audio-video-tools/','Audio & Video')}${link('/tools/?category=convert','Convert PDF')}${link('/tools/','All PDF Tools')}`;
const nav = `<header class="mpb-static-header"><div class="mpb-static-header__inner"><a class="mpb-static-brand" href="/" aria-label="MyPDFBuilder"><img src="/favicon.svg" alt="" width="48" height="48"><span>MyPDF<span>Builder</span></span></a><nav class="mpb-static-primary" aria-label="Primary navigation">${staticNavLinks}</nav><div class="mpb-static-controls"><label class="mpb-static-language"><span class="sr-only">Select language</span><select id="site-language" aria-label="Select language">${languageOptions}</select></label><button type="button" class="mpb-static-theme" data-theme-toggle aria-label="Switch to dark mode"><span aria-hidden="true">☾</span></button><a class="mpb-static-cta" href="/tools/">Explore tools</a><details class="mpb-static-menu"><summary aria-label="Toggle navigation menu">☰</summary><nav aria-label="Mobile navigation">${staticNavLinks}</nav></details></div></div></header>`;
const footer = `<footer class="site-footer mpb-static-footer"><div class="site-footer__grid"><section class="mpb-static-footer-brand"><a class="mpb-static-brand" href="/" aria-label="MyPDFBuilder"><img src="/favicon.svg" alt="" width="40" height="40"><span>MyPDF<span>Builder</span></span></a><p>mypdfbuilder.com — free, privacy-first browser tools for PDF, audio and video tasks. Selected files are processed locally in your browser.</p><label>Language<select data-site-language aria-label="Select language">${footerLanguageOptions}</select></label></section><section><h2>Navigation</h2><nav aria-label="Navigation">${[['/','Home'],['/tools/','All PDF tools'],['/tools/?category=organize','Organize PDF'],['/tools/?category=optimize','Optimize PDF'],['/tools/?category=convert','Convert PDF'],['/tools/?category=edit','Edit PDF'],['/audio-video-tools/','Audio & Video'],['/audio-tools/','Audio Tools'],['/video-tools/','Video Tools'],['/subtitle-tools/','Subtitle Tools'],['/guides/','Guides'],['/faq/','Frequently Asked Questions'],['/contact/','Contact'],['/about/','About'],['/file-processing/','File processing information']].map(([u,t])=>link(u,t)).join('')}</nav></section><section><h2>Explore PDF tools</h2><nav aria-label="Explore PDF tools">${[['/merge-pdf/','Merge PDF'],['/split-pdf/','Split PDF'],['/jpg-to-pdf/','JPG to PDF'],['/compress-pdf/','Compress PDF'],['/text-to-pdf/','Text to PDF']].map(([u,t])=>link(u,t)).join('')}</nav></section><section><h2>Legal &amp; Compliance</h2><nav aria-label="Legal and compliance">${[['/privacy-policy/','Privacy Policy'],['/terms/','Terms and Conditions'],['/disclaimer/','Disclaimer'],['/file-processing/','File processing information']].map(([u,t])=>link(u,t)).join('')}</nav></section></div><div class="mpb-static-footer-bottom"><p>&copy; ${new Date().getFullYear()} MyPDFBuilder (mypdfbuilder.com). All rights reserved.</p><p><span aria-hidden="true">◎</span> 100% Client-Side Browser Processing</p></div></footer>`;
const editorRoutes = Object.entries(editorPages).map(([slug,page])=>({ slug, name:page.name, intro:page.intro, description:page.description }));
const toolCards = Object.keys(tools).map((slug)=>`<li>${link('/'+slug+'/',names[slug])}<p>${esc(tools[slug].intro)}</p></li>`).join('') + editorRoutes.map((t)=>`<li>${link('/'+t.slug+'/',t.name)}<p>${esc(t.intro)}</p></li>`).join('');
const guideCards = guides.map((g)=>`<li>${link('/guides/'+g.slug+'/',g.title)}<p>${esc(g.description)}</p></li>`).join('');
const home = `<main><h1>One clean workspace for PDF, Audio &amp; Video files.</h1><p class="intro">Create, combine and convert documents in your browser. Choose a tool to see its supported formats and available settings.</p><p>${link('/audio-video-tools/','Explore Audio & Video Tools')}</p><h2>Explore PDF tools</h2><ul class="cards">${toolCards}</ul><h2>How MyPDFBuilder works</h2><ol><li>Choose the tool for your task.</li><li>Select your files and adjust the available settings.</li><li>Download the result and check it before sharing.</li></ol><h2>What to expect</h2><p>The tools work in a modern browser without an account. Selected files are processed on your device. Some conversions extract text and can omit the original layout, so review the result before submitting it.</p><p>${link('/file-processing/','Read about file processing')}</p><h2>Common questions</h2><h3>Can I combine photos?</h3><p>JPG to PDF accepts multiple images. Choose a paper size or original image size, arrange the images and download one PDF.</p><h3>Why is a compressed PDF still large?</h3><p>Object stream optimization can reduce structural overhead. Image-heavy scans may remain large because the tool does not downsample images.</p><h2>Learn about PDF documents</h2><p>Read practical guides on page sizes, image quality and preparing documents.</p>${link('/guides/','Browse PDF guides')}<h2>About MyPDFBuilder</h2><p>${link('/about/','About the project')} · ${link('/privacy-policy/','Privacy policy')} · ${link('/faq/','Frequently asked questions')}</p></main>`;
const sectionsHtml = (list=[]) => list.map(([h,p])=>`<h2>${esc(h)}</h2><p>${esc(p)}</p>`).join('');
const toolBody = (slug) => {
  const t=tools[slug];
  const questions=(toolQuestions[slug] || []).map(({question,answer})=>`<dt>${esc(question)}</dt><dd>${esc(answer)}</dd>`).join('');
  const guideLinks=guides.filter((g)=>g.tool===slug).map((g)=>`<li>${link('/guides/'+g.slug+'/',g.title)}</li>`).join('');
return `<main><p class="crumb">${link('/','MyPDFBuilder')} / ${link('/tools/','All PDF Tools')} / ${esc(names[slug])}</p><h1>${esc(toolSeo[slug].h1)}</h1><p class="intro">${esc(t.intro)}</p><p>Enable JavaScript to use the interactive tool.</p><h2>Supported formats</h2><p>${esc(formats[slug])}</p><h2>How to use ${esc(names[slug])}</h2><ol>${t.steps.map((s)=>`<li>${esc(s)}</li>`).join('')}</ol><h2>What should I check?</h2><p>${esc(t.note)}</p><p>${esc(examples[slug])}</p>${sectionsHtml(toolDetails[slug])}${questions ? `<h2>Frequently Asked Questions</h2><dl>${questions}</dl>` : ''}<h2>Related tools and guides</h2><ul>${related[slug].map((s)=>`<li>${link('/'+s+'/',names[s])}</li>`).join('')}${(extraLinks[slug]||[]).map(([url,label])=>`<li>${link(url,label)}</li>`).join('')}${guideLinks}</ul></main>`;
};
const wrap = (body, modifier = '') => `<div class="content-page${modifier ? ' '+modifier : ''}">${nav}${body}${footer}</div>`;
const base = fs.readFileSync(path.join(dist,'index.html'),'utf8');
const replaceRoot = (html, body, modifier = '') => {
  const rootStart = html.indexOf('<div id="root">');
  if (rootStart < 0) throw new Error('Could not find the application root in generated HTML.');
  const divTags = /<\/?div\b[^>]*>/gi;
  divTags.lastIndex = rootStart;
  let depth = 0;
  let rootEnd = -1;
  for (let match = divTags.exec(html); match; match = divTags.exec(html)) {
    if (match[0].startsWith('</')) depth -= 1;
    else if (!match[0].endsWith('/>')) depth += 1;
    if (depth === 0) {
      rootEnd = divTags.lastIndex;
      break;
    }
  }
  if (rootEnd < 0) throw new Error('Could not find the end of the application root in generated HTML.');
  let tail = html.slice(rootEnd).replace(/^\s*<noscript>[\s\S]*?<\/noscript>/i, '');
  const replaced = `${html.slice(0, rootStart)}<div id="root">${wrap(body,modifier)}</div>${tail}`;
  return replaced.includes('href="/content.css"')
    ? replaced
    : replaced.replace('</head>','<link rel="stylesheet" href="/content.css" />\n  </head>');
};
function meta(html, title, description, url) {
  const replacements = [
    [/<title>[\s\S]*?<\/title>/,`<title>${esc(title)}</title>`],
    [/<meta\s+name="description"[\s\S]*?\/>/,`<meta name="description" content="${esc(description)}" />`],
    [/<link\s+rel="canonical"[\s\S]*?\/>/,`<link rel="canonical" href="${url}" />`],
    [/<meta\s+property="og:url"[\s\S]*?\/>/,`<meta property="og:image" content="${origin}/brand/og-image.png"><meta property="og:url" content="${url}" />`],
    [/<meta\s+property="og:title"[\s\S]*?\/>/,`<meta property="og:title" content="${esc(title)}" />`],
    [/<meta\s+property="og:description"[\s\S]*?\/>/,`<meta property="og:description" content="${esc(description)}" />`],
    [/<meta\s+name="twitter:url"[\s\S]*?\/>/,`<meta name="twitter:url" content="${url}" />`],
    [/<meta\s+name="twitter:title"[\s\S]*?\/>/,`<meta name="twitter:title" content="${esc(title)}" />`],
    [/<meta\s+name="twitter:description"[\s\S]*?\/>/,`<meta name="twitter:description" content="${esc(description)}" />`]
  ];
  return replacements.reduce((h,[pattern,value])=>h.replace(pattern,()=>value),html);
}
const ldPattern = /<script type="application\/ld\+json">[\s\S]*?<\/script>/g;
const ldScript = (graph) => `<script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@graph':graph}).replace(/</g,'\\u003c')}</script>`;
const crumbs = (items) => ({'@type':'BreadcrumbList',itemListElement:items.map(([name,path],i)=>({'@type':'ListItem',position:i+1,name,item:'https://mypdfbuilder.com'+path}))});
const withSchema = (html, graph) => html.replace(ldPattern,'').replace('</head>',()=>`${ldScript(graph)}\n</head>`);
function writePage(route, html) {
  const dir=path.join(dist,route);
  fs.mkdirSync(dir,{recursive:true});
  if (!html.includes('name="google-adsense-account"')) {
    html=html.replace('</head>', '<meta name="google-adsense-account" content="ca-pub-9543978037261848">\n</head>');
  }
  fs.writeFileSync(path.join(dir,'index.html'),html);
}
const origin='https://mypdfbuilder.com';
fs.writeFileSync(path.join(dist,'index.html'),meta(replaceRoot(base,home),'MyPDFBuilder – Free PDF, Audio & Video Tools Online','Create, combine and convert documents with free browser PDF tools. Explore formats, settings and practical PDF guides.',origin+'/'));
writePage('tools',withSchema(meta(replaceRoot(base,`<main><h1>All PDF Tools</h1><p>Browse the available document tools or choose a tool to open its workspace.</p><ul class="cards">${toolCards}</ul></main>`),'All PDF Tools – Free Online | MyPDFBuilder','Browse and search MyPDFBuilder tools for organizing, optimizing, converting and editing documents.',origin+'/tools/'),[crumbs([['MyPDFBuilder','/'],['All PDF Tools','/tools/']])]));
for (const slug of Object.keys(tools)) {
  const existing=fs.readFileSync(path.join(dist,slug,'index.html'),'utf8');
  const html=meta(replaceRoot(existing,toolBody(slug)),toolSeo[slug].seoTitle,toolSeo[slug].seoDescription,origin+'/'+slug+'/');
  writePage(slug,html);
}
for (const tool of editorRoutes) {
  const page=editorPages[tool.slug];
  const body=`<main><p class="crumb">${link('/','MyPDFBuilder')} / ${link('/tools/','All PDF Tools')} / ${esc(tool.name)}</p><h1>${esc(page.h1)}</h1><p class="intro">${esc(tool.intro)}</p><p>Enable JavaScript to use the interactive editor.</p><h2>Supported formats</h2><p>${esc(page.formats)}</p><h2>How to use ${esc(tool.name)}</h2><ol>${page.steps.map((s)=>`<li>${esc(s)}</li>`).join('')}</ol><h2>What should I check?</h2><p>${esc(page.note)}</p>${sectionsHtml(toolDetails[tool.slug])}<h2>Frequently Asked Questions</h2><dl>${page.questions.map(({question,answer})=>`<dt>${esc(question)}</dt><dd>${esc(answer)}</dd>`).join('')}</dl><h2>Related tools</h2><ul>${page.related.map(([url,label])=>`<li>${link(url,label)}</li>`).join('')}</ul></main>`;
  writePage(tool.slug,withSchema(meta(replaceRoot(base,body),tool.slug==='crop-pdf'?'Crop PDF Pages Online Free | MyPDFBuilder':'Add Watermark to PDF Online Free | MyPDFBuilder',tool.description,origin+'/'+tool.slug+'/'),[{'@type':'WebApplication',name:tool.name,url:origin+'/'+tool.slug+'/',description:tool.description,applicationCategory:'UtilitiesApplication',operatingSystem:'All',offers:{'@type':'Offer',price:'0',priceCurrency:'USD'}},crumbs([['MyPDFBuilder','/'],['All PDF Tools','/tools/'],[tool.name,'/'+tool.slug+'/']])]));
}
const audioVideoMarks = {
  'compress-video':'<svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="12" rx="2"/><path d="m9 10 3 2-3 2zM3 9h2m-2 6h2m14-6h2m-2 6h2"/></svg>',
  'video-to-webm':'<svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="12" rx="2"/><path d="m10 10 4 2-4 2zM7 3h10m-3-2 3 2-3 2"/></svg>',
  'extract-audio':'<svg viewBox="0 0 24 24"><path d="M4 10v4m4-8v12m4-15v18m4-14v10m4-7v4"/></svg>',
  'audio-to-wav':'<svg viewBox="0 0 24 24"><path d="M2 12h2l2-6 4 12 4-14 4 12 2-4h2"/></svg>',
  'compress-audio':'<svg viewBox="0 0 24 24"><path d="M4 10v4h4l5 4V6l-5 4zM17 9a5 5 0 0 1 0 6m2-9a9 9 0 0 1 0 12"/></svg>',
  'mp3-to-wav':'<svg viewBox="0 0 24 24"><path d="M9 18V5l12-2v13M9 9l12-2"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
  'm4a-to-wav':'<svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M9 15v3m3-5v5m3-7v7"/></svg>',
  'ogg-to-wav':'<svg viewBox="0 0 24 24"><path d="M3 10v4m4-7v10m4-13v16m4-13v10m4-7v4"/></svg>',
  'flac-to-wav':'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1"/></svg>',
  'aac-to-wav':'<svg viewBox="0 0 24 24"><path d="M4 10v4m4-8v12m4-15v18m4-14v10m4-7v4"/><path d="M2 4h2m16 16h2"/></svg>',
  'mp4-to-webm':'<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9 5 3-5 3zM7 2h10"/></svg>',
  'mov-to-webm':'<svg viewBox="0 0 24 24"><path d="M3 6h18l-2 4H1zM3 6v13h18V6M6 6l2 4m3-4 2 4m3-4 2 4"/></svg>',
  'mkv-to-webm':'<svg viewBox="0 0 24 24"><path d="M4 3h12l4 4v14H4zM16 3v5h4M8 13h8m-8 4h5"/></svg>',
  'audio-trimmer':'<svg viewBox="0 0 24 24"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="m8.1 8.1 12.8 12.8M8.1 15.9 20.9 3.1"/></svg>',
  'video-trimmer':'<svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="12" rx="2"/><path d="m10 10 4 2-4 2zM2 3l4 4m16 14-4-4"/></svg>',
  'merge-wav-audio':'<svg viewBox="0 0 24 24"><path d="M3 7h7l3 5h8M3 17h7l3-5m3-3 3 3-3 3"/></svg>',
  'audio-metadata':'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 11v6m0-10h.01"/></svg>',
  'video-metadata':'<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 8h10M7 12h6M7 16h3"/></svg>',
  'srt-to-vtt':'<svg viewBox="0 0 24 24"><path d="M4 5h16v14H4zM7 9h10M7 12h7M7 15h9"/></svg>',
  'vtt-to-srt':'<svg viewBox="0 0 24 24"><path d="M4 5h16v14H4zM7 9h10M7 12h7M7 15h9M12 2v3m0 14v3"/></svg>',
};
const audioVideoCards = audioVideoTools.map((tool)=>`<li class="av-tool-card"><span class="av-tool-mark av-tool-mark--${esc(tool.slug)}" aria-hidden="true">${audioVideoMarks[tool.slug] || audioVideoMarks['video-to-webm']}</span><div class="av-tool-card__content">${link('/audio-video-tools/'+tool.slug+'/',tool.name)}<p>${esc(tool.description)}</p><p class="av-tool-card__io"><strong>Input:</strong> ${esc(tool.inputLabel)} <span aria-hidden="true">→</span> <strong>Output:</strong> ${esc(tool.outputLabel)}</p></div></li>`).join('');
const audioVideoRelatedGuides = guides.slice(0,3).map((guide)=>`<li>${link('/guides/'+guide.slug+'/',guide.title)}<p>${esc(guide.description)}</p></li>`).join('');
const audioVideoHeroMarks = audioVideoTools.slice(0,4).map((tool)=>`<span class="av-tool-mark av-tool-mark--${esc(tool.slug)}">${audioVideoMarks[tool.slug] || audioVideoMarks['video-to-webm']}</span>`).join('');
const audioVideoFaq = [
  ['Which audio and video formats are supported?','The tools accept the formats shown on each page. Whether a file can be decoded or recorded depends on the codecs supported by your browser and device.'],
  ['How do I convert audio files?','Choose a format-specific WAV converter or the general Audio Converter to WAV. The output settings let you choose sample rate, channel count and bit depth.'],
  ['Can I trim or merge audio?','Audio Cutter exports a selected time range as WAV. Merge WAV Audio joins two to ten WAV files in the order shown on the page.'],
  ['What does video compression do?','It records a playable video as WebM with a selected resolution and quality profile. The output may be larger when the source is already efficient.'],
  ['Can I extract audio from video?','Yes. The Extract Audio tool records the video audio track in an audio-only format supported by your browser.'],
  ['Does MyPDFBuilder transcribe speech or generate subtitles?','No speech recognition service is configured. SRT and WebVTT files can be converted between formats, but audio is not transcribed and subtitles are not generated.'],
  ['What are the file size and duration limits?','Audio tools accept up to 50 MB and five minutes. Video tools accept up to 100 MB and ten minutes. Each page displays its own limits.'],
  ['Are my files uploaded or stored?','No. These media tools process selected files in the browser. Removing a file clears it from the tool workspace; the browser does not send it to MyPDFBuilder.'],
  ['Do I need to install software?','No installation is required. Use a current browser that supports the selected media format.'],
];
const categoryOf = (slug) => mediaCategories.find((c)=>c.tools.includes(slug));
function audioVideoSchema(tool) {
  const pageUrl=origin+'/audio-video-tools/'+(tool ? tool.slug+'/' : '');
  const graph=[{
    '@type':'WebPage', name:tool ? tool.name : 'Audio & Video Tools', url:pageUrl,
    description:tool ? tool.seoDescription : 'Convert, compress and extract compatible audio and video files locally in your browser.',
    breadcrumb:{'@type':'BreadcrumbList',itemListElement:[
      {'@type':'ListItem',position:1,name:'MyPDFBuilder',item:origin+'/'},
      {'@type':'ListItem',position:2,name:'Audio & Video Tools',item:origin+'/audio-video-tools/'},
      ...(tool ? [{'@type':'ListItem',position:3,name:categoryOf(tool.slug).name,item:origin+'/'+categoryOf(tool.slug).slug+'/'},{'@type':'ListItem',position:4,name:tool.name,item:pageUrl}] : []),
    ]},
  }];
  if (tool) graph.push({'@type':'WebApplication',name:tool.name+' | MyPDFBuilder',url:pageUrl,description:tool.seoDescription,applicationCategory:'MultimediaApplication',operatingSystem:'Any',browserRequirements:'A modern browser with compatible media codecs',offers:{'@type':'Offer',price:'0',priceCurrency:'USD'}});
  return JSON.stringify({'@context':'https://schema.org','@graph':graph});
}
function audioVideoPage(route,title,description,body,tool=null) {
  if (!tool) body=body.replace('</main>',`<section class="av-info"><h2>Related articles</h2><p>Step-by-step guides for common document and file tasks.</p><ul class="cards">${audioVideoRelatedGuides}</ul></section></main>`);
  const html=meta(replaceRoot(base,body,'av-page'),title,description,origin+'/'+route+'/').replace(ldPattern,'')
    .replace('</head>',`<script src="/content-theme.js"></script><script defer src="/localize-content.js"></script><script type="application/ld+json">${audioVideoSchema(tool)}</script>\n</head>`);
  writePage(route,html);
}
audioVideoPage('audio-video-tools','Audio & Video Tools | MyPDFBuilder','Convert, compress, trim and inspect compatible audio and video files in your browser. See supported formats and per-tool limits.',`<main class="av-main"><section class="av-hero"><p class="crumb">${link('/','MyPDFBuilder')} / Audio &amp; Video Tools</p><p class="av-kicker">Browser-powered media tools</p><h1>Free Online Audio &amp; Video Tools</h1><p class="intro">${mediaCategories.map((c)=>link('/'+c.slug+'/',c.name)).join(' · ')}</p><p class="intro">Convert, compress, trim, extract and inspect media with browser-based tools.</p><p class="av-privacy">Files are processed on your device. Browser codec support varies by device and file format.</p><div class="av-stats"><span><strong>100%</strong> local processing</span><span>No server uploads</span><span><strong>${audioVideoTools.length}</strong> tools</span></div><a class="action av-action" href="#tools">Explore tools <span aria-hidden="true">→</span></a><div class="av-hero-orbit" aria-hidden="true">${audioVideoHeroMarks}</div></section>
<section id="tools" class="av-directory"><div class="av-section-head"><div><p class="av-kicker">Audio · Video · Compression</p><h2>Choose a media tool</h2></div><p class="av-count">${audioVideoTools.length} available</p></div><ul class="cards av-cards">${audioVideoCards}</ul><div class="av-note"><strong>Transcription and subtitles</strong><p>SRT and WebVTT conversion is available. Speech-to-text and automatic subtitles need a transcription engine that is not configured.</p></div></section>
<section class="av-info av-workflow"><div class="av-info-head"><p class="av-kicker">Simple browser workflow</p><h2>How it works</h2><p>Choose an audio or video tool, select a local file, set the available options, then process and download your copy.</p></div><div class="av-steps"><article><span>01</span><h3>Choose your media tool</h3><p>Pick an audio or video task from the tool list above.</p></article><article><span>02</span><h3>Select a file and options</h3><p>Add a supported file and adjust the controls available for that task.</p></article><article><span>03</span><h3>Process and download</h3><p>Run the conversion in your browser, then save the finished file.</p></article></div><div class="av-privacy-card"><div><p class="av-kicker">Privacy and compatibility</p><h2>Private processing on your device</h2><p>Audio and video files are processed in your browser and are not uploaded to MyPDFBuilder or stored on a conversion server.</p></div><aside><strong>Check compatibility</strong><p>Browser codec support varies. A format that plays on one device may not convert on another; each tool shows its supported inputs and limits.</p></aside></div></section>
<section class="av-faq"><div class="av-faq-head"><p class="av-kicker">Audio &amp; Video</p><h2>Frequently Asked Questions</h2><p>Answers to common questions about audio and video tools, supported formats and local processing.</p></div><div class="av-faq-list">${audioVideoFaq.map(([question,answer])=>`<details><summary>${esc(question)}<span aria-hidden="true">⌄</span></summary><p>${esc(answer)}</p></details>`).join('')}</div><div class="av-related"><div><h3>Related tools</h3><p>Explore the PDF tools alongside your media workflows.</p></div><nav aria-label="Related PDF tools">${link('/pdf-to-jpg/','PDF to JPG')}${link('/jpg-to-pdf/','JPG to PDF')}${link('/tools/','Browse PDF tools')}</nav></div></section></main>`);
for (const tool of audioVideoTools) {
  const body=`<main><p class="crumb">${link('/','MyPDFBuilder')} / ${link('/audio-video-tools/','Audio & Video Tools')} / ${link('/'+categoryOf(tool.slug).slug+'/',categoryOf(tool.slug).name)} / ${esc(tool.name)}</p><h1>${esc(tool.h1)}</h1><p class="intro">${esc(tool.description)}</p><p>Enable JavaScript to use the local processing interface. Your selected media is processed in your browser.</p><h2>Supported formats</h2><p>${esc(tool.formats)}</p><p>Maximum input: ${tool.maxBytes/(1024*1024)} MB. Maximum duration: ${tool.maxDuration/60} minutes. Browser codec support can vary.</p><h2>How to use ${esc(tool.name)}</h2><ol>${tool.steps.map((step)=>`<li>${esc(step)}</li>`).join('')}</ol>${sectionsHtml(mediaDetails[tool.slug])}<h2>Frequently Asked Questions</h2><dl>${tool.faq.map(({question,answer})=>`<dt>${esc(question)}</dt><dd>${esc(answer)}</dd>`).join('')}</dl><h2>Privacy and compatibility</h2><p>Files are not uploaded. Source decoding and output recording are handled by your browser, so the same file may work on one browser and fail on another. Review the result before sharing it.</p><h2>Related Audio &amp; Video tools</h2><ul>${tool.related.map((slug)=>audioVideoTools.find((other)=>other.slug===slug)).map((other)=>`<li>${link('/audio-video-tools/'+other.slug+'/',other.name)}</li>`).join('')}</ul><p>${link('/privacy-policy/','Privacy Policy')} · ${link('/file-processing/','File Processing Information')}</p></main>`;
  audioVideoPage('audio-video-tools/'+tool.slug,tool.seoTitle,tool.seoDescription,body,tool);
}
for (const route of ['audio-video-tools', ...audioVideoTools.map((tool)=>'audio-video-tools/'+tool.slug)]) {
  const source=path.join(dist,route,'index.html');
  const alias=path.join(dist,route.replace(/^audio-video-tools/,'media'),'index.html');
  fs.mkdirSync(path.dirname(alias),{recursive:true});
  fs.copyFileSync(source,alias);
}
const audioVideoPreviewPath = path.join(dist,'audio-video-tools','preview.html');
const audioVideoLanding = fs.readFileSync(path.join(dist,'audio-video-tools','index.html'),'utf8')
  .replace('href="/content.css"','href="../content.css"')
  .replaceAll('href="/favicon.svg"','href="../favicon.svg"')
  .replaceAll('src="/favicon.svg"','src="../favicon.svg"')
  .replaceAll('src="/content-theme.js"','src="../content-theme.js"')
  .replaceAll('src="/localize-content.js"','src="../localize-content.js"');
fs.writeFileSync(audioVideoPreviewPath,audioVideoLanding);
const linkify = (text) => text.replace(/https:\/\/[^\s<]+[^\s<.,]/g,(url)=>`<a href="${url}" rel="noopener noreferrer">${url}</a>`);
function staticPage(route,title,description,body,adPage='',pageTitle='') {
  const url=origin+'/'+route+'/';
  const pageNav = nav;
  const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><script src="/content-theme.js"></script><script defer src="/localize-content.js"></script><title>${esc(pageTitle || (title.length > 45 ? title : title+' | MyPDFBuilder'))}</title><meta name="description" content="${esc(description)}"><link rel="canonical" href="${url}"><meta property="og:image" content="${origin}/brand/og-image.png"><meta property="og:url" content="${url}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:type" content="${adPage==='guide'?'article':'website'}"><meta property="og:site_name" content="MyPDFBuilder"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(description)}"><meta name="twitter:image" content="${origin}/brand/og-image.png"><link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" type="image/png" sizes="96x96" href="/icon-96.png"><link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png"><link rel="icon" type="image/svg+xml" href="/favicon.svg"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="stylesheet" href="/content.css">${ldScript(route.startsWith('guides/') ? [{'@type':'Article',headline:title,description,mainEntityOfPage:url,image:origin+'/brand/og-image.png',author:{'@type':'Organization',name:'MyPDFBuilder',url:origin+'/'},publisher:{'@type':'Organization',name:'MyPDFBuilder',logo:{'@type':'ImageObject',url:origin+'/brand/logo-512.png'}}},crumbs([['MyPDFBuilder','/'],['Guides','/guides/'],[title,'/'+route+'/']])] : [crumbs([['MyPDFBuilder','/'],[title,'/'+route+'/']])])}${adPage ? '<script type="module" src="/ad-loader.js"></script>' : ''}</head><body style="margin:0" ${adPage ? 'data-ad-page="'+adPage+'"' : ''}><div class="content-page">${pageNav}${body}${footer}</div></body></html>`;
  writePage(route,html);
}
staticPage('faq','Frequently Asked Questions','Answers to common questions about using MyPDFBuilder and its browser-based PDF tools.',`<main><p class="crumb">${link('/','MyPDFBuilder')} / FAQ</p><h1>MyPDFBuilder Frequently Asked Questions</h1><p class="intro">Find answers about file processing, PDF conversion and the available tools.</p>${siteFaq.map(({question,answer})=>`<section><h2>${esc(question)}</h2><p>${esc(answer)}</p></section>`).join('')}<p>${link('/tools/','Explore PDF tools')}</p></main>`);
staticPage('guides','PDF Guides','Practical guides to PDF conversion, page layout and document preparation.',`<main><p class="crumb">${link('/','MyPDFBuilder')} / Guides</p><h1>PDF Guides</h1><p class="intro">Practical instructions for common PDF tasks and page layout choices.</p><ul class="cards">${guideCards}</ul></main>`,'','PDF Guides: Merge, Split, Compress & Convert | MyPDFBuilder');
for (const g of guides) {
  const same=guides.filter((item)=>item.slug!==g.slug && item.tool===g.tool);
  const at=guides.indexOf(g);
  const others=[...new Set([...same,...[1,2,3].map((step)=>guides[(at+step)%guides.length])])].filter((item)=>item.slug!==g.slug);
  const body=`<main><p class="crumb">${link('/','MyPDFBuilder')} / ${link('/guides/','Guides')} / ${esc(g.title)}</p><h1>${esc(g.title)}</h1><p class="intro">${esc(g.description)}</p><h2>Steps</h2><ol>${g.steps.map((s)=>`<li>${esc(s)}</li>`).join('')}</ol>${g.image ? `<figure class="guide-shot"><img src="${g.image.src}" width="${g.image.width}" height="${g.image.height}" alt="${esc(g.image.alt)}" loading="lazy"><figcaption>${esc(g.image.alt)}.</figcaption></figure>` : ''}${g.sections.map(([h,p])=>`<section><h2>${esc(h)}</h2><p>${esc(p)}</p></section>`).join('')}<h2>Example and considerations</h2><p class="note">${esc(g.example)}</p>${g.faq ? `<h2>Frequently Asked Questions</h2><dl>${g.faq.map(([q,a])=>`<dt>${esc(q)}</dt><dd>${esc(a)}</dd>`).join('')}</dl>` : ''}<p><a class="action" href="/${g.tool}/">Open ${esc(names[g.tool] || editorPages[g.tool].name)}</a></p><aside hidden data-ad-placement="guide-article-end" aria-label="Advertisement"></aside><h2>Related reading</h2><ul>${others.map((item)=>`<li>${link('/guides/'+item.slug+'/',item.title)}</li>`).join('')}<li>${link('/guides/','All PDF guides')}</li></ul><aside hidden data-ad-placement="guide-footer" aria-label="Advertisement"></aside></main>`;
  staticPage('guides/'+g.slug,g.title,g.metaDescription,body,'guide');
}
for (const item of info) {
  const body=`<main><p class="crumb">${link('/','MyPDFBuilder')} / ${esc(item.title)}</p><h1>${esc(item.title)}</h1><p class="intro">${esc(item.description)}</p>${item.sections.map(([h,p])=>`<section><h2>${esc(h)}</h2><p>${linkify(esc(p))}</p></section>`).join('')}${item.slug==='contact' ? '<p><a class="action" href="mailto:support@mypdfbuilder.com">Open email draft</a> '+link('/#contact','Use the contact form')+'</p>' : ''}<p>${link('/guides/','Explore PDF guides')}</p></main>`;
  staticPage(item.slug,item.title,item.description,body);
}
for (const category of mediaCategories) {
  const cards=category.tools.map((slug)=>audioVideoTools.find((t)=>t.slug===slug)).map((t)=>`<li>${link('/audio-video-tools/'+t.slug+'/',t.h1)}<p>${esc(t.description)}</p></li>`).join('');
  const others=mediaCategories.filter((c)=>c.slug!==category.slug).map((c)=>`<li>${link('/'+c.slug+'/',c.name)}</li>`).join('');
  staticPage(category.slug,category.title,category.description,`<main><p class="crumb">${link('/','MyPDFBuilder')} / ${link('/audio-video-tools/','Audio & Video Tools')} / ${esc(category.name)}</p><h1>${esc(category.h1)}</h1><p class="intro">${esc(category.intro)}</p><ul class="cards">${cards}</ul>${sectionsHtml(category.sections)}<h2>More tools</h2><ul>${others}<li>${link('/tools/','PDF Tools')}</li></ul></main>`,'',category.title);
  const file=path.join(dist,category.slug,'index.html');
  fs.writeFileSync(file,withSchema(fs.readFileSync(file,'utf8'),[{'@type':'CollectionPage',name:category.h1,url:origin+'/'+category.slug+'/',description:category.description},crumbs([['MyPDFBuilder','/'],['Audio & Video Tools','/audio-video-tools/'],[category.name,'/'+category.slug+'/']])]));
}
const routes=['','tools',...mediaCategories.map((c)=>c.slug),...Object.keys(tools), ...editorRoutes.map((t)=>t.slug), 'audio-video-tools',...audioVideoTools.map((tool)=>'audio-video-tools/'+tool.slug), 'faq', 'guides',...guides.map((g)=>'guides/'+g.slug),...info.map((i)=>i.slug)];
// A page's lastmod moves only when its title, description or main text changes.
const manifestFile='src/data/lastmod.json';
const manifest=fs.existsSync(manifestFile) ? readJson(manifestFile) : {};
const today=process.env.LASTMOD_DATE || new Date().toISOString().slice(0,10);
for (const r of routes) {
  const html=fs.readFileSync(path.join(dist,r,'index.html'),'utf8');
  const content=[/<title>[\s\S]*?<\/title>/,/<meta\s+name="description"[^>]*>/,/<main[\s\S]*<\/main>/].map((p)=>(html.match(p)||[''])[0]).join('').replace(/\/assets\/[^"']+/g,'');
  const hash=crypto.createHash('sha256').update(content).digest('hex').slice(0,16);
  if (manifest[r]?.hash!==hash) manifest[r]={hash,date:today};
}
if (process.argv.includes('--sync-public')) fs.writeFileSync(manifestFile,JSON.stringify(manifest,null,1)+'\n');
const sitemap=`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${routes.map((r)=>`  <url><loc>${origin}/${r ? r+'/' : ''}</loc><lastmod>${manifest[r].date}</lastmod></url>`).join('\n')}\n</urlset>\n`;
fs.writeFileSync(path.join(dist,'sitemap.xml'),sitemap);
if (process.argv.includes('--sync-public')) fs.writeFileSync('public/sitemap.xml',sitemap);
console.log(`Generated ${routes.length} canonical pages with readable content.`);
