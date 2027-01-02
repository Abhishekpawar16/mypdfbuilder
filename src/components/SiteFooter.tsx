import { Logo } from './brand/Logo';
import { findTool } from '../data/catalog';

type Utility = 'word-counter' | 'char-counter' | 'page-calculator' | 'text-formatter';
type Props = { tr: (phrase: string) => string; lang: string; onLanguage: (lang: string) => void; onCookiePolicy: () => void; onUtility: (id: Utility) => void };

export const UTILITIES: [Utility, string][] = [['word-counter', 'Word Counter'], ['char-counter', 'Character Counter'], ['page-calculator', 'PDF Page Size Calculator'], ['text-formatter', 'Text Formatter']];
const LANGUAGE_NAMES = { en: 'English', es: 'Español', fr: 'Français', de: 'Deutsch', hi: 'हिन्दी', pt: 'Português', zh: '中文', ar: 'العربية', ja: '日本語', ko: '한국어', ru: 'Русский', it: 'Italiano', tr: 'Türkçe', id: 'Indonesia', bn: 'বাংলা' };
const PDF_LINKS = ['merge-pdf', 'split-pdf', 'compress-pdf', 'jpg-to-pdf', 'pdf-to-word', 'edit-pdf', 'sign-pdf', 'protect-pdf', 'text-to-pdf'].map(findTool);
const MEDIA_LINKS = ['audio-to-wav', 'compress-audio', 'audio-trimmer', 'compress-video', 'video-to-webm', 'extract-audio'].map(findTool);
const link = 'inline-block py-1 hover:text-ink hover:underline dark:hover:text-white';

export function SiteFooter({ tr, lang, onLanguage, onCookiePolicy, onUtility }: Props) {
  const column = (title: string, children: React.ReactNode) => <nav aria-label={tr(title)}>
    <h2 className="font-sans text-sm font-semibold tracking-normal text-ink dark:text-white">{tr(title)}</h2>
    <ul className="mt-3 space-y-1 text-sm text-slate-600 dark:text-slate-400">{children}</ul>
  </nav>;
  return <footer className="border-t border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950">
    <div className="mpb-wrap grid grid-cols-2 gap-x-6 gap-y-10 py-14 lg:grid-cols-[1.5fr_1fr_1fr_1fr_1fr]">
      <div className="col-span-2 lg:col-span-1">
        <Logo />
        <p className="mt-4 max-w-xs text-sm leading-6 text-slate-600 dark:text-slate-400">{tr('Browser tools for PDF, audio and video tasks. Selected files are processed locally in your browser.')}</p>
        <label className="mt-5 block max-w-[13rem] text-sm font-semibold">{tr('Language')}
          <select aria-label={tr('Select language')} value={lang} onChange={(event) => onLanguage(event.target.value)} className="mpb-input mt-1.5 px-3 py-2 text-sm font-medium">
            {Object.entries(LANGUAGE_NAMES).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
          </select>
        </label>
      </div>
      {column('PDF tools', <>{PDF_LINKS.map((tool) => <li key={tool.slug}><a className={link} href={tool.href}>{tr(tool.name)}</a></li>)}<li><a className={`${link} font-semibold text-indigo-600 dark:text-indigo-400`} href="/tools/">{tr('All PDF tools')}</a></li></>)}
      {column('Audio & video tools', <>{MEDIA_LINKS.map((tool) => <li key={tool.slug}><a className={link} href={tool.href}>{tr(tool.name)}</a></li>)}<li><a className={`${link} font-semibold text-media-600 dark:text-media-400`} href="/audio-video-tools/">{tr('All media tools')}</a></li>{[['/audio-tools/', 'Audio Tools'], ['/video-tools/', 'Video Tools'], ['/subtitle-tools/', 'Subtitle Tools']].map(([href, label]) => <li key={href}><a className={link} href={href}>{label}</a></li>)}</>)}
      {column('Utilities and help', <>{UTILITIES.map(([id, label]) => <li key={id}><button type="button" className={`${link} text-start`} onClick={() => onUtility(id)}>{tr(label)}</button></li>)}<li><a className={link} href="/guides/">{tr('PDF guides')}</a></li><li><a className={link} href="/faq/">{tr('Frequently Asked Questions')}</a></li></>)}
      {column('About', <>
        {[['/about/', 'About'], ['/contact/', 'Contact'], ['/file-processing/', 'File processing information'], ['/privacy-policy/', 'Privacy Policy'], ['/terms/', 'Terms and Conditions'], ['/disclaimer/', 'Disclaimer']].map(([href, label]) => <li key={href}><a className={link} href={href}>{tr(label)}</a></li>)}
        <li><button type="button" className={`${link} text-start`} onClick={onCookiePolicy}>{tr('Cookie Policy')}</button></li>
        <li><button type="button" className={`${link} text-start`} onClick={() => window.dispatchEvent(new Event('mypdfbuilder:open-cookie-settings'))}>{tr('Cookie Settings')}</button></li>
      </>)}
    </div>
    <div className="mpb-wrap border-t border-slate-200 py-6 text-xs text-slate-500 dark:border-slate-800">© {new Date().getFullYear()} MyPDFBuilder (mypdfbuilder.com). {tr('All rights reserved.')}</div>
  </footer>;
}
