// The texts of the current language. English is the default; "System" follows the device (src/terminal.ts).

import type { LanguageSetting } from '../settings.ts';
import type { ColorDepth, Language, Mode } from '../terminal.ts';
import { en, type MessageKey, type Messages } from './en.ts';
import { fr } from './fr.ts';

export type { MessageKey, Messages };

export const CATALOGS: Readonly<Record<Language, Messages>> = { en, fr };

// The name of each value, written out so that every key in use appears in the code (test/i18n.test.tsx looks for it).
export const LANGUAGE_NAME: Readonly<Record<Language, MessageKey>> = { en: 'language.en', fr: 'language.fr' };
export const MODE_NAME: Readonly<Record<Mode, MessageKey>> = { dark: 'mode.dark', light: 'mode.light' };
export const DEPTH_NAME: Readonly<Record<ColorDepth, MessageKey>> = {
  truecolor: 'depth.truecolor',
  '256': 'depth.256',
  '16': 'depth.16',
  none: 'depth.none',
};

export type Translate = (key: MessageKey, values?: Readonly<Record<string, string | number>>) => string;

/** The language a setting gives on this device. */
export function resolveLanguage(setting: LanguageSetting, system: Language): Language {
  return setting === 'system' ? system : setting;
}

/** The text of a key in a language, its `{placeholders}` filled from `values`. */
export function translator(language: Language): Translate {
  const messages = CATALOGS[language];
  return (key, values) => {
    const text = messages[key] ?? en[key];
    if (!values) return text;
    return text.replace(/\{(\w+)\}/g, (all, name: string) => (name in values ? String(values[name]) : all));
  };
}
