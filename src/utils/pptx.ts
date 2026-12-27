// Builds a minimal but complete .pptx with one full-page picture per slide.
// PowerPoint expects a slide master, a layout and a theme as well as the slides.
import JSZip from 'jszip';

export interface PptxPage {
  jpegBase64: string;
  width: number;
  height: number;
}

const EMU_LONG_SIDE = 9144000;
const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const NS = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"';
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const TYPE = 'application/vnd.openxmlformats-officedocument';
const TREE = '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/>';

const relationships = (items: [type: string, target: string][]) =>
  `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${items
    .map(([type, target], i) => `<Relationship Id="rId${i + 1}" Type="${REL}/${type}" Target="${target}"/>`)
    .join('')}</Relationships>`;

function theme(): string {
  const color = (name: string, value: string) => `<a:${name}><a:srgbClr val="${value}"/></a:${name}>`;
  const colors = [['dk1', '000000'], ['lt1', 'FFFFFF'], ['dk2', '1F2937'], ['lt2', 'F3F4F6'], ['accent1', '4F46E5'], ['accent2', '0EA5E9'], ['accent3', '10B981'], ['accent4', 'F59E0B'], ['accent5', 'EF4444'], ['accent6', '8B5CF6'], ['hlink', '2563EB'], ['folHlink', '7C3AED']]
    .map(([name, value]) => color(name, value)).join('');
  const font = '<a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/>';
  const fill = '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>';
  const line = `<a:ln w="9525">${fill}</a:ln>`;
  const effect = '<a:effectStyle><a:effectLst/></a:effectStyle>';
  return `${XML}<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="MyPDFBuilder"><a:themeElements><a:clrScheme name="MyPDFBuilder">${colors}</a:clrScheme><a:fontScheme name="MyPDFBuilder"><a:majorFont>${font}</a:majorFont><a:minorFont>${font}</a:minorFont></a:fontScheme><a:fmtScheme name="MyPDFBuilder"><a:fillStyleLst>${fill.repeat(3)}</a:fillStyleLst><a:lnStyleLst>${line.repeat(3)}</a:lnStyleLst><a:effectStyleLst>${effect.repeat(3)}</a:effectStyleLst><a:bgFillStyleLst>${fill.repeat(3)}</a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>`;
}

export async function buildPptx(pages: PptxPage[]): Promise<Blob> {
  // The slide takes the shape of the first page, so pages are not stretched.
  const first = pages[0];
  const scale = EMU_LONG_SIDE / Math.max(first.width, first.height);
  const slideWidth = Math.max(914400, Math.round(first.width * scale));
  const slideHeight = Math.max(914400, Math.round(first.height * scale));

  const zip = new JSZip();
  const overrides: [part: string, type: string][] = [
    ['/ppt/presentation.xml', 'presentationml.presentation.main+xml'],
    ['/ppt/slideMasters/slideMaster1.xml', 'presentationml.slideMaster+xml'],
    ['/ppt/slideLayouts/slideLayout1.xml', 'presentationml.slideLayout+xml'],
    ['/ppt/theme/theme1.xml', 'theme+xml'],
  ];

  zip.file('_rels/.rels', relationships([['officeDocument', 'ppt/presentation.xml']]));
  zip.file('ppt/theme/theme1.xml', theme());
  zip.file('ppt/slideMasters/slideMaster1.xml', `${XML}<p:sldMaster ${NS}><p:cSld><p:spTree>${TREE}</p:spTree></p:cSld><p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/><p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst></p:sldMaster>`);
  zip.file('ppt/slideMasters/_rels/slideMaster1.xml.rels', relationships([['slideLayout', '../slideLayouts/slideLayout1.xml'], ['theme', '../theme/theme1.xml']]));
  zip.file('ppt/slideLayouts/slideLayout1.xml', `${XML}<p:sldLayout ${NS} type="blank"><p:cSld name="Blank"><p:spTree>${TREE}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`);
  zip.file('ppt/slideLayouts/_rels/slideLayout1.xml.rels', relationships([['slideMaster', '../slideMasters/slideMaster1.xml']]));

  pages.forEach((page, index) => {
    const n = index + 1;
    const fit = Math.min(slideWidth / page.width, slideHeight / page.height);
    const width = Math.round(page.width * fit);
    const height = Math.round(page.height * fit);
    zip.file(`ppt/media/slide${n}.jpg`, page.jpegBase64, { base64: true });
    zip.file(`ppt/slides/slide${n}.xml`, `${XML}<p:sld ${NS}><p:cSld><p:spTree>${TREE}<p:pic><p:nvPicPr><p:cNvPr id="2" name="Page ${n}"/><p:cNvPicPr/><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="rId2"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr><a:xfrm><a:off x="${Math.round((slideWidth - width) / 2)}" y="${Math.round((slideHeight - height) / 2)}"/><a:ext cx="${width}" cy="${height}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic></p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`);
    zip.file(`ppt/slides/_rels/slide${n}.xml.rels`, relationships([['slideLayout', '../slideLayouts/slideLayout1.xml'], ['image', `../media/slide${n}.jpg`]]));
    overrides.push([`/ppt/slides/slide${n}.xml`, 'presentationml.slide+xml']);
  });

  const slideIds = pages.map((_, i) => `<p:sldId id="${256 + i}" r:id="rId${i + 3}"/>`).join('');
  zip.file('ppt/presentation.xml', `${XML}<p:presentation ${NS}><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>${slideIds}</p:sldIdLst><p:sldSz cx="${slideWidth}" cy="${slideHeight}"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>`);
  zip.file('ppt/_rels/presentation.xml.rels', relationships([
    ['slideMaster', 'slideMasters/slideMaster1.xml'],
    ['theme', 'theme/theme1.xml'],
    ...pages.map((_, i): [string, string] => ['slide', `slides/slide${i + 1}.xml`]),
  ]));
  zip.file('[Content_Types].xml', `${XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpg" ContentType="image/jpeg"/>${overrides
    .map(([part, type]) => `<Override PartName="${part}" ContentType="${TYPE}.${type}"/>`)
    .join('')}</Types>`);

  return zip.generateAsync({ type: 'blob', mimeType: `${TYPE}.presentationml.presentation` });
}
