import { useEffect, useRef, useState } from 'react';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

export type CropRect = { left: number; top: number; right: number; bottom: number };
export const FULL_CROP: CropRect = { left: 0, top: 0, right: 1, bottom: 1 };
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

export function CropPreview({ file, page, crop, onChange, showCrop = true, watermark }: { file: File; page: number; crop: CropRect; onChange: (rect: CropRect) => void; showCrop?: boolean; watermark?: { text: string; color: string; opacity: number; angle: number; size: number; image: File | null; font: string; position: string } }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; rect: CropRect; handle: string } | null>(null);
  const [error, setError] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [scale, setScale] = useState(1);
  const image = watermark?.image;
  useEffect(() => {
    if (!image) { setImageUrl(''); return; }
    const url = URL.createObjectURL(image); setImageUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);
  useEffect(() => {
    let cancelled = false;
    let dispose: (() => void) | undefined;
    async function render() {
      try {
        setError('');
        const pdfjs = await import('pdfjs-dist');
        pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
        const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
        dispose = () => { void task.destroy(); };
        const doc = await task.promise;
        if (cancelled) return;
        const pdfPage = await doc.getPage(page);
        const base = pdfPage.getViewport({ scale: 1, rotation: 0 });
        const zoom = Math.min(1.5, 700 / base.width);
        const viewport = pdfPage.getViewport({ scale: zoom, rotation: 0 });
        const target = canvas.current;
        if (!target || cancelled) return;
        const ctx = target.getContext('2d');
        if (!ctx) return;
        const buffer = document.createElement('canvas');
        buffer.width = viewport.width; buffer.height = viewport.height;
        await pdfPage.render({ canvas: buffer, canvasContext: buffer.getContext('2d')!, viewport }).promise;
        if (cancelled) return;
        target.width = buffer.width; target.height = buffer.height;
        setScale(zoom);
        ctx.drawImage(buffer, 0, 0);
      } catch { if (!cancelled) setError('Could not render this page preview.'); }
    }
    void render();
    return () => { cancelled = true; dispose?.(); };
  }, [file, page]);
  return <div>
    {error && <p role="status" className="text-sm text-red-600">{error}</p>}
    <div ref={surface} className="relative mx-auto w-fit max-w-full touch-none overflow-hidden rounded border border-slate-300 bg-white"
      onPointerMove={(e) => {
        if (!drag.current || !surface.current) return;
        const box = surface.current.getBoundingClientRect();
        const d = drag.current, dx = (e.clientX - d.x) / box.width, dy = (e.clientY - d.y) / box.height;
        const r = { ...d.rect };
        if (d.handle === 'move') {
          const x = clamp(dx, -r.left, 1 - r.right), y = clamp(dy, -r.top, 1 - r.bottom);
          r.left += x; r.right += x; r.top += y; r.bottom += y;
        } else {
          if (d.handle.includes('l')) r.left = clamp(r.left + dx, 0, r.right - .05);
          if (d.handle.includes('r')) r.right = clamp(r.right + dx, r.left + .05, 1);
          if (d.handle.includes('t')) r.top = clamp(r.top + dy, 0, r.bottom - .05);
          if (d.handle.includes('b')) r.bottom = clamp(r.bottom + dy, r.top + .05, 1);
        }
        onChange(r);
      }} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
      <canvas ref={canvas} className="block h-auto max-w-full" aria-label={`PDF page ${page} crop preview`}/>
      {watermark && <div className="pointer-events-none absolute origin-bottom-left whitespace-nowrap" style={{ left: '20%', top: watermark.position === 'top' ? '15%' : watermark.position === 'bottom' ? '85%' : '55%', color: watermark.color, opacity: watermark.opacity/100, transform: `rotate(${-watermark.angle}deg)`, fontSize: watermark.size * scale, fontFamily: watermark.font, fontWeight: 700 }}>
        {watermark.text}{imageUrl && <img src={imageUrl} alt="" style={{ width: canvas.current ? canvas.current.clientWidth * .4 : 100 }}/>}
      </div>}
      {showCrop && <div className="absolute cursor-move border-2 border-indigo-500 bg-indigo-500/10" style={{ left: `${crop.left * 100}%`, top: `${crop.top * 100}%`, width: `${(crop.right-crop.left)*100}%`, height: `${(crop.bottom-crop.top)*100}%` }}
        onPointerDown={(e) => {
          const handle = (e.target as HTMLElement).dataset.handle || 'move';
          drag.current = { x: e.clientX, y: e.clientY, rect: crop, handle };
          surface.current?.setPointerCapture(e.pointerId);
        }}>
        {['tl','tr','bl','br'].map((h) => <span key={h} data-handle={h} className="absolute h-4 w-4 rounded-sm border border-white bg-indigo-600" style={{ [h.includes('t') ? 'top' : 'bottom']: 0, [h.includes('l') ? 'left' : 'right']: 0, cursor: h === 'tl' || h === 'br' ? 'nwse-resize' : 'nesw-resize' }}/>) }
      </div>}
    </div>
  </div>;
}
