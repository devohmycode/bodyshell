// Appearance: the mode, the font, the themes and the page's veil.
import { Component, computed } from "@angular/core";

import { NativeSelect, type NativeSelectOption } from "../components/ui/native-select";
import { t } from "../i18n/index";
import { fonts, modes, preferences, setPreference } from "../preferences";
import { Setting } from "./setting";
import { ThemesSettings } from "./themes-settings";
import { VisualEffectsSettings } from "./visual-effects-settings";

@Component({
  selector: "app-appearance-settings",
  imports: [NativeSelect, Setting, ThemesSettings, VisualEffectsSettings],
  host: { class: "contents" },
  template: `
    <section id="appearance" class="grid scroll-mt-4 gap-4">
      <h2 class="text-base font-semibold">{{ t().settings.categories.appearance }}</h2>
      <app-setting for="setting-mode" [label]="t().appearance.mode" [hint]="t().appearance.modeHint">
        <app-native-select
          id="setting-mode"
          [value]="preferences().mode"
          [options]="modeOptions()"
          (valueChange)="setMode($event)"
        />
      </app-setting>
      <app-setting for="setting-font" [label]="t().appearance.font" [hint]="t().appearance.fontHint">
        <app-native-select
          id="setting-font"
          [value]="preferences().font"
          [options]="fontOptions()"
          (valueChange)="setFont($event)"
        />
      </app-setting>
      <app-themes-settings />
    </section>
    <app-visual-effects-settings />
  `,
})
export class AppearanceSettings {
  protected readonly t = t;
  protected readonly preferences = preferences;

  protected readonly modeOptions = computed<ReadonlyArray<NativeSelectOption>>(() =>
    modes.map((mode) => ({ value: mode, label: t().modes[mode] })),
  );

  protected readonly fontOptions = computed<ReadonlyArray<NativeSelectOption>>(() =>
    fonts.map((font) => ({
      value: font,
      label: font === "atkinson" ? t().appearance.atkinson : t().appearance.systemFont,
    })),
  );

  protected setMode(value: string): void {
    const mode = modes.find((each) => each === value);
    if (mode !== undefined) setPreference("mode", mode);
  }

  protected setFont(value: string): void {
    const font = fonts.find((each) => each === value);
    if (font !== undefined) setPreference("font", font);
  }
}
