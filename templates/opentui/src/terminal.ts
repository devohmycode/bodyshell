// What the terminal can do and what the system prefers, read once at launch from the environment. Each function takes
// the environment as an argument so that tests can try every case.

import type { Language } from './i18n/index.ts';
import type { ColorDepth, Mode } from './theme/palette.ts';

// The colour depth and the mode are the theme's, the language the catalogues': what reads the terminal names them too.
export type { ColorDepth, Language, Mode };

/** Where the colour depth was read: NO_COLOR, COLORTERM, WT_SESSION, TERM, or nothing (the 16 colours). */
export type DepthSource = 'NO_COLOR' | 'COLORTERM' | 'WT_SESSION' | 'TERM' | 'default';

type Env = Readonly<Record<string, string | undefined>>;

export interface Environment {
  depth: ColorDepth;
  depthSource: DepthSource;
  /** Whether the terminal takes UTF-8. When it does not, the symbols are ASCII whatever the setting says. */
  unicode: boolean;
  /** BODYSHELL_ASCII=1 asks for ASCII symbols whatever the setting says. */
  asciiForced: boolean;
  /** What the "System" theme gives until the terminal says what its background is (COLORFGBG, else dark). */
  systemTheme: Mode;
  /** What the "System" language gives. */
  systemLanguage: Language;
}

/**
 * NO_COLOR (any value) turns colours off; else truecolor from COLORTERM, or from WT_SESSION (Windows Terminal, which
 * draws 24-bit colours but sets neither COLORTERM nor TERM); else 256 colours from TERM, or the 16 colours.
 */
export function colorDepth(env: Env): { depth: ColorDepth; source: DepthSource } {
  if (env['NO_COLOR'] !== undefined) return { depth: 'none', source: 'NO_COLOR' };
  const colorterm = (env['COLORTERM'] ?? '').toLowerCase();
  if (colorterm === 'truecolor' || colorterm === '24bit') return { depth: 'truecolor', source: 'COLORTERM' };
  if (env['WT_SESSION']) return { depth: 'truecolor', source: 'WT_SESSION' };
  if ((env['TERM'] ?? '').includes('256')) return { depth: '256', source: 'TERM' };
  return { depth: '16', source: 'default' };
}

/**
 * What the renderer is told about the terminal's colours, over the process's own environment. The depth is this
 * app's decision (colorDepth above), and the palette gives each colour in the form that depth takes: a 24-bit value,
 * an index of the 256 or of the 16 colours, or the terminal's own. With this hint OpenTUI writes each one as given.
 * Without it, where its own detection finds neither truecolor nor 256 colours (TERM=xterm, say), it would turn the
 * indexes into 24-bit values.
 */
export const RENDERER_ENVIRONMENT: Readonly<Record<string, string>> = { COLORTERM: 'truecolor' };

const firstSet = (env: Env, names: string[]): string | undefined => names.map((n) => env[n]).find((v) => v !== undefined && v !== '');

/**
 * Whether the terminal takes UTF-8: always on Windows (the console receives UTF-16), else when the locale says
 * UTF-8 (LC_ALL, LC_CTYPE, then LANG). With no locale at all, Unicode is assumed.
 */
export function takesUnicode(env: Env, platform: NodeJS.Platform): boolean {
  if (platform === 'win32') return true;
  const locale = firstSet(env, ['LC_ALL', 'LC_CTYPE', 'LANG']);
  return locale === undefined || /utf-?8/i.test(locale);
}

/**
 * The terminal's background, where it names it: COLORFGBG ("15;0", set by rxvt, Konsole and others) gives its
 * background colour, 7 or 9 to 15 being light. Anything else gives dark. The app asks the terminal itself once it
 * runs (src/shell/app.tsx); this is what "System" follows until it answers, or when it never does.
 */
export function systemTheme(env: Env): Mode {
  const last = (env['COLORFGBG'] ?? '').split(';').pop() ?? '';
  if (!/^\d+$/.test(last)) return 'dark';
  const bg = Number(last);
  return bg === 7 || (bg >= 9 && bg <= 15) ? 'light' : 'dark';
}

/** LC_ALL, LC_MESSAGES then LANG; on Windows without them, the user's language. French or English. */
export function systemLanguage(env: Env, platform: NodeJS.Platform, userLocale?: string): Language {
  const locale = firstSet(env, ['LC_ALL', 'LC_MESSAGES', 'LANG']) ?? (platform === 'win32' ? userLocale : undefined) ?? '';
  return /^fr\b|^fr[_-]/i.test(locale) ? 'fr' : 'en';
}

export function readEnvironment(env: Env = process.env, platform: NodeJS.Platform = process.platform): Environment {
  const { depth, source } = colorDepth(env);
  return {
    depth,
    depthSource: source,
    unicode: takesUnicode(env, platform),
    asciiForced: env['BODYSHELL_ASCII'] === '1',
    systemTheme: systemTheme(env),
    systemLanguage: systemLanguage(env, platform, Intl.DateTimeFormat().resolvedOptions().locale),
  };
}
