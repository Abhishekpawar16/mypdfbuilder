import { useEffect, useRef, useState } from 'react';
import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { useSiteTranslation } from './SiteTranslation';

export type TextAnnotation = {
  id: number;
  page: number;
  text: string;
  x: number;
  y: number;
  size: number;
  color: string;
  rotation: number;
};

type Viewport = ReturnType<PDFPageProxy['getViewport']>;

export function PdfTextEditor({ file, page, rotation, annotations, onChange }: {
  file: File;
  page: number;
  rotation: number;
  annotations: TextAnnotation[];
  onChange: (annotations: TextAnnotation[]) => void;
}) {
  const tr = useSiteTranslation();
  const canvas = useRef<HTMLCanvasElement>(null);
  const nextId = useRef(1);
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null);
  const [viewport, setViewport] = useState<Viewport | null>(null);
  const [error, setError] = useState('');
  const [text, setText] = useState('');
  const [size, setSize] = useState(18);
  const [color, setColor] = useState('#4f46e5');
  const [selected, setSelected] = useState<number | null>(null);
  const [placing, setPlacing] = useState<'new' | 'move' | null>(null);
  const [undo, setUndo] = useState<TextAnnotation[][]>([]);
  const [redo, setRedo] = useState<TextAnnotation[][]>([]);

  useEffect(() => {
    let cancelled = false;
    let destroy: (() => void) | undefined;
    setPdf(null);
    setViewport(null);
    setError('');
    async function open() {
      try {
        const lib = await import('pdfjs-dist');
        lib.GlobalWorkerOptions.workerSrc = workerUrl;
        const data = new Uint8Array(await file.arrayBuffer());
        if (cancelled) return;
        const task = lib.getDocument({ data });
        destroy = () => { void task.destroy(); };
        const document = await task.promise;
        if (!cancelled) setPdf(document);
      } catch {
        if (!cancelled) setError('Could not render this PDF preview.');
      }
    }
    void open();
    return () => { cancelled = true; destroy?.(); };
  }, [file]);

  useEffect(() => {
    if (!pdf) return;
    let cancelled = false;
    let cancelRender: (() => void) | undefined;
    setViewport(null);
    async function render() {
      try {
        const pdfPage = await pdf!.getPage(page);
        if (cancelled || !canvas.current) return;
        const angle = (pdfPage.rotate + rotation) % 360;
        const base = pdfPage.getViewport({ scale: 1, rotation: angle });
        const view = pdfPage.getViewport({ scale: Math.min(1.5, 850 / base.width), rotation: angle });
        const buffer = document.createElement('canvas');
        buffer.width = Math.ceil(view.width);
        buffer.height = Math.ceil(view.height);
        const context = buffer.getContext('2d');
        if (!context) throw new Error('Canvas unavailable');
        const task = pdfPage.render({ canvas: buffer, canvasContext: context, viewport: view });
        cancelRender = () => task.cancel();
        await task.promise;
        if (cancelled || !canvas.current) return;
        const target = canvas.current;
        target.width = buffer.width;
        target.height = buffer.height;
        target.getContext('2d')?.drawImage(buffer, 0, 0);
        setError('');
        setViewport(view);
      } catch {
        if (!cancelled) setError('Could not render this PDF preview.');
      }
    }
    void render();
    return () => { cancelled = true; cancelRender?.(); };
  }, [pdf, page, rotation]);

  useEffect(() => {
    setSelected(null);
    setPlacing(null);
    setText('');
  }, [page, file]);

  function commit(next: TextAnnotation[]) {
    setUndo(previous => [...previous, annotations]);
    setRedo([]);
    onChange(next);
  }

  function place(x: number, y: number) {
    if (!viewport || !text.trim()) return;
    if (placing === 'move' && selected !== null) {
      commit(annotations.map(item => item.id === selected ? { ...item, x, y, rotation: viewport.rotation } : item));
      setPlacing(null);
      return;
    }
    const annotation: TextAnnotation = {
      id: nextId.current++, page, text: text.trim(), x, y,
      size: Math.max(8, Math.min(72, size || 18)), color, rotation: viewport.rotation,
    };
    commit([...annotations, annotation]);
    setSelected(annotation.id);
    setPlacing(null);
  }

  function choose(annotation: TextAnnotation) {
    setSelected(annotation.id);
    setText(annotation.text);
    setSize(annotation.size);
    setColor(annotation.color);
    setPlacing(null);
  }

  function updateSelected() {
    if (!text.trim() || selected === null) return;
    commit(annotations.map(item => item.id === selected ? {
      ...item, text: text.trim(), size: Math.max(8, Math.min(72, size || 18)), color,
    } : item));
  }

  return <div className="space-y-3 sm:col-span-2">
    <div>
      <h4 className="font-bold">{tr('Text annotations')}</h4>
      <p className="text-sm text-slate-600 dark:text-slate-400">{tr('Add text to a page, then select a note to edit or remove it.')}</p>
    </div>
    <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_90px_70px]">
      <label className="text-xs font-semibold">{tr('Text')}
        <input value={text} maxLength={300} onChange={e => setText(e.target.value)} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
      </label>
      <label className="text-xs font-semibold">{tr('Font Size')}
        <input type="number" min={8} max={72} value={size} onChange={e => setSize(Number(e.target.value))} className="mt-1 w-full rounded-lg border px-2 py-2 dark:border-slate-700 dark:bg-slate-950" />
      </label>
      <label className="text-xs font-semibold">{tr('Font Color')}
        <input type="color" value={color} onChange={e => setColor(e.target.value)} className="mt-1 block h-9 w-full cursor-pointer" />
      </label>
    </div>
    <div className="flex flex-wrap gap-2 text-sm">
      <button type="button" disabled={!text.trim() || !viewport} onClick={() => { setSelected(null); setPlacing('new'); }} className="rounded-lg border border-indigo-500 px-3 py-2 font-semibold disabled:opacity-40">{tr('Place text on page')}</button>
      <button type="button" disabled={!text.trim() || !viewport} onClick={() => { if (viewport) { const [x, y] = viewport.convertToPdfPoint(viewport.width * .1, viewport.height * .15); place(x, y); } }} className="rounded-lg border px-3 py-2 disabled:opacity-40 dark:border-slate-700">{tr('Add at default position')}</button>
      {selected !== null && <button type="button" disabled={!text.trim()} onClick={updateSelected} className="rounded-lg border px-3 py-2 disabled:opacity-40 dark:border-slate-700">{tr('Update text')}</button>}
      {selected !== null && <button type="button" disabled={!viewport} onClick={() => setPlacing('move')} className="rounded-lg border px-3 py-2 disabled:opacity-40 dark:border-slate-700">{tr('Move text')}</button>}
      <button type="button" disabled={!undo.length} onClick={() => { const previous = undo[undo.length - 1]; setRedo(items => [...items, annotations]); setUndo(items => items.slice(0, -1)); onChange(previous); setSelected(null); setPlacing(null); }} className="rounded-lg border px-3 py-2 disabled:opacity-40 dark:border-slate-700">{tr('Undo')}</button>
      <button type="button" disabled={!redo.length} onClick={() => { const next = redo[redo.length - 1]; setUndo(items => [...items, annotations]); setRedo(items => items.slice(0, -1)); onChange(next); setSelected(null); setPlacing(null); }} className="rounded-lg border px-3 py-2 disabled:opacity-40 dark:border-slate-700">{tr('Redo')}</button>
      {placing && <button type="button" onClick={() => setPlacing(null)} className="rounded-lg border px-3 py-2 dark:border-slate-700">{tr('Cancel')}</button>}
    </div>
    {placing && <p role="status" className="text-sm text-indigo-600 dark:text-indigo-400">{tr('Click the preview to place text.')}</p>}
    {error && <p role="status" className="text-sm text-red-600">{tr(error)}</p>}
    <div className="overflow-auto rounded-xl bg-slate-100 p-3 dark:bg-slate-900">
      <div className={`relative mx-auto w-fit max-w-full bg-white ${placing ? 'cursor-crosshair' : ''}`}>
        <canvas ref={canvas} aria-label={tr('PDF page preview')} className="block h-auto max-w-full" onClick={event => {
          if (!placing || !viewport) return;
          const bounds = event.currentTarget.getBoundingClientRect();
          const [x, y] = viewport.convertToPdfPoint((event.clientX - bounds.left) * viewport.width / bounds.width, (event.clientY - bounds.top) * viewport.height / bounds.height);
          place(x, y);
        }} />
        {viewport && <svg aria-hidden="true" viewBox={`0 0 ${viewport.width} ${viewport.height}`} className="pointer-events-none absolute inset-0 h-full w-full">
          {annotations.filter(item => item.page === page).map(item => {
            const [x, y] = viewport.convertToViewportPoint(item.x, item.y);
            return <text key={item.id} x={x} y={y} transform={`rotate(${viewport.rotation - item.rotation} ${x} ${y})`} fontFamily="Helvetica, Arial, sans-serif" fontSize={item.size * viewport.scale} fill={item.color}>{item.text}</text>;
          })}
        </svg>}
      </div>
    </div>
    {annotations.some(item => item.page === page) && <ul className="space-y-2">
      {annotations.filter(item => item.page === page).map(item => <li key={item.id} className="flex items-center gap-2 rounded-lg border p-2 text-sm dark:border-slate-700">
        <button type="button" onClick={() => choose(item)} aria-pressed={selected === item.id} className="min-w-0 flex-1 truncate text-start font-semibold">{item.text}</button>
        <button type="button" onClick={() => { commit(annotations.filter(entry => entry.id !== item.id)); if (selected === item.id) setSelected(null); }} className="rounded px-2 py-1 text-red-600">{tr('Remove')}</button>
      </li>)}
    </ul>}
  </div>;
}
