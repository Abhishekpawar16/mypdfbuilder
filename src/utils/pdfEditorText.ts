import { degrees, rgb, type PDFDocument, type PDFFont, type PDFImage } from 'pdf-lib';
import type { TextAnnotation } from '../components/PdfTextEditor';

// Reused so a repeated watermark is embedded once per document, not once per page.
const textImages = new WeakMap<PDFDocument, Map<string, PDFImage>>();

export async function drawEditorText(doc: PDFDocument, font: PDFFont, annotation: TextAnnotation, opacity = 1) {
  const { text, x, y, size, color, rotation, page } = annotation;
  const target = doc.getPage(page - 1);
  try {
    font.encodeText(text);
  } catch {
    // Browser fonts cover scripts outside the PDF standard font's encoding.
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not render this text.');
    const cssFont = `${size}px Helvetica, Arial, sans-serif`;
    context.font = cssFont;
    const metrics = context.measureText(text);
    const ascent = Math.ceil(Math.max(size, metrics.actualBoundingBoxAscent || 0));
    const descent = Math.ceil(Math.max(size * .25, metrics.actualBoundingBoxDescent || 0));
    const padding = 3;
    const width = Math.ceil(Math.max(metrics.width, metrics.actualBoundingBoxRight || 0)) + padding * 2;
    const height = ascent + descent + padding * 2;
    const scale = Math.min(3, 8192 / width, 8192 / height);
    canvas.width = Math.ceil(width * scale);
    canvas.height = Math.ceil(height * scale);
    context.scale(scale, scale);
    context.font = cssFont;
    context.fillStyle = color;
    context.textBaseline = 'alphabetic';
    context.fillText(text, padding, padding + ascent);
    const cache = textImages.get(doc) ?? new Map<string, PDFImage>();
    textImages.set(doc, cache);
    const key = JSON.stringify([text, size, color]);
    let image = cache.get(key);
    if (!image) {
      const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error('Could not render this text.')), 'image/png'));
      image = await doc.embedPng(await blob.arrayBuffer());
      cache.set(key, image);
    }
    const radians = rotation * Math.PI / 180;
    const dx = -padding, dy = -descent - padding;
    target.drawImage(image, {
      x: x + dx * Math.cos(radians) - dy * Math.sin(radians),
      y: y + dx * Math.sin(radians) + dy * Math.cos(radians),
      width, height, rotate: degrees(rotation), opacity,
    });
    return;
  }
  const hex = color.slice(1);
  target.drawText(text, {
    x, y, size, font, rotate: degrees(rotation), opacity,
    color: rgb(parseInt(hex.slice(0, 2), 16) / 255, parseInt(hex.slice(2, 4), 16) / 255, parseInt(hex.slice(4, 6), 16) / 255),
  });
}
