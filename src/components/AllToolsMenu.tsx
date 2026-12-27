import type { RefObject } from 'react';
import type { ActivePlatformTool } from './PdfToolsSuite';
import { PDF_GROUPS } from '../data/catalog';

const EDITOR_ROUTES = ['crop-pdf', 'watermark-pdf'];

export function AllToolsMenu({ convertOnly = false, tr, onSelect, menuRef }: {
  convertOnly?: boolean;
  tr: (label: string) => string;
  onSelect: (tool: ActivePlatformTool) => void;
  menuRef: RefObject<HTMLElement>;
}) {
  const groups = convertOnly ? PDF_GROUPS.filter((group) => group.title.startsWith('Convert')) : PDF_GROUPS;
  return (
    <nav id="all-tools-menu" ref={menuRef} aria-label={tr(convertOnly ? 'Convert PDF' : 'All PDF Tools')} className="absolute inset-x-0 top-full z-50 px-3 pt-2 sm:px-6 lg:px-8">
      <div className="custom-scrollbar mx-auto max-h-[min(70vh,620px)] max-w-7xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-lift sm:p-6 dark:border-slate-700 dark:bg-slate-900">
        <div className={`grid grid-cols-1 gap-x-5 gap-y-6 min-[480px]:grid-cols-2 ${convertOnly ? '' : 'md:grid-cols-3 xl:grid-cols-6'}`}>
          {groups.map(group => (
            <section key={group.title}>
              <h2 className="mb-2 font-sans text-sm font-semibold tracking-normal text-slate-500 dark:text-slate-400">{tr(group.title)}</h2>
              <ul className="space-y-0.5">
                {group.tools.map(tool => <li key={tool.slug}>
                  <a href={tool.href} onClick={event => {
                    if (!EDITOR_ROUTES.includes(tool.slug) && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
                      event.preventDefault();
                      onSelect(tool.slug as ActivePlatformTool);
                    }
                  }} className="flex min-h-10 items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm font-semibold hover:bg-indigo-50 dark:hover:bg-slate-800">
                    <tool.icon className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                    {tr(tool.name)}
                  </a>
                </li>)}
              </ul>
            </section>
          ))}
        </div>
        <a href="/tools/" className="mt-5 inline-flex rounded-lg px-2 py-1.5 text-sm font-semibold text-indigo-600 hover:underline dark:text-indigo-300">{tr('View all tools')}</a>
      </div>
    </nav>
  );
}
