import { T } from './SiteTranslation';
import { useMemo, useState } from 'react';
import { FileText, Search, X } from 'lucide-react';
import { findTool, PDF_GROUPS, type CatalogTool } from '../data/catalog';
import type { ComponentType } from 'react';
import type { ActivePlatformTool } from './PdfToolsSuite';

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
  'sign-pdf': 'signature esign fill sign', 'protect-pdf': 'password encrypt lock secure', 'unlock-pdf': 'decrypt remove password',
};
function categoryFor(id: string): Category {
  const group = PDF_GROUPS.find((item) => item.tools.some((tool) => tool.slug === id))!.title;
  if (group === 'Organize PDF' || group === 'Optimize PDF' || group === 'Edit PDF') return group;
  if (group === 'PDF Security') return 'Edit PDF';
  return 'Convert PDF';
}
const POPULAR = ['merge-pdf', 'compress-pdf', 'jpg-to-pdf', 'pdf-to-word'];
function initialCategory(): Category {
  const id = new URLSearchParams(window.location.search).get('category');
  return categories.find((category) => categoryIds[category] === id) || 'All Tools';
}
function Card({ tool, tr }: { tool: CatalogTool; tr: (s: string) => string }) {
  return <a href={tool.href} data-product="pdf" className="mpb-tool-card">
    <span className="mpb-card-icon"><tool.icon className="h-5 w-5" aria-hidden="true" /></span>
    <h3 className="mpb-card-title">{tr(tool.name)}</h3>
    <p className="mpb-card-description">{tr(tool.description)}</p>
  </a>;
}

export function ToolDirectory({ tabs, tr }: { tabs: Tab[]; tr: (s: string) => string }) {
  const [query, setQuery] = useState(() => new URLSearchParams(window.location.search).get('q') || '');
  const [category, setCategory] = useState<Category>(initialCategory);
  const filtered = useMemo(() => {
    const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
    const known = new Set<string>(tabs.map((tab) => tab.id));
    return PDF_GROUPS.map((group) => ({ ...group, tools: group.tools.filter((tool) => {
      const haystack = `${tool.name} ${tr(tool.name)} ${tool.description} ${tr(tool.description)} ${aliases[tool.slug as ActivePlatformTool] || ''}`.toLowerCase();
      return (known.has(tool.slug) || tool.slug === 'crop-pdf' || tool.slug === 'watermark-pdf') && (category === 'All Tools' || categoryFor(tool.slug) === category) && words.every((word) => haystack.includes(word));
    }) })).filter((group) => group.tools.length);
  }, [tabs, query, category, tr]);
  const count = filtered.reduce((total, group) => total + group.tools.length, 0);
  return <>
    <section className="border-b border-indigo-100 bg-indigo-50/60 dark:border-slate-800 dark:bg-slate-900/50">
      <div className="mpb-wrap py-10 sm:py-14">
        <h1 className="text-4xl font-bold sm:text-5xl"><T text={"All PDF Tools"} /></h1>
        <p className="mpb-lead mt-3"><T text={"Find a tool by task or browse by category."} /></p>
        <div className="relative mt-6 max-w-2xl"><Search className="pointer-events-none absolute start-4 top-1/2 h-5 w-5 -translate-y-1/2 text-indigo-600" aria-hidden="true" />
          <input type="search" aria-label={tr('Search PDF tools')} placeholder={tr('What would you like to do today?')} value={query} onChange={(event) => setQuery(event.target.value)} className="mpb-input pe-12 ps-12" />
          {query && <button type="button" aria-label={tr('Clear search')} onClick={() => setQuery('')} className="absolute end-2 top-1/2 -translate-y-1/2 p-2 text-slate-500"><X className="h-4 w-4" /></button>}
        </div>
        {!query && category === 'All Tools' && <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm"><span className="font-semibold text-slate-500"><T text={"Popular"} /></span>{POPULAR.map((slug) => { const tool = findTool(slug); return <a key={slug} href={tool.href} className="inline-flex min-h-9 items-center font-semibold text-indigo-700 hover:underline dark:text-indigo-300">{tr(tool.name)}</a>; })}</p>}
      </div>
    </section>
    <section id="tools" className="mpb-wrap scroll-mt-32 py-8 sm:py-10">
      <div role="group" aria-label={tr('Tool categories')} className="flex gap-2 overflow-x-auto pb-2 sm:flex-wrap">{categories.map((item) => <button type="button" key={item} aria-pressed={category === item} onClick={() => setCategory(item)} className="mpb-pill">{tr(item)}</button>)}</div>
      <p aria-live="polite" className="mt-3 text-sm text-slate-500 dark:text-slate-400">{count}{' '}<T text={"tools"} /></p>
      {filtered.map((group) => <section key={group.title} aria-label={tr(group.title)} className="mt-6 grid gap-4 border-t border-slate-200 pt-6 lg:grid-cols-[13rem_minmax(0,1fr)] dark:border-slate-800">
        <h2 className="text-xl font-bold">{tr(group.title)}</h2>
        <div className="mpb-card-grid">{group.tools.map((tool) => <Card key={tool.slug} tool={tool} tr={tr} />)}</div>
      </section>)}
      {!count && <div className="mt-4 rounded-2xl border border-dashed border-slate-300 p-8 text-center dark:border-slate-700"><FileText className="mx-auto mb-2 h-7 w-7 text-slate-400" /><p><T text={"No matching tools. Try another search or category."} /></p><button type="button" onClick={() => { setQuery(''); setCategory('All Tools'); }} className="mpb-btn-pdf mt-4">{tr('All Tools')}</button></div>}
    </section>
  </>;
}
