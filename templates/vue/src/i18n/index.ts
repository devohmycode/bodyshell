// Translations. English is the source language: `en.ts` defines every message and its type, and each other
// language must provide the same keys (the compiler checks it). To add a language, copy `fr.ts`, translate
// it, and list it in LANGUAGES and `messages` below.

import { ref, watch } from 'vue'
import { createI18n } from 'vue-i18n'
import en from './en'
import fr from './fr'

export type MessageSchema = typeof en

declare module 'vue-i18n' {
  // Gives `t()` completion and checking of message keys.
  export interface DefineLocaleMessage extends MessageSchema {}
}

/** The languages of the app, each named in its own language. */
export const LANGUAGES = [
  { value: 'en', label: 'English' },
  { value: 'fr', label: 'Français' },
] as const

export type Language = (typeof LANGUAGES)[number]['value']
export type LanguagePreference = Language | 'system'

const STORAGE_KEY = 'bodyshell-ui.language'

function isLanguage(value: unknown): value is Language {
  return LANGUAGES.some((language) => language.value === value)
}

/** The first language of the device that the app speaks, else English. */
export function systemLanguage(): Language {
  for (const tag of navigator.languages ?? [navigator.language]) {
    const base = tag.toLowerCase().split('-')[0]
    if (isLanguage(base)) return base
  }
  return 'en'
}

function savedPreference(): LanguagePreference {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'system' || isLanguage(saved)) return saved
  } catch {
    // Storage can be off (private window, blocked site data): follow the device.
  }
  return 'system'
}

const percent = { percent: { style: 'percent', maximumFractionDigits: 0 } } as const

export const i18n = createI18n<[MessageSchema], Language, false>({
  legacy: false,
  locale: 'en',
  fallbackLocale: 'en',
  messages: { en, fr },
  numberFormats: { en: percent, fr: percent },
  // "1 file | {n} files": French uses the singular for 0 and 1, English only for 1.
  pluralRules: {
    fr: (choice, choicesLength) => (choicesLength === 2 ? (choice > 1 ? 1 : 0) : Math.min(choice, choicesLength - 1)),
  },
})

/** The language chosen in the settings; "system" follows the device. */
export const languagePreference = ref<LanguagePreference>(savedPreference())

function apply() {
  const language = languagePreference.value === 'system' ? systemLanguage() : languagePreference.value
  i18n.global.locale.value = language
  document.documentElement.lang = language
}

watch(
  languagePreference,
  (preference) => {
    apply()
    try {
      localStorage.setItem(STORAGE_KEY, preference)
    } catch {
      // The choice still holds until the app closes.
    }
  },
  { immediate: true },
)

window.addEventListener('languagechange', () => {
  if (languagePreference.value === 'system') apply()
})
