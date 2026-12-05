// The interface's language: one the app speaks (i18n/languages.ts), or the
// device's. Kept in this browser's preferences.
import { useSyncExternalStore } from "react";

import { NativeSelect, NativeSelectOption } from "../components/ui/native-select.tsx";
import { useI18n } from "../i18n/index.ts";
import { isLanguage, languages } from "../i18n/languages.ts";
import { preferences, setPreference } from "../preferences.ts";
import { Setting } from "./Setting.tsx";

export function LanguageSettings() {
  const { t } = useI18n();
  const choice = useSyncExternalStore(preferences.subscribe, () => preferences.get().language);
  return (
    <Setting id="setting-language" label={t.language.label} hint={t.language.hint}>
      <NativeSelect
        id="setting-language"
        value={choice}
        onChange={(event) => {
          const value = event.target.value;
          setPreference("language", isLanguage(value) ? value : "system");
        }}
      >
        <NativeSelectOption value="system">{t.language.system}</NativeSelectOption>
        {languages.map((language) => (
          // Each language is named in its own language, whatever the one in use.
          <NativeSelectOption key={language.id} value={language.id} lang={language.id}>
            {language.name}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </Setting>
  );
}
