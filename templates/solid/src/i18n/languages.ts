// The languages of the app, each named in its own language. English is the
// reference (en.ts); fr.ts must give the same messages, which the compiler
// and scripts/check-messages.mjs check.

export const languages = [
  { id: "en", name: "English" },
  { id: "fr", name: "Français" },
] as const;

export type Language = (typeof languages)[number]["id"];

/** A language, or "system" to follow the device. */
export type LanguageChoice = Language | "system";

export function isLanguage(value: unknown): value is Language {
  return languages.some((language) => language.id === value);
}

/** The first language of the device that the app speaks, else English. */
export function systemLanguage(): Language {
  for (const tag of globalThis.navigator?.languages ?? []) {
    const base = tag.toLowerCase().split("-")[0];
    if (isLanguage(base)) return base;
  }
  return "en";
}
