import { useState } from 'react';
import { FileText, Film, Layers, MessageCircle, Play, Search } from 'lucide-react';
import { findTool, MEDIA_GROUPS, PDF_GROUPS, ALL_TOOLS, type CatalogGroup } from '../data/catalog';
import { T } from './SiteTranslation';
import { GlobeArt } from './brand/Globe';
import { LogoMark } from './brand/Logo';
import FAQ from '../data/siteFaq.json';

type Translate = (phrase: string) => string;

const DEMOS = {
  pdf: { tab: 'Merge PDF', icon: Layers, title: 'Drop PDF files to merge', text: 'Combine multiple documents in exact order.', button: 'Try Merge PDF', href: '/merge-pdf/' },
  media: { tab: 'Extract Audio', icon: Film, title: 'Drop a video to extract its audio', text: 'Save the sound track in a format your browser supports.', button: 'Try Audio Extraction', href: '/audio-video-tools/extract-audio/' },
};

function DemoCard({ tr, onMergeDrop }: { tr: Translate; onMergeDrop: (files: File[]) => void }) {
  const [mode, setMode] = useState<keyof typeof DEMOS>('pdf');
  const demo = DEMOS[mode];
  return <div className="overflow-hidden rounded-[20px] border border-slate-200 bg-white shadow-[0_24px_50px_-20px_rgb(15_23_42/0.18)] dark:border-slate-800 dark:bg-slate-900">
    <div className="flex h-[67px] items-center justify-between border-b border-slate-100 px-5 dark:border-slate-800">
      <span aria-hidden="true" className="flex gap-2"><i className="h-3 w-3 rounded-full bg-rose-400" /><i className="h-3 w-3 rounded-full bg-amber-400" /><i className="h-3 w-3 rounded-full bg-emerald-400" /></span>
      <div role="group" aria-label={tr('Choose a tool')} className="flex rounded-[10px] bg-slate-100 p-1 dark:bg-slate-800">
        {(Object.keys(DEMOS) as (keyof typeof DEMOS)[]).map((key) => <button key={key} type="button" aria-pressed={mode === key} onClick={() => setMode(key)} className={`h-7 rounded-lg px-3.5 text-sm font-semibold ${mode === key ? 'bg-white text-ink shadow-sm dark:bg-slate-600 dark:text-white' : 'font-medium text-slate-600 dark:text-slate-400'}`}>{tr(DEMOS[key].tab)}</button>)}
      </div>
    </div>
    <div className="p-4 sm:p-[30px]">
      <div onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); if (mode === 'pdf') onMergeDrop(Array.from(event.dataTransfer.files)); else window.location.assign(demo.href); }} className="flex min-h-[264px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-indigo-200 bg-indigo-50/40 px-4 py-6 text-center dark:border-slate-700 dark:bg-slate-950/40">
        <span className="flex h-[60px] w-[60px] items-center justify-center rounded-[14px] bg-indigo-600 text-white"><demo.icon className="h-7 w-7" aria-hidden="true" /></span>
        <p className="mt-5 text-lg font-bold">{tr(demo.title)}</p>
        <p className="mt-2.5 text-[15px] text-slate-500 dark:text-slate-400">{tr(demo.text)}</p>
        <a href={demo.href} className="mt-5 inline-flex min-h-10 items-center rounded-lg bg-indigo-600 px-5 text-[15px] font-semibold text-white hover:bg-indigo-700">{tr(demo.button)}</a>
      </div>
    </div>
  </div>;
}

function FlowCard({ tr }: { tr: Translate }) {
  const arrow = <span aria-hidden="true" className="flex flex-1 items-center text-media-600 rtl:-scale-x-100"><span className="h-0 flex-1 border-t-2 border-dashed border-indigo-400" /><Play className="h-3 w-3 fill-current" /></span>;
  const box = 'flex h-[50px] items-center justify-center rounded-[10px] border px-2 text-center text-xs sm:whitespace-nowrap font-semibold sm:w-[147px]';
  return <div className="mt-[26px] flex h-[101px] items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-3 shadow-sm sm:px-[26px] dark:border-slate-800 dark:bg-slate-900">
    <span className={`${box} border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-900 dark:bg-indigo-950 dark:text-indigo-300`}>{tr('Input Files')}</span>{arrow}
    <span className="flex h-[58px] shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-ink px-3 text-xs font-bold text-white sm:w-[133px] sm:justify-center dark:bg-slate-700"><LogoMark className="hidden h-6 w-6 min-[400px]:block" />{tr('Your browser')}</span>{arrow}
    <span className={`${box} border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300`}>{tr('Clean Output')}</span>
  </div>;
}

