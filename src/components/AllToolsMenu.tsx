import { Crop, Stamp } from 'lucide-react';
import type { ComponentType, RefObject } from 'react';
import type { ActivePlatformTool } from './PdfToolsSuite';

type ToolTab = { id: ActivePlatformTool; label: string; icon: ComponentType<{ className?: string }> };
type MenuItem = { id: string; label: string; icon: ComponentType<{ className?: string }>; tool?: ActivePlatformTool };

const groups: { title: string; ids: string[]; color: string }[] = [
  { title: 'Organize PDF', ids: ['merge-pdf', 'split-pdf'], color: 'orange' },
  { title: 'Optimize PDF', ids: ['compress-pdf'], color: 'green' },
  { title: 'Convert to PDF', ids: ['jpg-to-pdf', 'word-to-pdf', 'powerpoint-to-pdf', 'excel-to-pdf', 'html-to-pdf', 'text-to-pdf'], color: 'blue' },
  { title: 'Convert from PDF', ids: ['pdf-to-jpg', 'pdf-to-word', 'pdf-to-powerpoint', 'pdf-to-excel', 'pdf-to-text'], color: 'violet' },
  { title: 'Edit PDF', ids: ['edit-pdf', 'crop-pdf', 'watermark-pdf'], color: 'pink' },
  { title: 'PDF utilities', ids: ['pdf-to-pdfa'], color: 'teal' },
];

const colors: Record<string, string> = {
  orange: 'bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300',
  green: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
  blue: 'bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300',
  violet: 'bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300',
  pink: 'bg-pink-100 text-pink-700 dark:bg-pink-950 dark:text-pink-300',
  teal: 'bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-300',
};

export function AllToolsMenu({ tabs, tr, onSelect, menuRef }: {
  tabs: ToolTab[];
  tr: (label: string) => string;
  onSelect: (tool: ActivePlatformTool) => void;
  menuRef: RefObject<HTMLElement>;
}) {
  const items = new Map<string, MenuItem>(tabs.map(tab => [tab.id, { ...tab, tool: tab.id }]));
  items.set('crop-pdf', { id: 'crop-pdf', label: 'Crop PDF', icon: Crop });
  items.set('watermark-pdf', { id: 'watermark-pdf', label: 'Watermark PDF', icon: Stamp });

  return (
    <nav id="all-tools-menu" ref={menuRef} aria-label={tr('All PDF Tools')} className="absolute inset-x-0 top-full z-50 px-3 pb-3 pt-2 sm:px-6 lg:px-8">
      <div className="custom-scrollbar mx-auto max-h-[min(72vh,650px)] max-w-[1450px] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl shadow-slate-900/15 sm:p-6 xl:p-8 dark:border-slate-700 dark:bg-slate-900">
        <div className="grid grid-cols-1 gap-x-5 gap-y-6 min-[480px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-6">
          {groups.map(group => (
            <section key={group.title}>
              <h2 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">{tr(group.title)}</h2>
              <ul className="space-y-0.5">
                {group.ids.map(id => {
                  const item = items.get(id);
                  if (!item) return null;
                  const Icon = item.icon;
                  return <li key={id}>
                    <a href={`/${id}/`} onClick={event => {
                      if (item.tool && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
                        event.preventDefault();
                        onSelect(item.tool);
                      }
                    }} className="flex min-h-10 items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-500 dark:text-slate-100 dark:hover:bg-slate-800">
                      <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${colors[group.color]}`}><Icon className="h-4 w-4" aria-hidden="true" /></span>
                      {tr(item.label)}
                    </a>
                  </li>;
                })}
              </ul>
            </section>
          ))}
        </div>
        <a href="/tools/" className="mt-5 inline-flex rounded-lg px-2 py-1.5 text-sm font-semibold text-indigo-600 hover:bg-indigo-50 dark:text-indigo-300 dark:hover:bg-slate-800">{tr('View all tools')}</a>
      </div>
    </nav>
  );
}
