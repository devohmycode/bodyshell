// The text that names each value of a setting or of the terminal, and the language a setting gives. "System" follows
// the device (src/terminal.ts).

import type { LanguageSetting } from '../settings.js';
import type { ColorDepth, Mode } from '../theme/palette.js';
import type { Language, MessageKey } from './index.js';

// The name of each value, written out so that every key in use appears in the code (test/i18n.test.tsx looks for it).
export const LANGUAGE_NAME: Readonly<Record<Language, MessageKey>> = { en: 'language.en', fr: 'language.fr' };
export const MODE_NAME: Readonly<Record<Mode, MessageKey>> = { dark: 'mode.dark', light: 'mode.light' };
export const DEPTH_NAME: Readonly<Record<ColorDepth, MessageKey>> = {
  truecolor: 'depth.truecolor',
  '256': 'depth.256',
  '16': 'depth.16',
  none: 'depth.none',
};

/** The language a setting gives on this device. */
export function resolveLanguage(setting: LanguageSetting, system: Language): Language {
  return setting === 'system' ? system : setting;
}
