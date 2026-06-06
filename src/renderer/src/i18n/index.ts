// src/renderer/src/i18n/index.ts
import React, { createContext, useContext, useState, useCallback } from 'react'
import { ar } from './ar'
import { fr } from './fr'

export type Language = 'ar' | 'fr'
export type Translations = typeof ar

const translations: Record<Language, Translations> = { ar, fr }

interface LanguageContextType {
  lang: Language
  t: (key: keyof Translations) => string
  setLang: (lang: Language) => void
  dir: 'rtl' | 'ltr'
}

const LanguageContext = createContext<LanguageContextType>({
  lang: 'ar',
  t: (key) => ar[key],
  setLang: () => {},
  dir: 'rtl',
})

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const saved = (localStorage.getItem('app_lang') as Language) || 'ar'
  const [lang, setLangState] = useState<Language>(saved)

  const setLang = useCallback((newLang: Language) => {
    setLangState(newLang)
    localStorage.setItem('app_lang', newLang)
  }, [])

  const t = useCallback(
    (key: keyof Translations): string => {
      return translations[lang][key] ?? translations['ar'][key] ?? String(key)
    },
    [lang]
  )

  const dir: 'rtl' | 'ltr' = lang === 'ar' ? 'rtl' : 'ltr'

  return React.createElement(
    LanguageContext.Provider,
    { value: { lang, t, setLang, dir } },
    children
  )
}

export function useLanguage() {
  return useContext(LanguageContext)
}
