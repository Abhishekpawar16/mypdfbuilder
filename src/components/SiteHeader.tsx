import { useState, type ReactNode, type RefObject } from 'react';
import { ChevronDown, FileText, Film, Globe, Grid3X3, LogIn, Menu, Moon, Palette, Sun, X } from 'lucide-react';
import { Logo } from './brand/Logo';
import { SiteSearch } from './SiteSearch';
import { MEDIA_GROUPS, PDF_GROUPS } from '../data/catalog';

export type Product = 'pdf' | 'media' | null;
type Props = {
  product: Product;
  tr: (phrase: string) => string;
  lang: string;
  onLanguage: (lang: string) => void;
  darkMode: boolean;
  onToggleTheme: () => void;
  headerRef: RefObject<HTMLElement>;
  navRef: RefObject<HTMLElement>;
  convertOpen: boolean;
  allOpen: boolean;
  mobileOpen: boolean;
  onConvert: () => void;
  onAll: (trigger: 'all-tools-trigger' | 'mobile-tools-trigger') => void;
  onMobile: () => void;
  menu: ReactNode;
};

const LANGUAGES = ['en', 'es', 'fr', 'de', 'hi', 'pt', 'zh', 'ar', 'ja', 'ko', 'ru', 'it', 'tr', 'id', 'bn'];
const iconButton = 'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-slate-200 lg:h-[42px] lg:w-[42px] text-slate-700 hover:border-slate-400 dark:border-slate-700 dark:text-slate-200';
const subLink = 'inline-flex h-11 items-center gap-1 whitespace-nowrap border-b-2 border-transparent text-sm font-semibold text-slate-600 hover:text-ink dark:text-slate-300 dark:hover:text-white';

/** The product switcher is the primary navigation: always visible, never inside a menu. */
function ProductSwitcher({ product, tr, className }: { product: Product; tr: Props['tr']; className: string }) {
  const item = (key: 'pdf' | 'media', href: string, label: string, short: string, Icon: typeof FileText) => <a href={href} aria-current={product === key ? 'true' : undefined}
    className={`flex min-h-[37px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-[9px] px-3 text-sm font-semibold xl:px-[18px] xl:text-[15px] max-lg:min-h-10 transition-colors ${product === key
      ? key === 'pdf' ? 'bg-indigo-600 text-white' : 'bg-media-600 text-white'
      : 'text-slate-700 hover:bg-white dark:text-slate-200 dark:hover:bg-slate-700'}`}>
    <Icon className={`h-4 w-4 shrink-0 ${product === key ? '' : key === 'pdf' ? 'text-indigo-600 dark:text-indigo-400' : 'text-media-600 dark:text-media-400'}`} aria-hidden="true" />
    <span className="sm:hidden">{tr(short)}</span><span className="hidden sm:inline">{tr(label)}</span>
  </a>;
  return <nav aria-label={tr('Products')} className={`gap-1 rounded-xl border border-slate-200 bg-slate-100/70 p-1 dark:border-slate-700 dark:bg-slate-800 ${className}`}>
    {item('pdf', '/tools/', 'PDF Tools', 'PDF Tools', FileText)}
    {item('media', '/audio-video-tools/', 'Audio & Video Tools', 'Audio & Video', Film)}
  </nav>;
}