function GroupLinks({ groups, tr, hover }: { groups: CatalogGroup[]; tr: Translate; hover: string }) {
  return <div className="gap-x-6 sm:columns-2">
    {groups.map((group) => <div key={group.title} className="mb-5 break-inside-avoid">
      <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400">{tr(group.title)}</h3>
      <ul className="mt-1">{group.tools.map((tool) => <li key={tool.slug}><a href={tool.href} className={`flex min-h-9 items-center text-sm font-medium hover:underline ${hover}`}>{tr(tool.name)}</a></li>)}</ul>
    </div>)}
  </div>;
}

function Products({ tr }: { tr: Translate }) {
  return <section className="mpb-wrap py-16 sm:py-20">
    <h2 className="mpb-h2 max-w-2xl"><T text="Two toolkits, one place" /></h2>
    <p className="mpb-lead mt-3 max-w-2xl"><T text="Switch between documents and media from the bar at the top of every page." /></p>
    <div className="mt-10 grid gap-5 lg:grid-cols-2">
      <div data-product="pdf" className="flex flex-col rounded-3xl border border-indigo-100 bg-indigo-50/60 p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <div aria-hidden="true" className="flex h-16 items-end">
          {[0, 1, 2].map((i) => <span key={i} className={`-me-4 block h-16 w-12 rounded-md border-2 border-indigo-600 bg-white p-2 dark:bg-slate-900 ${i === 0 ? '-rotate-6' : i === 2 ? 'rotate-6' : ''}`}><span className="block h-0.5 w-full bg-indigo-600" /><span className="mt-1.5 block h-0.5 w-3/4 bg-indigo-300" /><span className="mt-1.5 block h-0.5 w-full bg-indigo-300" /></span>)}
        </div>
        <h3 className="mt-6 font-display text-2xl font-bold">{tr('PDF tools')}</h3>
        <p className="mpb-lead mt-2"><T text="Merge, split, compress, edit and convert documents." /></p>
        <div className="mt-6 flex-1"><GroupLinks groups={PDF_GROUPS} tr={tr} hover="hover:text-indigo-700 dark:hover:text-indigo-300" /></div>
        <a href="/tools/" className="mpb-btn-pdf mt-2 self-start">{tr('Browse PDF tools')}</a>
      </div>
      <div data-product="media" className="flex flex-col rounded-3xl border border-media-100 bg-media-50/60 p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <div aria-hidden="true" className="flex h-16 items-center gap-1.5">
          {[18, 34, 52, 64, 40, 24, 46, 60, 30, 16].map((height, i) => <span key={i} style={{ height }} className="block w-2 rounded-full bg-media-600" />)}
        </div>
        <h3 className="mt-6 font-display text-2xl font-bold">{tr('Audio & video tools')}</h3>
        <p className="mpb-lead mt-2"><T text="Convert, trim, compress and inspect media files." /></p>
        <div className="mt-6 flex-1"><GroupLinks groups={MEDIA_GROUPS} tr={tr} hover="hover:text-media-700 dark:hover:text-media-300" /></div>
        <a href="/audio-video-tools/" className="mpb-btn-media mt-2 self-start">{tr('Browse audio & video tools')}</a>
      </div>
    </div>
  </section>;
}

const POPULAR = ['merge-pdf', 'compress-pdf', 'jpg-to-pdf', 'pdf-to-word', 'compress-video', 'extract-audio', 'audio-to-wav', 'split-pdf', 'edit-pdf'].map(findTool);

