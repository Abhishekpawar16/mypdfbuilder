import { ArrowRight, BookOpen, CheckCircle2, FileCheck2, FileText, LockKeyhole, Smartphone, SlidersHorizontal } from 'lucide-react';
import guides from '../data/guides.json';

type Translate = (phrase: string) => string;
type Accent = 'indigo' | 'teal';

const highlights = [
  { icon: LockKeyhole, title: 'Files stay on your device', description: 'PDF, audio and video tools process selected files in your browser.' },
  { icon: CheckCircle2, title: 'No account required', description: 'Open a tool and start with the files you already have.' },
  { icon: SlidersHorizontal, title: 'Options for each task', description: 'Use the settings shown for the selected tool and file type.' },
  { icon: FileCheck2, title: 'Clear format details', description: 'Review supported formats and limits before processing a file.' },
  { icon: BookOpen, title: 'Practical instructions', description: 'Follow step-by-step guides for common document workflows.' },
  { icon: Smartphone, title: 'Works across screen sizes', description: 'Browse and use the tools on desktop, tablet or mobile.' },
];

const guideIcons = [FileText, FileCheck2, SlidersHorizontal];
const guideColors = [
  'from-blue-50 to-indigo-100 text-indigo-600 dark:from-indigo-950 dark:to-slate-900 dark:text-indigo-300',
  'from-emerald-50 to-teal-100 text-teal-700 dark:from-emerald-950 dark:to-slate-900 dark:text-emerald-300',
  'from-amber-50 to-orange-100 text-orange-700 dark:from-amber-950 dark:to-slate-900 dark:text-amber-300',
];

export function SharedTrustStrip({ tr }: { tr: Translate }) {
  return <section aria-label={tr('MyPDFBuilder service details')} className="border-y border-slate-200 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-900/60">
    <div className="mx-auto grid max-w-7xl gap-3 px-4 py-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
      {[
        { icon: LockKeyhole, title: 'Local file processing', detail: 'Files are handled in your browser' },
        { icon: CheckCircle2, title: 'No account required', detail: 'Use the available tools directly' },
        { icon: FileCheck2, title: 'Limits shown clearly', detail: 'Check formats on each tool page' },
        { icon: Smartphone, title: 'Desktop and mobile', detail: 'Responsive layouts for your device' },
      ].map(({ icon: Icon, title, detail }) => <div key={title} className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-950/70">
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300"><Icon className="h-[18px] w-[18px]" /></span>
        <span className="min-w-0"><span className="block text-sm font-bold text-slate-900 dark:text-slate-100">{tr(title)}</span><span className="mt-0.5 block text-xs leading-5 text-slate-500 dark:text-slate-400">{tr(detail)}</span></span>
      </div>)}
    </div>
  </section>;
}

export function SharedFeatureGrid({ tr, accent = 'indigo' }: { tr: Translate; accent?: Accent }) {
  const iconTone = accent === 'teal' ? 'bg-teal-50 text-teal-700 dark:bg-teal-950 dark:text-teal-300' : 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300';
  const markerTone = accent === 'teal' ? 'bg-gradient-to-r from-teal-500 to-emerald-500' : 'bg-gradient-to-r from-indigo-600 to-sky-500';
  return <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
    <div className="mx-auto max-w-2xl text-center"><p className={`text-xs font-extrabold uppercase tracking-[.16em] ${accent === 'teal' ? 'text-teal-700' : 'text-indigo-600'}`}>{tr('Made for everyday file tasks')}</p><h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">{tr('Why choose MyPDFBuilder?')}</h2><p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-400">{tr('Useful tools, clear controls and practical guidance in one place.')}</p></div>
    <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {highlights.map(({ icon: Icon, title, description }) => <article key={title} className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
        <span className={`inline-flex rounded-xl p-2.5 ${iconTone}`}><Icon className="h-5 w-5" /></span>
        <span aria-hidden="true" className={`absolute right-0 top-0 h-1 w-16 rounded-bl-full ${markerTone}`} />
        <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-slate-100">{tr(title)}</h3><p className="mt-1.5 text-sm leading-6 text-slate-600 dark:text-slate-400">{tr(description)}</p>
      </article>)}
    </div>
  </section>;
}

export function RelatedGuides({ tr, accent = 'indigo' }: { tr: Translate; accent?: Accent }) {
  const selectedGuides = guides.slice(0, 3);
  return <section className={`${accent === 'teal' ? 'bg-emerald-50/70 dark:bg-emerald-950/20' : 'bg-indigo-50/70 dark:bg-indigo-950/20'} py-12`}>
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3"><div><p className={`text-xs font-extrabold uppercase tracking-[.16em] ${accent === 'teal' ? 'text-teal-700 dark:text-teal-300' : 'text-indigo-600 dark:text-indigo-300'}`}>{tr('Learn and explore')}</p><h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">{tr('Related articles')}</h2><p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{tr('Step-by-step guides for common file and document tasks.')}</p></div><a href="/guides/" className={`inline-flex items-center gap-1.5 text-sm font-bold ${accent === 'teal' ? 'text-teal-700 dark:text-teal-300' : 'text-indigo-700 dark:text-indigo-300'}`}>{tr('Browse all guides')} <ArrowRight className="h-4 w-4" /></a></div>
      <div className="grid gap-4 md:grid-cols-3">
        {selectedGuides.map((guide, index) => { const Icon = guideIcons[index % guideIcons.length]; return <a key={guide.slug} href={`/guides/${guide.slug}/`} className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
          <div className={`flex h-28 items-center justify-center bg-gradient-to-br ${guideColors[index % guideColors.length]}`}><span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-white/80 bg-white/80 shadow-sm dark:border-white/10 dark:bg-slate-900/70"><Icon className="h-7 w-7" /></span></div>
          <div className="p-5"><span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">{tr(guide.tool === 'merge-pdf' ? 'Organize' : guide.tool === 'compress-pdf' ? 'Optimize' : 'Convert')}</span><h3 className="mt-3 font-bold leading-6 text-slate-900 group-hover:text-indigo-700 dark:text-slate-100 dark:group-hover:text-indigo-300">{tr(guide.title)}</h3><p className="mt-2 line-clamp-2 text-sm leading-5 text-slate-600 dark:text-slate-400">{tr(guide.description)}</p><span className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-indigo-600 dark:text-indigo-300">{tr('Read guide')} <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" /></span></div>
        </a>; })}
      </div>
    </div>
  </section>;
}
