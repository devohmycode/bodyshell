// Translations: `t()` gives the messages of the language in use, picked in the
// settings (preferences.ts) or followed from the device. A message is a
// string, or a function when it holds a value: `t().home.intro`,
// `t().themes.seeDark(count)`. `t` is a signal: a template that reads it
// follows a change of language by itself, with no reload. A component gives
// it to its template with `protected readonly t = t;`. To add a language,
// copy fr.ts, translate it, and list it in languages.ts and in `catalogs`
// below.
import { computed, effect, signal } from "@angular/core";

import { preferences } from "../preferences";
import { en } from "./en";
import { fr } from "./fr";
import { type Language, systemLanguage } from "./languages";

export type Messages = typeof en;

const catalogs: Readonly<Record<Language, Messages>> = { en, fr };

const device = signal<Language>(systemLanguage());
globalThis.addEventListener?.("languagechange", () => device.set(systemLanguage()));

/** The language the interface speaks now. */
export const language = computed<Language>(() => {
  const choice = preferences().language;
  return choice === "system" ? device() : choice;
});

/** The messages of the language in use. */
export const t = computed<Messages>(() => catalogs[language()]);

/**
 * Keeps the page's language (`lang` on <html>) up to date, for screen
 * readers, spelling and hyphenation. Called once as the app starts (main.ts).
 */
export function followLanguage(): void {
  effect(() => {
    document.documentElement.lang = language();
  });
}
