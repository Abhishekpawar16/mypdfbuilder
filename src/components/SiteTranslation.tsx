import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { loadTranslations, translate } from '../data/i18n';

const LanguageContext = createContext('en');

export function useLanguageCatalog(language: string) {
  const [, setRevision] = useState(0);
  useEffect(() => {
    let active = true;
    void loadTranslations(language).then(() => { if (active) setRevision(value => value + 1); });
    return () => { active = false; };
  }, [language]);
}

export function TranslationProvider({ language, children }: { language: string; children: ReactNode }) {
  return <LanguageContext.Provider value={language}>{children}</LanguageContext.Provider>;
}

export function T({ text }: { text: string }) {
  return <>{translate(useContext(LanguageContext), text)}</>;
}

export function useSiteTranslation() {
  const language = useContext(LanguageContext);
  return (text: string) => translate(language, text);
}
