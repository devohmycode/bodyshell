// The interface's language: one the app speaks (i18n/languages.ts), or the
// device's. Kept in this browser's preferences.
import { Component, computed } from "@angular/core";

import { NativeSelect, type NativeSelectOption } from "../components/ui/native-select";
import { t } from "../i18n/index";
import { isLanguage, languages } from "../i18n/languages";
import { preferences, setPreference } from "../preferences";
import { Setting } from "./setting";

@Component({
  selector: "app-language-settings",
  imports: [NativeSelect, Setting],
  host: { class: "contents" },
  template: `
    <app-setting for="setting-language" [label]="t().language.label" [hint]="t().language.hint">
      <app-native-select
        id="setting-language"
        [value]="language()"
        [options]="options()"
        (valueChange)="choose($event)"
      />
    </app-setting>
  `,
})
export class LanguageSettings {
  protected readonly t = t;
  protected readonly language = computed(() => preferences().language);

  protected readonly options = computed<ReadonlyArray<NativeSelectOption>>(() => [
    { value: "system", label: t().language.system },
    // Each language is named in its own language, whatever the one in use.
    ...languages.map((language) => ({
      value: language.id,
      label: language.name,
      lang: language.id,
    })),
  ]);

  protected choose(value: string): void {
    setPreference("language", isLanguage(value) ? value : "system");
  }
}
