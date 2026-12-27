import guides from '../data/guides.json';

type Translate = (phrase: string) => string;

export function RelatedGuides({ tr, accent = 'indigo' }: { tr: Translate; accent?: 'indigo' | 'media' }) {
  const hover = accent === 'media' ? 'group-hover:text-media-700 dark:group-hover:text-media-300' : 'group-hover:text-indigo-700 dark:group-hover:text-indigo-300';
  return <section className="mpb-wrap py-14">
    <div className="flex flex-wrap items-baseline justify-between gap-3">
      <h2 className="mpb-h2">{tr('Related articles')}</h2>
      <a href="/guides/" className={`text-sm font-semibold hover:underline ${accent === 'media' ? 'text-media-700 dark:text-media-300' : 'text-indigo-700 dark:text-indigo-300'}`}>{tr('Browse all guides')}</a>
    </div>
    <ul className="mt-6 divide-y divide-slate-200 border-y border-slate-200 dark:divide-slate-800 dark:border-slate-800">
      {guides.slice(0, 3).map((guide) => <li key={guide.slug}><a href={`/guides/${guide.slug}/`} className="group grid gap-1 py-5 md:grid-cols-[1fr_1.2fr] md:gap-8">
        <h3 className={`text-lg font-semibold ${hover}`}>{tr(guide.title)}</h3>
        <p className="mpb-lead text-sm">{tr(guide.description)}</p>
      </a></li>)}
    </ul>
  </section>;
}
