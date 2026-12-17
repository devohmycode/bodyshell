// Appearance: the mode, the font, the themes and the page's veil.
import { Component, computed, signal } from "@angular/core";
import { defaults, openCommands, readInteractions } from "../interactions";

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
      <section data-interactions [attr.aria-label]="t().interactions.title">
        <h3 class="font-semibold">{{ t().interactions.title }}</h3>
        <label>
          {{ t().interactions.density }}
          <select [value]="preferences().interactions.density" (change)="change('density', $any($event.target).value)">
            <option value="standard">{{ t().interactions.standard }}</option>
            <option value="compact">{{ t().interactions.compact }}</option>
            <option value="roomy">{{ t().interactions.roomy }}</option>
          </select>
        </label>
        <label>
          {{ t().interactions.corners }}
          <select [value]="preferences().interactions.corners" (change)="change('corners', $any($event.target).value)">
            <option value="theme">{{ t().interactions.theme }}</option>
            <option value="square">{{ t().interactions.square }}</option>
            <option value="round">{{ t().interactions.round }}</option>
          </select>
        </label>
        <label>
          {{ t().interactions.motion }}
          <select [value]="preferences().interactions.motion" (change)="change('motion', $any($event.target).value)">
            <option value="full">{{ t().interactions.full }}</option>
            <option value="reduced">{{ t().interactions.reduced }}</option>
            <option value="off">{{ t().interactions.off }}</option>
          </select>
        </label>
        <label>
          {{ t().interactions.surface }}
          <select [value]="preferences().interactions.surface" (change)="change('surface', $any($event.target).value)">
            <option value="auto">{{ t().interactions.auto }}</option>
            <option value="opaque">{{ t().interactions.opaque }}</option>
            <option value="tinted">{{ t().interactions.tinted }}</option>
            <option value="glass">{{ t().interactions.glass }}</option>
          </select>
        </label>
        <div class="interaction-preview" [attr.data-shown]="shown()"><div><span>{{ t().interactions.sample }}</span></div></div>
        <div class="interaction-tools">
          <button type="button" (click)="shown.set(!shown())">{{ t().interactions.preview }}</button>
          <button type="button" (click)="openCommands()" aria-keyshortcuts="Control+k Meta+k">{{ t().interactions.commands }}</button>
          <button type="button" (click)="resetInteractions()">{{ t().interactions.reset }}</button>
        </div>
      </section>
    </section>
    <app-visual-effects-settings />
  `,
})
export class AppearanceSettings {
  protected readonly shown = signal(true);
  protected readonly openCommands = openCommands;
  protected change(key: string, value: string) {
    setPreference("interactions", readInteractions({ ...preferences().interactions, [key]: value }));
  }
  protected resetInteractions() {
    setPreference("interactions", defaults);
  }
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
