// The texts of a language: the catalogues, and the function that gives the text of a key. English is the default.

import { en, type MessageKey, type Messages } from './en.js';
import { fr } from './fr.js';

export type { MessageKey, Messages };

/** The languages the catalogues are written in. */
export type Language = 'en' | 'fr';

export const CATALOGS: Readonly<Record<Language, Messages>> = { en, fr };

export type Translate = (key: MessageKey, values?: Readonly<Record<string, string | number>>) => string;

/** The text of a key in a language, its `{placeholders}` filled from `values`. */
export function translator(language: Language): Translate {
  const messages = CATALOGS[language];
  return (key, values) => {
    // (Typed as a text, so that catalogues that hold none yet still compile.)
    const text: string = messages[key] ?? en[key];
    if (!values) return text;
    return text.replace(/\{(\w+)\}/g, (all, name: string) => (name in values ? String(values[name]) : all));
  };
}
