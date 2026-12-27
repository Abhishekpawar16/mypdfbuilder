import { useEffect, useMemo, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { ALL_TOOLS, findTool } from '../data/catalog';

const SUGGESTED = ['merge-pdf', 'compress-pdf', 'jpg-to-pdf', 'compress-video', 'extract-audio'].map(findTool);

/** Header search across both products. Results are ordinary links to the existing tool routes. */
export function SiteSearch({ tr }: { tr: (phrase: string) => string }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') { setOpen(false); trigger.current?.focus(); } };
    window.addEventListener('pointerdown', onPointer);
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('pointerdown', onPointer); window.removeEventListener('keydown', onKey); };
  }, [open]);
  const results = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return SUGGESTED;
    return ALL_TOOLS.filter((tool) => words.every((word) => `${tool.name} ${tr(tool.name)} ${tool.description}`.toLowerCase().includes(word))).slice(0, 8);
  }, [query, tr]);
  return <div ref={root} className="sm:relative">
    <button ref={trigger} type="button" aria-label={tr('Search all tools')} aria-expanded={open} onClick={() => setOpen((value) => !value)} className="inline-flex h-10 min-w-10 items-center justify-center rounded-[10px] text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">
      <Search className="h-[18px] w-[18px]" aria-hidden="true" />
    </button>
    {open && <div className="absolute inset-x-3 top-full z-50 mt-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-lift sm:inset-x-auto sm:end-0 sm:w-[24rem] dark:border-slate-700 dark:bg-slate-900">
      <input autoFocus type="search" value={query} onChange={(event) => setQuery(event.target.value)} aria-label={tr('Search all tools')} placeholder={tr('Try “merge” or “mp4”')} className="mpb-input px-3 py-2.5" />
      <ul className="mt-2 max-h-[55vh] overflow-y-auto">
        {results.map((tool) => <li key={tool.slug}><a href={tool.href} className="flex min-h-11 items-center gap-3 rounded-[10px] px-2 py-2 text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-800">
          <tool.icon className={`h-[18px] w-[18px] shrink-0 ${tool.product === 'pdf' ? 'text-indigo-600 dark:text-indigo-400' : 'text-media-600 dark:text-media-400'}`} aria-hidden="true" />
          <span className="flex-1">{tr(tool.name)}</span><span className="text-xs font-medium text-slate-500">{tool.product === 'pdf' ? 'PDF' : tr('Audio & Video')}</span>
        </a></li>)}
      </ul>
      {!results.length && <p className="px-2 py-3 text-sm text-slate-600 dark:text-slate-400">{tr('No tool matches that. Try a file type such as PDF or WAV.')}</p>}
    </div>}
  </div>;
}