function Popular({ tr }: { tr: Translate }) {
  const [query, setQuery] = useState('');
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const results = words.length ? ALL_TOOLS.filter((tool) => words.every((word) => `${tool.name} ${tr(tool.name)} ${tool.description}${tool.slug === 'merge-pdf' ? ' combine join' : ''}`.toLowerCase().includes(word))) : POPULAR;
  return <section id="tools" className="mpb-wrap scroll-mt-32 pb-16 sm:pb-20">
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <h2 className="mpb-h2"><T text="Popular tools" /></h2>
      <label className="relative w-full sm:max-w-sm"><Search className="pointer-events-none absolute start-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" aria-hidden="true" />
        <input type="search" aria-label={tr('Search PDF tools')} placeholder={tr('Search every tool')} value={query} onChange={(event) => setQuery(event.target.value)} className="mpb-input pe-3 ps-11" />
      </label>
    </div>
    <div className="mpb-card-grid mt-7">
      {results.map((tool) => <a key={tool.slug} href={tool.href} data-product={tool.product} className="mpb-tool-card">
        <span className="mpb-card-icon"><tool.icon className="h-5 w-5" aria-hidden="true" /></span>
        <h3 className="mpb-card-title">{tr(tool.name)}</h3>
        <p className="mpb-card-description">{tr(tool.description)}</p>
      </a>)}
    </div>
    {!results.length && <p className="mt-6 rounded-2xl border border-dashed border-slate-300 p-8 text-center text-slate-600 dark:border-slate-700 dark:text-slate-400"><T text="No tool matches that. Try a file type such as PDF or WAV." /></p>}
  </section>;
}

const REASONS: [string, string][] = [
  ['Your files stay with you', 'Tools process the files you pick inside your browser. They are not uploaded to a MyPDFBuilder server.'],
  ['No account to create', 'Open a tool, choose a file and download the result.'],
  ['Limits stated up front', 'Each tool page lists the formats it accepts and what can be lost in conversion.'],
  ['Made for your screen', 'Works on phones, tablets and desktops, with light and dark mode and 15 interface languages.'],
];
const STEPS: [string, string][] = [
  ['Choose a tool', 'Pick the task and check the formats it accepts.'],
  ['Add your file', 'Drop it on the page and set the options for that tool.'],
  ['Download the result', 'Check the new file before you share it.'],
];

