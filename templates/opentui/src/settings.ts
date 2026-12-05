// The settings kept between launches, in settings.toml of the app's configuration folder. A missing or unreadable
// file gives the defaults, a value the app does not know gives its default, and the file is written beside itself
// first and then moved over, so that a crash never leaves half a file.

import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { APP_DIR, APP_NAME } from './app-info.ts';

export const THEMES = ['system', 'dark', 'light'] as const;
export const LANGUAGES = ['system', 'en', 'fr'] as const;
export const SYMBOL_SETS = ['unicode', 'ascii'] as const;

export type ThemeSetting = (typeof THEMES)[number];
export type LanguageSetting = (typeof LANGUAGES)[number];
export type SymbolSetting = (typeof SYMBOL_SETS)[number];

export interface Settings {
  theme: ThemeSetting;
  language: LanguageSetting;
  symbols: SymbolSetting;
  /** Whether the navigation pane is unfolded. */
  pane: boolean;
}

export const DEFAULTS: Readonly<Settings> = { theme: 'system', language: 'system', symbols: 'unicode', pane: true };

type Env = Readonly<Record<string, string | undefined>>;

/**
 * The app's configuration folder: BODYSHELL_CONFIG_DIR when set (tests use it), else %APPDATA%\<app> on Windows,
 * ~/Library/Application Support/<app> on macOS, $XDG_CONFIG_HOME/<app> or ~/.config/<app> elsewhere.
 */
export function configDir(env: Env = process.env, platform: NodeJS.Platform = process.platform, home: string = homedir()): string {
  const own = env['BODYSHELL_CONFIG_DIR'];
  if (own) return own;
  if (platform === 'win32') return join(env['APPDATA'] || join(home, 'AppData', 'Roaming'), APP_DIR);
  if (platform === 'darwin') return join(home, 'Library', 'Application Support', APP_DIR);
  return join(env['XDG_CONFIG_HOME'] || join(home, '.config'), APP_DIR);
}

export const settingsFile = (dir: string): string => join(dir, 'settings.toml');

function pick<T extends string>(allowed: readonly T[], value: unknown, fallback: T): T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
}

/** The settings a file's text holds, each unknown or missing value replaced by its default. Bun reads TOML itself. */
export function parseSettings(text: string): Settings {
  let data: Record<string, unknown>;
  try {
    data = Bun.TOML.parse(text) as Record<string, unknown>;
  } catch {
    return { ...DEFAULTS };
  }
  return {
    theme: pick(THEMES, data['theme'], DEFAULTS.theme),
    language: pick(LANGUAGES, data['language'], DEFAULTS.language),
    symbols: pick(SYMBOL_SETS, data['symbols'], DEFAULTS.symbols),
    pane: typeof data['pane'] === 'boolean' ? data['pane'] : DEFAULTS.pane,
  };
}

export function loadSettings(file: string): Settings {
  try {
    return parseSettings(readFileSync(file, 'utf8'));
  } catch {
    return { ...DEFAULTS };
  }
}

/** The file's text, with the values each setting takes. */
export function formatSettings(s: Settings): string {
  const line = (key: string, value: string, values: string) => `${`${key} = ${value}`.padEnd(22)}# ${values}`;
  return [
    `# Settings of ${APP_NAME}, written by the app when one changes.`,
    line('theme', `"${s.theme}"`, THEMES.join(', ')),
    line('language', `"${s.language}"`, LANGUAGES.join(', ')),
    line('symbols', `"${s.symbols}"`, SYMBOL_SETS.join(', ')),
    line('pane', String(s.pane), 'whether the navigation pane is unfolded'),
    '',
  ].join('\n');
}

/** Writes the settings beside the file, then moves them over it. Throws when the folder cannot be written. */
export function saveSettings(file: string, s: Settings): void {
  mkdirSync(dirname(file), { recursive: true });
  const temporary = `${file}.${process.pid}.tmp`;
  try {
    writeFileSync(temporary, formatSettings(s));
    renameSync(temporary, file);
  } catch (error) {
    rmSync(temporary, { force: true });
    throw error;
  }
}
