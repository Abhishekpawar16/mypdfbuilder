import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Copy, Download, PenLine, Plus, Redo2, Trash2, Undo2 } from 'lucide-react';
import '@fontsource/dancing-script/latin-600.css';
import '@fontsource/great-vibes/latin-400.css';
import '@fontsource/caveat/latin-600.css';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { translate } from '../data/i18n';
import { baseName, downloadPdf, fileSize, looksLikePdf } from '../utils/pdfFile';

const MAX_MB = 25;
const FONTS = [
  { label: 'Flowing', css: "400 FONTpx 'Great Vibes', cursive" },
  { label: 'Casual', css: "600 FONTpx 'Dancing Script', cursive" },
  { label: 'Handwritten', css: "600 FONTpx 'Caveat', cursive" },
];
const COLORS = [{ label: 'Black', value: '#111827' }, { label: 'Blue', value: '#1d4ed8' }, { label: 'Red', value: '#b91c1c' }];

type Signature = { src: string; ratio: number };
/** Position and size are fractions of the page as displayed, so they do not depend on screen size. */
type Placement = Signature & { id: number; page: number; x: number; y: number; w: number; h: number };
type Method = 'draw' | 'type' | 'upload';

async function openPdf(data: ArrayBuffer) {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
  return pdfjs.getDocument({ data: new Uint8Array(data) }).promise;
}
type PdfDocument = Awaited<ReturnType<typeof openPdf>>;

/** Crops a canvas to its visible ink and returns a transparent PNG. */
function trimmed(source: HTMLCanvasElement): Signature | null {
  const { width, height } = source;
  const pixels = source.getContext('2d')!.getImageData(0, 0, width, height).data;
  let left = width, top = height, right = -1, bottom = -1;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    if (pixels[(y * width + x) * 4 + 3] > 8) {
      if (x < left) left = x; if (x > right) right = x;
      if (y < top) top = y; if (y > bottom) bottom = y;
    }
  }
  if (right < 0) return null;
  const out = document.createElement('canvas');
  out.width = right - left + 1;
  out.height = bottom - top + 1;
  out.getContext('2d')!.drawImage(source, left, top, out.width, out.height, 0, 0, out.width, out.height);
  return { src: out.toDataURL('image/png'), ratio: out.width / out.height };
}

async function typedSignature(name: string, font: number, color: string): Promise<Signature | null> {
  const size = 72;
  const css = FONTS[font].css.replace('FONT', String(size * 2));
  await document.fonts.load(css, name);
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d')!;
  context.font = css;
  canvas.width = Math.min(3000, Math.ceil(context.measureText(name).width + size * 4));
  canvas.height = size * 6;
  context.font = css;
  context.fillStyle = color;
  context.textBaseline = 'middle';
  context.fillText(name, size * 2, canvas.height / 2);
  return trimmed(canvas);
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}

type Crop = { left: number; top: number; right: number; bottom: number };

async function imageSignature(src: string, crop: Crop, removeWhite: boolean): Promise<Signature | null> {
  const image = await loadImage(src);
  const sx = image.width * crop.left / 100, sy = image.height * crop.top / 100;
  const sw = image.width - sx - image.width * crop.right / 100, sh = image.height - sy - image.height * crop.bottom / 100;
  if (sw < 2 || sh < 2) return null;
  const scale = Math.min(1, 1200 / Math.max(sw, sh));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(sw * scale));
  canvas.height = Math.max(1, Math.round(sh * scale));
  const context = canvas.getContext('2d')!;
  context.drawImage(image, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
  if (removeWhite) {
    const data = context.getImageData(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < data.data.length; i += 4) {
      const lightest = Math.min(data.data[i], data.data[i + 1], data.data[i + 2]);
      // Fade near-white paper to transparent, keeping soft edges around the ink.
      if (lightest > 180) data.data[i + 3] = Math.min(data.data[i + 3], Math.max(0, (225 - lightest) * (255 / 45)));
    }
    context.putImageData(data, 0, 0);
  }
  return trimmed(canvas);
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), Math.max(min, max));
const button = 'inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold hover:border-indigo-400 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900';
const field = 'w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950';

