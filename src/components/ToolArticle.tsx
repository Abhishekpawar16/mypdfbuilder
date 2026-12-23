import { T } from './SiteTranslation';
import TOOL_CONTENT from '../data/toolContent.json';
import GUIDES from '../data/guides.json';
import RELATED from '../data/relatedTools.json';
import FORMATS from '../data/toolFormats.json';
import EXAMPLES from '../data/toolExamples.json';
import QUESTIONS from '../data/toolQuestions.json';
import { TOOLS_SEO } from '../data/toolsSeo';
import type { ActivePlatformTool } from './PdfToolsSuite';
import { useSiteTranslation } from './SiteTranslation';

export function ToolArticle({ tool }: { tool: ActivePlatformTool }) {
  const tr = useSiteTranslation();
  const content = TOOL_CONTENT[tool];
  const title = TOOLS_SEO[tool].name;
  const guides = GUIDES.filter((guide) => guide.tool === tool);
  const related = RELATED[tool].map((id) => TOOLS_SEO[id as ActivePlatformTool]);
  const questions = QUESTIONS[tool as keyof typeof QUESTIONS] || [];
  return (
    <article className="mx-auto max-w-4xl space-y-6 px-4 py-10 text-slate-700 sm:px-6 dark:text-slate-300">
      <section>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{tr('Using {name}').replace('{name}', tr(title))}</h2>
        <p className="mt-2 leading-relaxed">{tr(content.intro)}</p>
        <p className="mt-2 font-semibold">{tr(FORMATS[tool])}</p>
        <ol className="mt-4 list-decimal space-y-2 pl-6">{content.steps.map((step) => <li key={step}>{tr(step)}</li>)}</ol>
      </section>
      <section>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white"><T text={"What to check"} /></h2>
        <p className="mt-2 leading-relaxed">{tr(content.note)}</p>
        <p className="mt-2 leading-relaxed">{tr(EXAMPLES[tool])}</p>
      </section>
      {questions.length > 0 && <section>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white"><T text={"Frequently Asked Questions"} /></h2>
          <dl className="mt-3 space-y-4">{questions.map(({ question, answer }) => <div key={question}>
            <dt className="font-semibold">{tr(question)}</dt><dd className="mt-1 leading-relaxed">{tr(answer)}</dd>
          </div>)}</dl>
      </section>}
      <section>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white"><T text={"Related tools and guides"} /></h2>
        <ul className="mt-3 space-y-2">
          {related.map((item) => <li key={item.id}><a className="text-indigo-600 underline dark:text-indigo-400" href={`/${item.slug}/`}>{tr(item.name)}</a></li>)}
          {guides.map((guide) => <li key={guide.slug}><a className="text-indigo-600 underline dark:text-indigo-400" href={`/guides/${guide.slug}/`}>{tr(guide.title)}</a></li>)}
          <li><a className="text-indigo-600 underline dark:text-indigo-400" href="/guides/"><T text={"All PDF guides"} /></a></li>
        </ul>
      </section>
    </article>
  );
}
