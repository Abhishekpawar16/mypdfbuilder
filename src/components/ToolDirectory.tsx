import { T } from './SiteTranslation';
import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Crop, FileText, Search, Stamp, X } from 'lucide-react';
import type { ComponentType } from 'react';
import type { ActivePlatformTool } from './PdfToolsSuite';
import TOOL_CONTENT from '../data/toolContent.json';

type Category = 'All Tools' | 'Organize PDF' | 'Optimize PDF' | 'Convert PDF' | 'Edit PDF';
type Tab = { id: ActivePlatformTool; label: string; icon: ComponentType<{ className?: string }> };
const categories: Category[] = ['All Tools', 'Organize PDF', 'Optimize PDF', 'Convert PDF', 'Edit PDF'];
const categoryIds: Record<Category, string> = {
  'All Tools': 'all', 'Organize PDF': 'organize', 'Optimize PDF': 'optimize', 'Convert PDF': 'convert', 'Edit PDF': 'edit',
};
const aliases: Partial<Record<ActivePlatformTool, string>> = {
  'merge-pdf': 'combine join concatenate multiple files', 'split-pdf': 'extract separate remove pages range',
  'compress-pdf': 'reduce size shrink optimize', 'jpg-to-pdf': 'image png photo webp pictures',
  'pdf-to-jpg': 'image picture photo export', 'pdf-to-text': 'extract words text',
  'edit-pdf': 'annotate add text rotate pages', 'pdf-to-pdfa': 'archive metadata',
};
const palettes = [
  'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300',
  'bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300',
  'bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300',
  'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
];
const editorTools = [
  { slug: 'crop-pdf', label: 'Crop PDF', icon: Crop, intro: 'Adjust the visible page boundary with a preview and crop controls.' },
  { slug: 'watermark-pdf', label: 'Watermark PDF', icon: Stamp, intro: 'Add a text or image watermark with position, color and opacity options.' },
];
const mobilePopular = ['merge-pdf', 'split-pdf', 'compress-pdf', 'pdf-to-word'];
function categoryFor(id: ActivePlatformTool): Category {
  if (id === 'merge-pdf' || id === 'split-pdf') return 'Organize PDF';
  if (id === 'compress-pdf') return 'Optimize PDF';
  if (id === 'edit-pdf') return 'Edit PDF';
  return 'Convert PDF';
}
function initialCategory(): Category {
  const id = new URLSearchParams(window.location.search).get('category');
  return categories.find((category) => categoryIds[category] === id) || 'All Tools';
}
function HeroArtwork() {
  return <svg viewBox="0 0 340 240" className="mx-auto w-full max-w-[330px]" aria-hidden="true">
    <defs><linearGradient id="paper" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#ffffff"/><stop offset="1" stopColor="#e0e7ff"/></linearGradient></defs>
    <circle cx="171" cy="120" r="103" fill="#818cf8" opacity=".18"/>
    <g transform="rotate(-13 140 122)"><rect x="69" y="41" width="133" height="163" rx="15" fill="#a5b4fc"/><path d="M88 78h81M88 93h65M88 108h73" stroke="#6366f1" strokeWidth="6" strokeLinecap="round"/></g>
    <g transform="rotate(9 191 118)"><path d="M139 30h68l36 36v121a14 14 0 0 1-14 14h-90a14 14 0 0 1-14-14V44a14 14 0 0 1 14-14" fill="url(#paper)"/><path d="M207 30v36h36" fill="#c7d2fe"/><rect x="143" y="83" width="77" height="30" rx="8" fill="#4f46e5"/><text x="181.5" y="103" textAnchor="middle" fill="white" fontSize="15" fontWeight="bold">PDF</text><path d="M145 132h73M145 146h58M145 160h67" stroke="#a5b4fc" strokeWidth="5" strokeLinecap="round"/></g>
    <circle cx="260" cy="163" r="22" fill="#818cf8"/><path d="m250 163 7 7 13-15" fill="none" stroke="white" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M56 47v18m-9-9h18M274 63v14m-7-7h14" stroke="#c7d2fe" strokeWidth="3" strokeLinecap="round"/>
  </svg>;
}
export function ToolDirectory({ tabs, directory = false, tr }: { tabs: Tab[]; directory?: boolean; tr: (s: string) => string }) {
  const [query, setQuery] = useState(() => new URLSearchParams(window.location.search).get('q') || '');
  const [category, setCategory] = useState<Category>(initialCategory);
  const [mobile, setMobile] = useState(() => window.matchMedia('(max-width: 767px)').matches);
  useEffect(() => {
    const media = window.matchMedia('(max-width: 767px)');
    const update = () => setMobile(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  const filtered = useMemo(() => {
    const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
    return tabs.filter(({ id, label }) => {
      const haystack = `${label} ${tr(label)} ${TOOL_CONTENT[id].intro} ${tr(TOOL_CONTENT[id].intro)} ${aliases[id] || ''}`.toLowerCase();
      return (category === 'All Tools' || categoryFor(id) === category) && words.every((word) => haystack.includes(word));
    }).sort((a, b) => mobile ? (mobilePopular.includes(a.id) ? mobilePopular.indexOf(a.id) : 99) - (mobilePopular.includes(b.id) ? mobilePopular.indexOf(b.id) : 99) : 0);
  }, [tabs, query, category, mobile, tr]);
  const filteredEditors = editorTools.filter((item) => (category === 'All Tools' || category === 'Edit PDF') && query.toLowerCase().trim().split(/\s+/).filter(Boolean).every((word) => `${item.label} ${item.intro}`.toLowerCase().includes(word)));
  const search = <div className="relative max-w-2xl"><Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-indigo-500"/>
    <input type="search" aria-label={tr("Search PDF tools")} placeholder={tr("What would you like to do today?")} value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') document.getElementById('tools')?.scrollIntoView({ behavior: 'smooth' }); }} className="w-full rounded-2xl border border-slate-300 bg-white py-3.5 pl-12 pr-12 text-base text-slate-900 shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-300 dark:border-slate-700 dark:bg-slate-900 dark:text-white"/>
    {query && <button type="button" aria-label={tr("Clear search")} onClick={() => setQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-slate-500"><X className="h-4 w-4"/></button>}
  </div>;
  return <>
    {!directory && <section className="mpb-hero">
      <div className="mpb-hero-inner mx-auto grid max-w-7xl items-center gap-6 px-5 py-10 md:grid-cols-[1.6fr_1fr] md:px-8 lg:py-14">
        <div>
          <p className="mpb-hero-kicker mb-3 text-xs font-bold uppercase tracking-[.2em] text-indigo-200"><T text={"MyPDFBuilder · PDF workspace"} /></p>
          <h1 className="mpb-hero-title max-w-2xl text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl">MyPDFBuilder – <T text={"Everything You Need to Work with PDFs"} /></h1>
          <p className="mpb-hero-description mt-3 max-w-xl text-base leading-relaxed text-indigo-100 sm:text-lg"><T text={"Convert, organize and edit documents with straightforward tools in one workspace."} /></p>
          <div className="mt-5">{search}</div>
          <div className="mpb-hero-shortcuts mt-5 flex flex-wrap items-center gap-2 text-sm text-indigo-100"><span><T text={"Popular"} /></span>{['Merge PDF','Compress PDF','JPG to PDF'].map((label) => <button key={label} type="button" onClick={() => { setQuery(label); setCategory('All Tools'); document.getElementById('tools')?.scrollIntoView({ behavior: 'smooth' }); }} className="rounded-full border border-indigo-300/50 px-3 py-1.5 hover:bg-white/15">{tr(label)}</button>)}</div>
        </div>
        <div className="hidden md:block"><HeroArtwork /></div>
      </div>
    </section>}
    <section id="tools" data-directory={directory} className="mpb-catalog mx-auto max-w-7xl scroll-mt-20 px-5 py-9 sm:px-8">
      <div className="mpb-catalog-heading mb-5 flex flex-wrap items-end justify-between gap-3">
        <div><p className="text-xs font-bold uppercase tracking-[.16em] text-indigo-600 dark:text-indigo-400"><T text={"Tool directory"} /></p>
          {directory ? <h1 className="mt-1 text-3xl font-extrabold"><T text={"All PDF Tools"} /></h1> : <h2 className="mt-1 text-2xl font-extrabold sm:text-3xl"><T text={"Explore PDF tools"} /></h2>}
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400"><T text={"Find a tool by task or browse by category."} /></p>
        </div>
        {!directory && <a href="/tools/" className="inline-flex items-center gap-1 font-semibold text-indigo-600 dark:text-indigo-400"><T text={"View all tools"} />{" "}<ArrowRight className="h-4 w-4"/></a>}
      </div>
      {directory && search}
      <div aria-label={tr("Tool categories")} className="mpb-category-pills my-5 flex flex-wrap gap-2">{categories.map((item) => <button type="button" key={item} aria-pressed={category === item} onClick={() => setCategory(item)} className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${category === item ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300 bg-white text-slate-700 hover:border-indigo-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'}`}>{tr(item)}</button>)}</div>
      <p aria-live="polite" className="mpb-tool-count mb-3 text-sm text-slate-500 dark:text-slate-400">{filtered.length + filteredEditors.length}{" "}<T text={"tools"} /></p>
      {filtered.length + filteredEditors.length ? <div className="mpb-card-grid grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{filtered.map(({ id, label, icon: Icon }) => <a key={id} href={`/${id}/`} className="mpb-tool-card group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-400 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-500 dark:border-slate-800 dark:bg-slate-900">
        <div className="mpb-card-heading flex items-center justify-between"><span className={`mpb-card-icon rounded-xl p-2.5 ${palettes[Array.from(id).reduce((sum, c) => sum + c.charCodeAt(0), 0) % palettes.length]}`}><Icon className="h-6 w-6"/></span><ArrowRight className="mpb-card-arrow h-4 w-4 text-slate-400 group-hover:text-indigo-600"/></div>
        <h3 className="mpb-card-title mt-3 font-bold">{tr(label)}</h3><p className="mpb-card-description mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{tr(TOOL_CONTENT[id].intro)}</p>
      </a>)}{filteredEditors.map(({ slug, label, intro, icon: Icon }) => <a key={slug} href={`/${slug}/`} className="mpb-tool-card rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-400 dark:border-slate-800 dark:bg-slate-900"><div className="mpb-card-heading"><span className="mpb-card-icon inline-flex rounded-xl bg-violet-100 p-2.5 text-violet-700 dark:bg-violet-950 dark:text-violet-300"><Icon className="h-6 w-6"/></span></div><h3 className="mpb-card-title mt-3 font-bold">{tr(label)}</h3><p className="mpb-card-description mt-1 text-sm text-slate-600 dark:text-slate-400">{tr(intro)}</p></a>)}</div> : <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center dark:border-slate-700"><FileText className="mx-auto mb-2 h-7 w-7 text-slate-400"/><p><T text={"No matching tools. Try another search or category."} /></p><button type="button" onClick={() => { setQuery(''); setCategory('All Tools'); }} className="mt-3 font-semibold text-indigo-600 dark:text-indigo-400"><T text={"Clear filters"} /></button></div>}
    </section>
  </>;
}
