'use client';

import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { en } from '@/locales/en';
import { mr } from '@/locales/mr';
import { hi } from '@/locales/hi';

export type Language = 'en' | 'mr' | 'hi';

type Dictionaries = Record<Language, Record<string, string>>;

const dictionaries: Dictionaries = {
  en,
  mr,
  hi,
};

type LanguageContextType = {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string, fallback?: string) => string;
};

const LanguageContext = createContext<LanguageContextType>({
  language: 'en',
  setLanguage: () => {},
  t: (key: string, fallback?: string) => fallback ?? key,
});

export function useLanguage() {
  return useContext(LanguageContext);
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>('en');
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('portal_language') as Language;
    if (saved === 'en' || saved === 'mr' || saved === 'hi') {
      setLanguageState(saved);
    }
    setIsInitialized(true);
  }, []);

  const setLanguage = useCallback((newLang: Language) => {
    setLanguageState(newLang);
    localStorage.setItem('portal_language', newLang);
  }, []);

  const t = useCallback(
    (key: string, fallback?: string): string => {
      const dict = dictionaries[language] ?? dictionaries.en;
      return dict[key] ?? fallback ?? key;
    },
    [language]
  );

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}
