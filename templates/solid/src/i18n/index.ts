// Translations: `t()` gives the messages of the language in use, picked in the
// settings (preferences.ts) or followed from the device. A message is a
// string, or a function when it holds a value: `t().home.intro`,
// `t().themes.seeDark(count)`. Read inside JSX or an effect, a message follows
// a change of language by itself. To add a language, copy fr.ts, translate
// it, and list it in languages.ts and in `catalogs` below.
import { createEffect, createRoot, createSignal } from "solid-js";

import { preferences } from "../preferences.ts";
import { en } from "./en.ts";
import { fr } from "./fr.ts";
import { type Language, systemLanguage } from "./languages.ts";

export type Messages = typeof en;

const catalogs: Readonly<Record<Language, Messages>> = { en, fr };

const [device, setDevice] = createSignal<Language>(systemLanguage());
globalThis.addEventListener?.("languagechange", () => setDevice(systemLanguage()));

/** The language the interface speaks now. */
export function language(): Language {
  const choice = preferences().language;
  return choice === "system" ? device() : choice;
}

/** The messages of the language in use. */
export const t = (): Messages => catalogs[language()];

// The page's language, for screen readers, spelling and hyphenation.
if (typeof document !== "undefined") {
  createRoot(() => {
    createEffect(() => {
      document.documentElement.lang = language();
    });
  });
}
