import { T } from './SiteTranslation';
import TOOL_CONTENT from '../data/toolContent.json';
import GUIDES from '../data/guides.json';
import RELATED from '../data/relatedTools.json';
import FORMATS from '../data/toolFormats.json';
import EXAMPLES from '../data/toolExamples.json';
import QUESTIONS from '../data/toolQuestions.json';
import EDITOR_PAGES from '../data/editorPages.json';
import EXTRA_LINKS from '../data/extraLinks.json';
import DETAILS from '../data/toolDetails.json';
import { TOOLS_SEO } from '../data/toolsSeo';
import type { ActivePlatformTool } from './PdfToolsSuite';
import { useSiteTranslation } from './SiteTranslation';

export function ToolArticle({ tool, route }: { tool: ActivePlatformTool; route?: string }) {
  const tr = useSiteTranslation();
  // Crop and watermark share the editor but need their own text, not a copy of Edit PDF's.
  const page = EDITOR_PAGES[route as keyof typeof EDITOR_PAGES];
  const content = page || TOOL_CONTENT[tool];
  const title = page?.name || TOOLS_SEO[tool].name;
  const guides = page ? [] : GUIDES.filter((guide) => guide.tool === tool);
  const related = page ? page.related : RELATED[tool].map((id) => [`/${id}/`, TOOLS_SEO[id as ActivePlatformTool].name]);
  const links = page ? related : [...related, ...(EXTRA_LINKS[tool as keyof typeof EXTRA_LINKS] || [])];
  const questions = page?.questions || QUESTIONS[tool as keyof typeof QUESTIONS] || [];
  // The longer guidance is written in English, so it is shown only when the page is in English.
  const details = tr('What to check') === 'What to check' ? (DETAILS as Record<string, string[][]>)[page ? route! : tool] || [] : [];
  return (
    <article className="mx-auto max-w-4xl space-y-6 px-4 py-10 text-slate-700 sm:px-6 dark:text-slate-300">
      <section>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{tr('Using {name}').replace('{name}', tr(title))}</h2>
        <p className="mt-2 leading-relaxed">{tr(content.intro)}</p>
        <p className="mt-2 font-semibold">{tr(page?.formats || FORMATS[tool])}</p>
        <ol className="mt-4 list-decimal space-y-2 pl-6">{content.steps.map((step) => <li key={step}>{tr(step)}</li>)}</ol>
      </section>
      <section>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white"><T text={"What to check"} /></h2>
        <p className="mt-2 leading-relaxed">{tr(content.note)}</p>
        {!page && <p className="mt-2 leading-relaxed">{tr(EXAMPLES[tool])}</p>}
      </section>
      {details.map(([heading, text]) => <section key={heading}>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">{heading}</h2>
        <p className="mt-2 leading-relaxed">{text}</p>
      </section>)}
      {questions.length > 0 && <section>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white"><T text={"Frequently Asked Questions"} /></h2>
          <dl className="mt-3 space-y-4">{questions.map(({ question, answer }) => <div key={question}>
            <dt className="font-semibold">{tr(question)}</dt><dd className="mt-1 leading-relaxed">{tr(answer)}</dd>
          </div>)}</dl>
      </section>}
      <section>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white"><T text={"Related tools and guides"} /></h2>
        <ul className="mt-3 space-y-2">
          {links.map(([href, label]) => <li key={href}><a className="text-indigo-600 underline dark:text-indigo-400" href={href}>{tr(label)}</a></li>)}
          {guides.map((guide) => <li key={guide.slug}><a className="text-indigo-600 underline dark:text-indigo-400" href={`/guides/${guide.slug}/`}>{tr(guide.title)}</a></li>)}
          <li><a className="text-indigo-600 underline dark:text-indigo-400" href="/guides/"><T text={"All PDF guides"} /></a></li>
        </ul>
      </section>
    </article>
  );
}