export function Home({ tr, onMergeDrop }: { tr: Translate; onMergeDrop: (files: File[]) => void }) {
  return <>
    <section className="mpb-grid-bg relative isolate overflow-hidden border-b border-slate-200 dark:border-slate-800">
      <GlobeArt className="pointer-events-none absolute -bottom-52 -start-40 -z-10 h-[520px] w-[520px] text-indigo-600 opacity-[0.09] [stroke-width:.35] dark:text-indigo-300" />
      <div className="mx-auto grid max-w-[1440px] items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.96fr)] lg:px-10 lg:py-[70px] min-[1400px]:grid-cols-[minmax(0,1fr)_638px]">
        <div>
          <p className="inline-flex min-h-11 items-center gap-2.5 rounded-full border border-indigo-100 bg-white py-1.5 pe-4 ps-1.5 text-sm font-semibold text-indigo-700 shadow-sm dark:border-indigo-900 dark:bg-slate-900 dark:text-indigo-300">
            <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-600 to-media-600 text-white"><GlobeArt className="h-6 w-6 [stroke-width:5]" /></span>
            {tr('Trusted by 1.5 million+ users worldwide')}
          </p>
          <h1 className="mt-[34px] max-w-[660px] text-[2.5rem] font-extrabold leading-none [text-wrap:wrap] sm:text-6xl lg:text-5xl lg:leading-none min-[1360px]:text-6xl min-[1360px]:leading-none">{tr('One clean workspace for PDF, Audio & Video files.')}</h1>
          <p className="mt-8 max-w-[620px] text-lg leading-8 text-slate-600 sm:text-[22px] sm:leading-[35px] dark:text-slate-300">{tr('Convert, compress, organize, and extract media without bouncing between cluttered tools. Your files are processed in your browser.')}</p>
          <div className="mt-10 flex flex-col gap-[15px] sm:flex-row sm:flex-wrap">
            <a href="/tools/" className="inline-flex h-[57px] items-center justify-center gap-3 rounded-xl bg-indigo-600 whitespace-nowrap px-[26px] text-lg font-semibold text-white shadow-lg shadow-indigo-600/20 hover:bg-indigo-700"><FileText className="h-5 w-5" aria-hidden="true" />{tr('Explore PDF Tools')}</a>
            <a href="/audio-video-tools/" className="inline-flex h-[57px] items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white whitespace-nowrap px-[26px] text-lg font-semibold text-ink shadow-sm hover:border-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:text-white"><Film className="h-5 w-5 text-media-600" aria-hidden="true" />{tr('Explore Audio & Video')}</a>
          </div>
        </div>
        <div className="min-w-0"><DemoCard tr={tr} onMergeDrop={onMergeDrop} /><FlowCard tr={tr} /></div>
      </div>
    </section>
    <a href="#contact" className="fixed bottom-4 end-4 z-30 inline-flex h-[45px] items-center gap-2.5 rounded-full bg-ink px-3 sm:bottom-6 sm:end-6 sm:px-5 font-bold text-white shadow-lift hover:bg-slate-800 dark:bg-slate-700"><MessageCircle className="h-5 w-5" aria-hidden="true" /><span className="sr-only sm:not-sr-only">{tr('Contact')}</span></a>
    <Products tr={tr} />
    <Popular tr={tr} />
    <section className="border-y border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/40">
      <div className="mpb-wrap grid gap-10 py-16 lg:grid-cols-[.8fr_1.2fr]">
        <h2 className="mpb-h2">{tr('Why choose MyPDFBuilder?')}</h2>
        <dl className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
          {REASONS.map(([title, text]) => <div key={title} className="border-t-2 border-ink pt-4 dark:border-slate-600"><dt className="font-display text-xl font-semibold">{tr(title)}</dt><dd className="mpb-lead mt-2 text-sm">{tr(text)}</dd></div>)}
        </dl>
      </div>
    </section>
    <section id="how-it-works" className="mpb-wrap py-16 sm:py-20">
      <h2 className="mpb-h2">{tr('How MyPDFBuilder works')}</h2>
      <ol className="mt-10 grid gap-8 md:grid-cols-3">
        {STEPS.map(([title, text], index) => <li key={title} className="relative">
          <div className="flex items-center gap-4"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-indigo-600 font-display text-lg font-bold text-indigo-600 dark:border-indigo-400 dark:text-indigo-300">{index + 1}</span>{index < 2 && <span aria-hidden="true" className="hidden h-px flex-1 bg-slate-300 md:block dark:bg-slate-700" />}</div>
          <h3 className="mt-4 text-lg font-semibold">{tr(title)}</h3><p className="mpb-lead mt-1 max-w-xs text-sm">{tr(text)}</p>
        </li>)}
      </ol>
    </section>
    <section aria-labelledby="home-faq" className="border-t border-slate-200 dark:border-slate-800">
      <div className="mpb-wrap grid gap-8 py-16 lg:grid-cols-[.8fr_1.2fr]">
        <div>
          <h2 id="home-faq" className="mpb-h2">{tr('Common questions')}</h2>
          <p className="mpb-lead mt-3 text-sm"><a className="underline" href="/file-processing/">{tr('File processing information')}</a></p>
          <p className="mpb-lead mt-2 text-sm"><a className="underline" href="mailto:support@mypdfbuilder.com">support@mypdfbuilder.com</a></p>
        </div>
        <div className="divide-y divide-slate-200 border-y border-slate-200 dark:divide-slate-800 dark:border-slate-800">
          {FAQ.map(({ question, answer }) => <details key={question}><summary className="flex min-h-14 cursor-pointer items-center py-3 font-semibold">{tr(question)}</summary><p className="mpb-lead pb-4 text-sm">{tr(answer)}</p></details>)}
        </div>
      </div>
    </section>
  </>;
}
