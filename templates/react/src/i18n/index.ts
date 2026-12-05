// Translations: `useI18n()` gives the messages of the language in use, picked
// in the settings (preferences.ts) or followed from the device. A message is a
// string, or a function when it holds a value: `t.home.title`,
// `t.queue.title(count)`. To add a language, copy fr.ts, translate it, and list
// it in languages.ts and in `catalogs` below.
import { useSyncExternalStore } from "react";

import { preferences } from "../preferences.ts";
import { en } from "./en.ts";
import { fr } from "./fr.ts";
import { type Language, type LanguageChoice, systemLanguage } from "./languages.ts";

export type Messages = typeof en;

const catalogs: Readonly<Record<Language, Messages>> = { en, fr };

export const resolveLanguage = (choice: LanguageChoice): Language =>
  choice === "system" ? systemLanguage() : choice;

function followDevice(listener: () => void): () => void {
  globalThis.addEventListener?.("languagechange", listener);
  return () => globalThis.removeEventListener?.("languagechange", listener);
}

/** The messages of the language in use, and that language. */
export function useI18n(): { readonly t: Messages; readonly language: Language } {
  const choice = useSyncExternalStore(preferences.subscribe, () => preferences.get().language);
  const device = useSyncExternalStore(followDevice, systemLanguage);
  const language = choice === "system" ? device : choice;
  return { t: catalogs[language], language };
}

/** The messages outside React (a document title, a notification). */
export const messages = (): Messages => catalogs[resolveLanguage(preferences.get().language)];

// The page's language, for screen readers, spelling and hyphenation.
function tagDocument(): void {
  if (typeof document !== "undefined") document.documentElement.lang = resolveLanguage(preferences.get().language);
}
tagDocument();
preferences.subscribe(tagDocument);
followDevice(tagDocument);