export function SiteHeader(props: Props) {
  const { product, tr } = props;
  const [loginNote, setLoginNote] = useState(false);
  const language = <span className="relative inline-flex h-10 shrink-0 items-center gap-1.5 rounded-[10px] border border-slate-200 px-3 text-sm font-semibold text-slate-700 focus-within:border-indigo-500 dark:border-slate-700 dark:text-slate-200">
    <Globe className="h-4 w-4 text-slate-400" aria-hidden="true" />{props.lang.toUpperCase()}<ChevronDown className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
    <select aria-label={tr('Select language')} value={props.lang} onChange={(event) => props.onLanguage(event.target.value)} className="absolute inset-0 h-full w-full cursor-pointer opacity-0">
      {LANGUAGES.map((code) => <option key={code} value={code}>{code.toUpperCase()}</option>)}
    </select>
  </span>;
  return <header ref={props.headerRef} className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95">
    <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-2 px-4 sm:px-6 lg:h-[79px] lg:px-10">
      <div className="hidden sm:block"><Logo /></div>
      <div className="sm:hidden"><Logo compact /></div>
      <ProductSwitcher product={product} tr={tr} className="hidden lg:flex" />
      <div className="flex items-center gap-1.5 sm:gap-[11px]">
        <a href="/brand/" className="hidden h-10 items-center gap-2 rounded-[10px] px-3 text-[15px] font-medium text-slate-600 hover:text-ink xl:inline-flex dark:text-slate-300"><Palette className="h-[18px] w-[18px]" aria-hidden="true" />{tr('Brand')}</a>
        <SiteSearch tr={tr} />
        <div className="max-[419px]:hidden">{language}</div>
        <button type="button" aria-label={props.darkMode ? tr('Switch to light mode') : tr('Switch to dark mode')} onClick={props.onToggleTheme} className={iconButton}>{props.darkMode ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}</button>
        <div className="relative hidden lg:block">
          <button type="button" aria-expanded={loginNote} onClick={() => setLoginNote((open) => !open)} onBlur={() => setLoginNote(false)} className="inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-[10px] border border-slate-200 px-4 text-[15px] font-semibold text-ink hover:border-slate-400 dark:border-slate-700 dark:text-white"><LogIn className="h-4 w-4" aria-hidden="true" />{tr('Log in')}</button>
          {loginNote && <p role="status" className="absolute end-0 top-full z-50 mt-2 w-60 rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-600 shadow-lift dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">{tr('Accounts are not available yet. Every tool works without signing in.')}</p>}
        </div>
        <button type="button" id="mobile-tools-trigger" aria-label={tr('All PDF Tools')} aria-expanded={props.allOpen} aria-controls="all-tools-menu" onClick={() => props.onAll('mobile-tools-trigger')} className={`${iconButton} max-[359px]:hidden lg:hidden`}><Grid3X3 className="h-[18px] w-[18px]" /></button>
        <button type="button" id="mobile-menu-trigger" aria-label={tr('Toggle navigation menu')} aria-expanded={props.mobileOpen} onClick={props.onMobile} className={`${iconButton} lg:hidden`}>{props.mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button>
      </div>
    </div>
    <div className="px-3 pb-2.5 lg:hidden"><ProductSwitcher product={product} tr={tr} className="flex" /></div>

    {product && <div className={`hidden border-t lg:block ${product === 'media' ? 'border-media-100 bg-media-50/60 dark:border-slate-800 dark:bg-slate-900/60' : 'border-indigo-100 bg-indigo-50/60 dark:border-slate-800 dark:bg-slate-900/60'}`}>
      <nav ref={props.navRef} aria-label={tr('Primary navigation')} className="mpb-wrap flex items-center gap-7">
        {product === 'media' ? <>
          <a className={subLink} href="/audio-video-tools/">{tr('All media tools')}</a>
          <a className={subLink} href="/audio-video-tools/?category=audio#tools">{tr('Audio Tools')}</a>
          <a className={subLink} href="/audio-video-tools/?category=video#tools">{tr('Video Tools')}</a>
          <a className={subLink} href="/audio-video-tools/?category=subtitles#tools">{tr('Subtitles')}</a>
        </> : <>
          <button type="button" id="all-tools-trigger" aria-expanded={props.allOpen} aria-controls="all-tools-menu" onClick={() => props.onAll('all-tools-trigger')} className={subLink}>{tr('All PDF Tools')}<ChevronDown className={`h-3.5 w-3.5 ${props.allOpen ? 'rotate-180' : ''}`} aria-hidden="true" /></button>
          <button type="button" id="convert-menu-trigger" aria-expanded={props.convertOpen} aria-controls="all-tools-menu" onClick={props.onConvert} className={subLink}>{tr('Convert PDF')}<ChevronDown className={`h-3.5 w-3.5 ${props.convertOpen ? 'rotate-180' : ''}`} aria-hidden="true" /></button>
          <a className={subLink} href="/tools/?category=organize">{tr('Organize PDF')}</a>
          <a className={subLink} href="/tools/?category=optimize">{tr('Optimize PDF')}</a>
          <a className={subLink} href="/tools/?category=edit">{tr('Edit PDF')}</a>
        </>}
        <a className={`${subLink} ms-auto`} href="/guides/">{tr('Guides')}</a>
        <a className={subLink} href="/faq/">{tr('FAQ')}</a>
      </nav>
    </div>}

    {props.menu}
    {props.mobileOpen && <div className="custom-scrollbar max-h-[70vh] overflow-y-auto border-t border-slate-200 bg-white px-4 py-4 lg:hidden dark:border-slate-800 dark:bg-slate-950">
      <div className="flex items-center justify-between min-[420px]:hidden"><span className="text-sm font-semibold">{tr('Language')}</span>{language}</div>
      <ul className="flex flex-wrap gap-x-5 text-sm font-semibold">
        {[['/tools/', 'All Tools'], ['/audio-video-tools/', 'Audio & Video'], ['/guides/', 'Guides'], ['/faq/', 'FAQ'], ['/brand/', 'Brand']].map(([href, label]) => <li key={href}><a className="inline-flex min-h-11 items-center" href={href}>{tr(label)}</a></li>)}
      </ul>
      {(product === 'media' ? [...MEDIA_GROUPS, ...PDF_GROUPS] : [...PDF_GROUPS, ...MEDIA_GROUPS]).map((group) => <section key={group.title} className="mt-4">
        <h2 className="font-sans text-sm font-semibold text-slate-500">{tr(group.title)}</h2>
        <ul className="mt-1 grid grid-cols-2 gap-x-3">{group.tools.map((tool) => <li key={tool.slug}><a href={tool.href} className="flex min-h-11 items-center gap-2 text-sm font-medium"><tool.icon className={`h-4 w-4 shrink-0 ${tool.product === 'pdf' ? 'text-indigo-600 dark:text-indigo-400' : 'text-media-600 dark:text-media-400'}`} aria-hidden="true" />{tr(tool.name)}</a></li>)}</ul>
      </section>)}
    </div>}
  </header>;
}
