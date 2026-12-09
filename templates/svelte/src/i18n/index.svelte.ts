// Translations. English is the source language: `en.ts` defines every message and its type, and each other
// language must provide the same keys (the compiler checks it). To add a language, copy `fr.ts`, translate
// it, and list it in LANGUAGES and `catalogs` below.
//
// `t('section.key', { name: value })` gives a message in the current language. A message "one | many" picks
// its form by the count `n`: `t('appearance.fontsListed', { n: 3 })`. Components that call `t()` follow a
// change of language by themselves.

import en from './en'
import fr from './fr'

export type MessageSchema = typeof en

/** Every message key, as a dotted path: "appearance.theme". */
export type MessageKey = Leaves<MessageSchema>

type Leaves<T, Prefix extends string = ''> = {
  [K in keyof T & string]: T[K] extends string ? `${Prefix}${K}` : Leaves<T[K], `${Prefix}${K}.`>
}[keyof T & string]

/** Values put into a message: `{name}` takes `name`, and `n` also picks the form of a "one | many" message. */
export type MessageValues = Record<string, string | number>

/** The languages of the app, each named in its own language. */
export const LANGUAGES = [
  { value: 'en', label: 'English' },
  { value: 'fr', label: 'Français' },
] as const

export type Language = (typeof LANGUAGES)[number]['value']
export type LanguagePreference = Language | 'system'

const catalogs: Record<Language, MessageSchema> = { en, fr }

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

const languageState = $state({
  /** The language chosen in the settings; "system" follows the device. */
  preference: savedPreference(),
  device: systemLanguage(),
})

/** The language chosen in the settings; "system" follows the device. */
export function languagePreference(): LanguagePreference {
  return languageState.preference
}

export function setLanguagePreference(preference: LanguagePreference) {
  languageState.preference = preference
  try {
    localStorage.setItem(STORAGE_KEY, preference)
  } catch {
    // The choice still holds until the app closes.
  }
  apply()
}

/** The language the interface speaks now. */
export function currentLanguage(): Language {
  return languageState.preference === 'system' ? languageState.device : languageState.preference
}

function apply() {
  document.documentElement.lang = currentLanguage()
}

apply()
window.addEventListener('languagechange', () => {
  languageState.device = systemLanguage()
  apply()
})

function lookup(catalog: MessageSchema, key: string): string | undefined {
  let node: unknown = catalog
  for (const part of key.split('.')) {
    if (typeof node !== 'object' || node === null) return undefined
    node = (node as Record<string, unknown>)[part]
  }
  return typeof node === 'string' ? node : undefined
}

// "{n} file | {n} files": the plural rules of the language pick the form (French uses the singular for 0 and 1).
function pickForm(text: string, values: MessageValues | undefined, language: Language): string {
  const forms = text.split(/\s\|\s/)
  if (forms.length < 2) return text
  const count = Number(values?.n ?? values?.count ?? 0)
  const index = new Intl.PluralRules(language).select(count) === 'one' ? 0 : 1
  return forms[Math.min(index, forms.length - 1)] ?? text
}

function fill(text: string, values: MessageValues | undefined): string {
  return text.replace(
    /\{(?:'([^']*)'|(\w+))\}/g,
    (whole, literal: string | undefined, name: string | undefined) => {
      if (literal !== undefined) return literal
      const value = name === undefined ? undefined : values?.[name]
      return value === undefined ? whole : String(value)
    },
  )
}

/** A message in the current language, with its values put in. */
export function t(key: MessageKey, values?: MessageValues): string {
  const language = currentLanguage()
  const text = lookup(catalogs[language], key) ?? lookup(en, key) ?? key
  return fill(pickForm(text, values, language), values)
}

/**
 * A message cut around one of its values, for markup in its place: `tSplit('gallery.lead', 'folder')` gives
 * the text before `{folder}` and the text after it.
 */
export function tSplit(key: MessageKey, name: string, values?: MessageValues): [string, string] {
  const marker = '\u0000'
  const [before = '', after = ''] = t(key, { ...values, [name]: marker }).split(marker)
  return [before, after]
}

/** A share as a percentage in the current language: 0.62 gives "62%" or "62 %". */
export function formatPercent(share: number): string {
  return new Intl.NumberFormat(currentLanguage(), {
    style: 'percent',
    maximumFractionDigits: 0,
  }).format(share)
}

/** A number in the current language: 0.5 gives "0.5" or "0,5". */
export function formatNumber(value: number): string {
  return new Intl.NumberFormat(currentLanguage()).format(value)
}
