// Lays out plain text blocks into a PDF without dropping content. Pages that only
// use WinAnsi characters keep selectable vector text. Other scripts (Hindi,
// Bengali, Arabic, CJK, emoji) are drawn with the browser's fonts as an image,
// because the standard PDF fonts cannot encode them.

export interface TextBlock {
  text: string;
  size?: number;
  bold?: boolean;
  gapAfter?: number;
  newPage?: boolean;
}

const HEADING_SIZES: Record<string, number> = { H1: 20, H2: 16, H3: 14, H4: 12, H5: 11, H6: 11 };
const BLOCK_TAGS = /^(ADDRESS|ARTICLE|ASIDE|BLOCKQUOTE|CAPTION|DD|DIV|DL|DT|FIELDSET|FIGCAPTION|FIGURE|FOOTER|FORM|H[1-6]|HEADER|HR|LI|MAIN|NAV|OL|P|PRE|SECTION|TABLE|TBODY|TFOOT|THEAD|TR|UL)$/;

// Turns HTML into one text block per paragraph, heading, list item or table row.
// textContent alone would run neighbouring elements together on one line.
export function htmlToBlocks(body: HTMLElement): TextBlock[] {
  const blocks: TextBlock[] = [];
  let text = '';
  const flush = (style: Omit<TextBlock, 'text'> = {}) => {
    const value = text.replace(/^\n+|\s+$/g, '');
    if (value.trim()) blocks.push({ text: value, ...style });
    text = '';
  };
  const walk = (node: Node, preformatted: boolean) => {
    if (node.nodeType === Node.TEXT_NODE) {
      let value = node.textContent || '';
      if (!preformatted) {
        value = value.replace(/[ \t\r\n\f]+/g, ' ');
        if (!text || /[ \n]$/.test(text)) value = value.replace(/^ /, '');
      }
      text += value;
      return;
    }
    if (!(node instanceof Element)) return;
    const tag = node.tagName.toUpperCase();
    if (/^(SCRIPT|STYLE|TEMPLATE|NOSCRIPT)$/.test(tag)) return;
    if (tag === 'BR') { text += '\n'; return; }
    const isBlock = BLOCK_TAGS.test(tag);
    if (isBlock) flush();
    if (tag === 'LI') {
      const list = node.parentElement;
      text = list?.tagName === 'OL' ? `${Array.from(list.children).indexOf(node) + 1}. ` : '• ';
    }
    if ((tag === 'TD' || tag === 'TH') && node.previousElementSibling) text = `${text.trimEnd()} | `;
    node.childNodes.forEach((child) => walk(child, preformatted || tag === 'PRE'));
    if (!isBlock) return;
    if (HEADING_SIZES[tag]) flush({ size: HEADING_SIZES[tag], bold: true, gapAfter: 2 });
    else flush({ gapAfter: tag === 'LI' || tag === 'TR' ? 0 : 2 });
  };
  body.childNodes.forEach((child) => walk(child, false));
  flush();
  return blocks;
}

export interface TextPageSetup {
  width: number;
  height: number;
  margin: number;
}

interface Line { text: string; size: number; bold: boolean; y: number }

const WIN_ANSI_EXTRAS = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ';
const RTL = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/;
const PT_TO_MM = 0.352778;
const SCALE = 8; // canvas pixels per millimetre (about 200 dpi)

function isWinAnsi(text: string): boolean {
  return Array.from(text).every((char) => {
    const code = char.codePointAt(0)!;
    return (code >= 32 && code <= 126) || (code >= 160 && code <= 255) || WIN_ANSI_EXTRAS.includes(char);
  });
}

function graphemes(text: string): string[] {
  const Segmenter = (Intl as any).Segmenter;
  return Segmenter ? Array.from(new Segmenter().segment(text), (part: any) => part.segment as string) : Array.from(text);
}

function canvasFont(size: number, bold: boolean): string {
  return `${bold ? 'bold ' : ''}${size * PT_TO_MM * SCALE}px Helvetica, Arial, sans-serif`;
}

export async function createTextPdf(blocks: TextBlock[], setup: TextPageSetup) {
  const { jsPDF } = await import('jspdf');
  const { width, height, margin } = setup;
  const orientation = width > height ? 'landscape' : 'portrait';
  const doc = new jsPDF({ unit: 'mm', format: [width, height], orientation, compress: true });
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * SCALE);
  canvas.height = Math.round(height * SCALE);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not render this text.');

  const usableWidth = width - margin * 2;
  const measure = (text: string, size: number, bold: boolean): number => {
    if (isWinAnsi(text)) {
      doc.setFont('helvetica', bold ? 'bold' : 'normal');
      doc.setFontSize(size);
      return doc.getTextWidth(text);
    }
    ctx.font = canvasFont(size, bold);
    return ctx.measureText(text).width / SCALE;
  };

  const wrap = (paragraph: string, size: number, bold: boolean): string[] => {
    const lines: string[] = [];
    let current = '';
    for (const token of paragraph.split(/(\s+)/)) {
      if (measure(current + token, size, bold) <= usableWidth) { current += token; continue; }
      if (current.trim()) lines.push(current.trimEnd());
      current = '';
      for (const char of graphemes(token.trimStart())) {
        if (current && measure(current + char, size, bold) > usableWidth) { lines.push(current); current = ''; }
        current += char;
      }
    }
    lines.push(current.trimEnd());
    return lines;
  };

  const pages: Line[][] = [[]];
  let y = margin;
  const addPage = () => { pages.push([]); y = margin; };

  for (const { text, size = 11, bold = false, gapAfter = 0, newPage = false } of blocks) {
    if (newPage && pages[pages.length - 1].length) addPage();
    const lineHeight = size * PT_TO_MM * 1.5;
    for (const paragraph of text.replace(/\r\n?/g, '\n').replace(/\t/g, '    ').split('\n')) {
      for (const line of wrap(paragraph, size, bold)) {
        if (y + lineHeight > height - margin && pages[pages.length - 1].length) addPage();
        y += lineHeight;
        pages[pages.length - 1].push({ text: line, size, bold, y });
      }
    }
    y += gapAfter;
  }

  pages.forEach((lines, index) => {
    if (index > 0) doc.addPage([width, height], orientation);
    if (lines.every((line) => isWinAnsi(line.text))) {
      doc.setTextColor(15, 23, 42);
      for (const line of lines) {
        doc.setFont('helvetica', line.bold ? 'bold' : 'normal');
        doc.setFontSize(line.size);
        if (line.text) doc.text(line.text, margin, line.y);
      }
      return;
    }
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#0F172A';
    for (const line of lines) {
      // Direction follows the first letter, so one Arabic word does not flip a Hindi line.
      const rtl = RTL.test(line.text.match(/\p{L}/u)?.[0] ?? '');
      ctx.font = canvasFont(line.size, line.bold);
      ctx.direction = rtl ? 'rtl' : 'ltr';
      ctx.textAlign = rtl ? 'right' : 'left';
      ctx.fillText(line.text, (rtl ? width - margin : margin) * SCALE, line.y * SCALE);
    }
    doc.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, width, height);
  });

  return doc;
}