export default function SignPdf({ language, filePickerInputRef }: { language: string; filePickerInputRef: React.Ref<HTMLInputElement> }) {
  const tr = (phrase: string) => translate(language, phrase);
  const [file, setFile] = useState<File | null>(null);
  const [pdf, setPdf] = useState<PdfDocument | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<{ width: number; height: number } | null>(null);
  const [method, setMethod] = useState<Method>('draw');
  const [color, setColor] = useState(COLORS[0].value);
  const [name, setName] = useState('');
  const [font, setFont] = useState(0);
  const [size, setSize] = useState(30);
  const [upload, setUpload] = useState('');
  const [crop, setCrop] = useState<Crop>({ left: 0, top: 0, right: 0, bottom: 0 });
  const [removeWhite, setRemoveWhite] = useState(true);
  const [signature, setSignature] = useState<Signature | null>(null);
  const [drawn, setDrawn] = useState(false);
  const [history, setHistory] = useState<{ past: Placement[][]; now: Placement[]; future: Placement[][] }>({ past: [], now: [], future: [] });
  const [draft, setDraft] = useState<Placement | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const pageCanvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const pad = useRef<HTMLCanvasElement>(null);
  const stroke = useRef<{ x: number; y: number } | null>(null);
  const drag = useRef<{ kind: 'move' | 'resize'; startX: number; startY: number; original: Placement } | null>(null);
  const nextId = useRef(1);
  const placements = history.now;
  const error = (msg: string) => setStatus({ type: 'error', msg });

  const commit = (next: Placement[]) => {
    setStatus(null);
    setHistory((h) => ({ past: [...h.past.slice(-49), h.now], now: next, future: [] }));
  };
  const undo = () => setHistory((h) => h.past.length ? { past: h.past.slice(0, -1), now: h.past[h.past.length - 1], future: [h.now, ...h.future] } : h);
  const redo = () => setHistory((h) => h.future.length ? { past: [...h.past, h.now], now: h.future[0], future: h.future.slice(1) } : h);

  const reset = () => {
    void pdf?.loadingTask.destroy();
    setFile(null); setPdf(null); setPage(1); setPageSize(null); setStatus(null); setSelected(null);
    setHistory({ past: [], now: [], future: [] });
  };

  const choosePdf = async (chosen?: File) => {
    if (!chosen) return;
    reset();
    if (chosen.size > MAX_MB * 1024 * 1024) return error(`File exceeds the ${MAX_MB} MB limit.`);
    if (!await looksLikePdf(chosen)) return error('This is not a PDF file.');
    try {
      const data = await chosen.arrayBuffer();
      const { PDFDocument } = await import('pdf-lib');
      await PDFDocument.load(data.slice(0), { updateMetadata: false });
      setPdf(await openPdf(data));
      setFile(chosen);
    } catch (cause) {
      error(/encrypt|password/i.test(String((cause as Error)?.message || cause)) ? 'This PDF is password protected. Unlock it first, then sign the unlocked copy.' : 'This file could not be read as a PDF. It may be damaged.');
    }
  };

  // Draw the current page. A newer request cancels the older one.
  useEffect(() => {
    if (!pdf) return;
    let cancelled = false;
    let task: { cancel: () => void } | null = null;
    void (async () => {
      const current = await pdf.getPage(page);
      const base = current.getViewport({ scale: 1 });
      const viewport = current.getViewport({ scale: Math.min(2.5, 1400 / Math.max(base.width, base.height)) });
      const canvas = pageCanvas.current;
      if (cancelled || !canvas) return;
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      setPageSize({ width: base.width, height: base.height });
      const render = current.render({ canvas, viewport });
      task = render;
      await render.promise;
    })().catch((cause) => { if (!cancelled && cause?.name !== 'RenderingCancelledException') error('This page could not be previewed.'); });
    return () => { cancelled = true; task?.cancel(); };
  }, [pdf, page]);

  // Keep the chosen typed or uploaded signature up to date.
  useEffect(() => {
    if (method === 'draw') return;
    let cancelled = false;
    const make = method === 'type'
      ? (name.trim() ? typedSignature(name.trim(), font, color) : Promise.resolve(null))
      : (upload ? imageSignature(upload, crop, removeWhite) : Promise.resolve(null));
    make.then((result) => { if (!cancelled) setSignature(result); }).catch(() => { if (!cancelled) error('That image could not be read.'); });
    return () => { cancelled = true; };
  }, [method, name, font, color, upload, crop, removeWhite]);

  const switchMethod = (next: Method) => { setMethod(next); setSignature(null); setDrawn(false); setStatus(null); };

  const padPoint = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    return { x: (event.clientX - box.left) * event.currentTarget.width / box.width, y: (event.clientY - box.top) * event.currentTarget.height / box.height };
  };
  const startStroke = (event: React.PointerEvent<HTMLCanvasElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    stroke.current = padPoint(event);
    extendStroke(event);
  };
  const extendStroke = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!stroke.current) return;
    const context = event.currentTarget.getContext('2d')!;
    const next = padPoint(event);
    context.strokeStyle = color;
    context.lineWidth = event.pointerType === 'pen' ? 2 + event.pressure * 5 : 4;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.beginPath();
    context.moveTo(stroke.current.x, stroke.current.y);
    context.lineTo(next.x + 0.01, next.y);
    context.stroke();
    stroke.current = next;
    setDrawn(true);
  };
  const endStroke = () => {
    if (!stroke.current) return;
    stroke.current = null;
    if (pad.current) setSignature(trimmed(pad.current));
  };
  const clearPad = () => {
    pad.current?.getContext('2d')!.clearRect(0, 0, pad.current.width, pad.current.height);
    setDrawn(false);
    setSignature(null);
  };

  const chooseImage = async (chosen?: File) => {
    if (!chosen) return;
    const bytes = new Uint8Array(await chosen.slice(0, 8).arrayBuffer());
    const png = bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
    const jpg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    if (!png && !jpg) return error('Choose a PNG or JPG image.');
    if (chosen.size > 5 * 1024 * 1024) return error('The signature image must be 5 MB or smaller.');
    const reader = new FileReader();
    reader.onload = () => { setStatus(null); setCrop({ left: 0, top: 0, right: 0, bottom: 0 }); setUpload(String(reader.result)); };
    reader.onerror = () => error('That image could not be read.');
    reader.readAsDataURL(chosen);
  };

  const placement = (target: number, source: Signature, size_: { width: number; height: number }): Placement => {
    let w = method === 'type' ? size / 100 : 0.3;
    let h = w * size_.width / source.ratio / size_.height;
    const tallest = method === 'type' ? 0.3 : 0.15;
    if (h > tallest) { h = tallest; w = h * size_.height * source.ratio / size_.width; }
    const offset = (placements.filter((item) => item.page === target).length % 5) * 0.03;
    return { ...source, id: nextId.current++, page: target, x: clamp(0.6 - offset, 0, 1 - w), y: clamp(0.78 - offset, 0, 1 - h), w, h };
  };
  const add = () => {
    if (!signature || !pageSize) return;
    const item = placement(page, signature, pageSize);
    commit([...placements, item]);
    setSelected(item.id);
  };
  const remove = (id: number) => { commit(placements.filter((item) => item.id !== id)); setSelected(null); };
  const copyToAll = () => {
    const item = placements.find((entry) => entry.id === selected);
    if (!item || !pdf) return;
    const copies: Placement[] = [];
    for (let target = 1; target <= pdf.numPages; target++) {
      if (target !== item.page) copies.push({ ...item, id: nextId.current++, page: target });
    }
    commit([...placements, ...copies]);
  };

  const resized = (item: Placement, w: number): Placement => {
    const perWidth = item.h / item.w;
    const next = clamp(w, 0.04, Math.min(1 - item.x, (1 - item.y) / perWidth));
    return { ...item, w: next, h: next * perWidth };
  };
  const startDrag = (kind: 'move' | 'resize', item: Placement) => (event: React.PointerEvent<HTMLElement>) => {
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    setSelected(item.id);
    drag.current = { kind, startX: event.clientX, startY: event.clientY, original: item };
  };
  const moveDrag = (event: React.PointerEvent) => {
    if (!drag.current || !stage.current) return;
    const { kind, startX, startY, original } = drag.current;
    const box = stage.current.getBoundingClientRect();
    const dx = (event.clientX - startX) / box.width, dy = (event.clientY - startY) / box.height;
    setDraft(kind === 'move'
      ? { ...original, x: clamp(original.x + dx, 0, 1 - original.w), y: clamp(original.y + dy, 0, 1 - original.h) }
      : resized(original, original.w + dx));
  };
  const endDrag = () => {
    if (drag.current && draft) commit(placements.map((item) => item.id === draft.id ? draft : item));
    drag.current = null;
    setDraft(null);
  };
  const keyMove = (item: Placement) => (event: React.KeyboardEvent) => {
    const step = event.shiftKey ? 0.05 : 0.01;
    const moves: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    let next: Placement | null = null;
    if (moves[event.key]) next = { ...item, x: clamp(item.x + moves[event.key][0], 0, 1 - item.w), y: clamp(item.y + moves[event.key][1], 0, 1 - item.h) };
    else if (event.key === '+' || event.key === '=') next = resized(item, item.w + step);
    else if (event.key === '-') next = resized(item, item.w - step);
    else if (event.key === 'Delete' || event.key === 'Backspace') { event.preventDefault(); return remove(item.id); }
    if (next) { event.preventDefault(); commit(placements.map((entry) => entry.id === item.id ? next! : entry)); }
  };

  const save = async () => {
    if (!file || !pdf) return;
    if (!placements.length) return error('Add a signature to a page before downloading.');
    setBusy(true);
    setStatus(null);
    try {
      const { PDFDocument, degrees } = await import('pdf-lib');
      const output = await PDFDocument.load(await file.arrayBuffer(), { updateMetadata: false });
      const images = new Map<string, Awaited<ReturnType<typeof output.embedPng>>>();
      for (const item of placements) {
        const view = (await pdf.getPage(item.page)).getViewport({ scale: 1 });
        // convertToPdfPoint accounts for page rotation and crop box offsets.
        const [x, y] = view.convertToPdfPoint(item.x * view.width, (item.y + item.h) * view.height);
        let image = images.get(item.src);
        if (!image) { image = await output.embedPng(item.src); images.set(item.src, image); }
        output.getPage(item.page - 1).drawImage(image, { x, y, width: item.w * view.width, height: item.h * view.height, rotate: degrees(view.rotation) });
      }
      downloadPdf(await output.save(), `${baseName(file.name)}-signed.pdf`);
      setStatus({ type: 'success', msg: 'Your signed PDF was downloaded. Open it and check every signature.' });
    } catch {
      error('The signed PDF could not be created. Your original file was not changed.');
    } finally {
      setBusy(false);
    }
  };

  const shown = placements.map((item) => draft?.id === item.id ? draft : item).filter((item) => item.page === page);
  const signedPages = [...new Set(placements.map((item) => item.page))].sort((a, b) => a - b);

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2.5"><PenLine className="h-5 w-5 text-indigo-600" /><h3 className="text-lg font-bold">{tr('Sign your document')}</h3></div>
      <input type="file" ref={filePickerInputRef} accept=".pdf,application/pdf" className="hidden" aria-label={tr('Choose a PDF to sign')}
        onChange={(e) => { const chosen = e.currentTarget.files?.[0]; e.currentTarget.value = ''; void choosePdf(chosen); }} />
      {file && pdf ? (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 text-sm dark:border-slate-700 dark:bg-slate-900">
          <span className="min-w-0 break-all"><strong>{file.name}</strong> ({fileSize(file.size)}, {pdf.numPages} {tr('pages')})</span>
          <button type="button" onClick={reset} className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950"><Trash2 className="h-4 w-4" />{tr('Remove')}</button>
        </div>
      ) : <p className="text-sm text-slate-500">{tr('Choose a file above to get started.')}</p>}

      {file && pdf && (
        <>
          <fieldset className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
            <legend className="px-1 text-sm font-bold">{tr('1. Create your signature')}</legend>
            <div className="flex flex-wrap gap-2" role="group" aria-label={tr('Signature method')}>
              {([['draw', 'Draw'], ['type', 'Type'], ['upload', 'Upload image']] as const).map(([id, label]) => (
                <button key={id} type="button" aria-pressed={method === id} onClick={() => switchMethod(id)} className={`${button} ${method === id ? '!border-indigo-600 !bg-indigo-600 text-white' : ''}`}>{tr(label)}</button>
              ))}
              {method !== 'upload' && (
                <label className="ml-auto flex items-center gap-2 text-xs font-semibold">{tr('Ink color')}
                  <select value={color} onChange={(e) => setColor(e.target.value)} className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 dark:border-slate-700 dark:bg-slate-900">{COLORS.map((c) => <option key={c.value} value={c.value}>{tr(c.label)}</option>)}</select>
                </label>
              )}
            </div>

            {method === 'draw' && (
              <div className="mt-3">
                <canvas ref={pad} width={900} height={300} aria-label={tr('Draw your signature here')} onPointerDown={startStroke} onPointerMove={extendStroke} onPointerUp={endStroke} onPointerCancel={endStroke}
                  className="block aspect-[3/1] w-full cursor-crosshair touch-none rounded-lg border-2 border-dashed border-slate-300 bg-white" />
                <div className="mt-2 flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
                  <span>{tr('Draw with a mouse, finger or stylus.')}</span>
                  <button type="button" onClick={clearPad} disabled={!drawn} className={button}>{tr('Clear')}</button>
                </div>
              </div>
            )}

            {method === 'type' && (
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <label className="text-xs font-semibold sm:col-span-2">{tr('Your name')}<input type="text" value={name} maxLength={60} autoComplete="name" onChange={(e) => setName(e.target.value)} className={`${field} mt-1`} /></label>
                <label className="text-xs font-semibold">{tr('Style')}<select value={font} onChange={(e) => setFont(Number(e.target.value))} className={`${field} mt-1`}>{FONTS.map((f, i) => <option key={f.label} value={i}>{tr(f.label)}</option>)}</select></label>
                <label className="text-xs font-semibold">{tr('Size on page')}<input type="range" min={15} max={60} value={size} onChange={(e) => setSize(Number(e.target.value))} className="mt-3 w-full" /></label>
              </div>
            )}

            {method === 'upload' && (
              <div className="mt-3 space-y-3">
                <label className="block text-xs font-semibold">{tr('PNG or JPG signature image')}<input type="file" accept=".png,.jpg,.jpeg,image/png,image/jpeg" onChange={(e) => { const chosen = e.currentTarget.files?.[0]; e.currentTarget.value = ''; void chooseImage(chosen); }} className="mt-1 block w-full text-sm" /></label>
                {upload && (
                  <>
                    <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={removeWhite} onChange={(e) => setRemoveWhite(e.target.checked)} />{tr('Remove white background')}</label>
                    <div className="grid grid-cols-2 gap-3">
                      {(['left', 'right', 'top', 'bottom'] as const).map((side) => (
                        <label key={side} className="text-xs font-semibold capitalize">{tr(`Crop ${side}`)}<input type="range" min={0} max={45} value={crop[side]} onChange={(e) => setCrop((c) => ({ ...c, [side]: Number(e.target.value) }))} className="mt-1 w-full" /></label>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}

            <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-slate-200 pt-3 dark:border-slate-700">
              <div className="flex h-16 min-w-[10rem] flex-1 items-center justify-center rounded-lg border border-slate-200 bg-white p-2">
                {signature ? <img src={signature.src} alt={tr('Signature preview')} className="max-h-full max-w-full object-contain" style={method === 'type' ? { width: `${size * 1.6}%` } : undefined} /> : <span className="text-xs text-slate-500">{tr('Signature preview')}</span>}
              </div>
              <button type="button" onClick={add} disabled={!signature || !pageSize} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50"><Plus className="h-4 w-4" />{tr('Add to this page')}</button>
            </div>
          </fieldset>

          <fieldset className="min-w-0 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
            <legend className="px-1 text-sm font-bold">{tr('2. Place it on the page')}</legend>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <button type="button" className={button} onClick={() => { setPage((p) => p - 1); setSelected(null); }} disabled={page <= 1} aria-label={tr('Previous page')}><ChevronLeft className="h-4 w-4" /></button>
              <label className="flex items-center gap-2 text-sm font-semibold">{tr('Page')}
                <select value={page} onChange={(e) => { setPage(Number(e.target.value)); setSelected(null); }} className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 dark:border-slate-700 dark:bg-slate-900">{Array.from({ length: pdf.numPages }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}</select>
              </label>
              <span className="text-sm">/ {pdf.numPages}</span>
              <button type="button" className={button} onClick={() => { setPage((p) => p + 1); setSelected(null); }} disabled={page >= pdf.numPages} aria-label={tr('Next page')}><ChevronRight className="h-4 w-4" /></button>
              <span className="ml-auto flex gap-2">
                <button type="button" className={button} onClick={undo} disabled={!history.past.length}><Undo2 className="h-4 w-4" />{tr('Undo')}</button>
                <button type="button" className={button} onClick={redo} disabled={!history.future.length}><Redo2 className="h-4 w-4" />{tr('Redo')}</button>
              </span>
            </div>
            <div ref={stage} data-testid="sign-stage" className="relative mx-auto max-w-full overflow-hidden border border-slate-300 bg-white shadow-sm" style={{ width: pageSize ? `${Math.min(640, 760 * pageSize.width / pageSize.height)}px` : '100%' }} onPointerDown={() => setSelected(null)}>
              <canvas ref={pageCanvas} aria-label={`${tr('Page')} ${page}`} role="img" className="block h-auto w-full" />
              {shown.map((item) => (
                <div key={item.id} tabIndex={0} role="button" aria-label={tr('Signature. Arrow keys move, plus and minus resize, Delete removes.')} data-testid="placed-signature"
                  onPointerDown={startDrag('move', item)} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag} onKeyDown={keyMove(item)} onFocus={() => setSelected(item.id)}
                  className={`absolute cursor-move touch-none outline-dashed outline-1 ${selected === item.id ? 'outline-indigo-600' : 'outline-indigo-300'}`}
                  style={{ left: `${item.x * 100}%`, top: `${item.y * 100}%`, width: `${item.w * 100}%`, height: `${item.h * 100}%` }}>
                  <img src={item.src} alt="" draggable={false} className="pointer-events-none h-full w-full" />
                  <span data-testid="resize-handle" onPointerDown={startDrag('resize', item)} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag} aria-hidden="true"
                    className="absolute -bottom-3 -right-3 h-6 w-6 cursor-nwse-resize touch-none rounded-full border-2 border-white bg-indigo-600 shadow" />
                </div>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className={button} onClick={() => selected !== null && remove(selected)} disabled={!shown.some((item) => item.id === selected)}><Trash2 className="h-4 w-4" />{tr('Delete selected')}</button>
              <button type="button" className={button} onClick={copyToAll} disabled={pdf.numPages < 2 || !shown.some((item) => item.id === selected)}><Copy className="h-4 w-4" />{tr('Copy to all pages')}</button>
            </div>
            <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">{signedPages.length ? `${tr('Signed pages')}: ${signedPages.join(', ')}` : tr('Drag a signature to move it. Drag the round handle to resize it.')}</p>
          </fieldset>

          <p className="text-sm text-slate-600 dark:text-slate-400">{tr('This places a picture of your signature on the page. It is not a certificate-based digital signature and does not verify identity.')}</p>
          <button type="button" onClick={save} disabled={busy || !placements.length} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50">
            <Download className="h-4 w-4" />{busy ? tr('Working...') : tr('Download Signed PDF')}
          </button>
        </>
      )}
      {status && <p role={status.type === 'error' ? 'alert' : 'status'} className={`rounded-xl border px-4 py-3 text-sm font-medium ${status.type === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200' : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-200'}`}>{tr(status.msg)}</p>}
    </div>
  );
}
