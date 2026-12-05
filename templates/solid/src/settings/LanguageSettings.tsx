// The interface's language: one the app speaks (i18n/languages.ts), or the
// device's. Kept in this browser's preferences.
import { NativeSelect } from "../components/ui/native-select.tsx";
import { t } from "../i18n/index.ts";
import { isLanguage, languages } from "../i18n/languages.ts";
import { preferences, setPreference } from "../preferences.ts";
import { Setting } from "./Setting.tsx";

export function LanguageSettings() {
  return (
    <Setting id="setting-language" label={t().language.label} hint={t().language.hint}>
      <NativeSelect
        id="setting-language"
        value={preferences().language}
        options={[
          { value: "system", label: t().language.system },
          // Each language is named in its own language, whatever the one in use.
          ...languages.map((language) => ({
            value: language.id,
            label: language.name,
            lang: language.id,
          })),
        ]}
        onValueChange={(value) => setPreference("language", isLanguage(value) ? value : "system")}
      />
    </Setting>
  );
}
