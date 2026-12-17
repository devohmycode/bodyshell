// Appearance: the mode, the font, the themes and the page's veil.
import { NativeSelect } from "../components/ui/native-select.tsx";
import { createSignal } from "solid-js";
import { defaults, openCommands, readInteractions } from "../interactions.ts";
import { t } from "../i18n/index.ts";
import { type Font, fonts, type Mode, modes, preferences, setPreference } from "../preferences.ts";
import { Setting } from "./Setting.tsx";
import { ThemesSettings } from "./ThemesSettings.tsx";
import { VisualEffectsSettings } from "./VisualEffectsSettings.tsx";

export function AppearanceSettings() {
  const [shown, setShown] = createSignal(true);
  function change(key: string, value: string) {
    setPreference(
      "interactions",
      readInteractions({ ...preferences().interactions, [key]: value }),
    );
  }
  function resetInteractions() {
    setPreference("interactions", defaults);
  }
  return (
    <>
      <section id="appearance" class="grid scroll-mt-4 gap-4">
        <h2 class="text-base font-semibold">{t().settings.categories.appearance}</h2>
        <Setting id="setting-mode" label={t().appearance.mode} hint={t().appearance.modeHint}>
          <NativeSelect
            id="setting-mode"
            value={preferences().mode}
            options={modes.map((mode) => ({ value: mode, label: t().modes[mode] }))}
            onValueChange={(value) => setPreference("mode", value as Mode)}
          />
        </Setting>
        <Setting id="setting-font" label={t().appearance.font} hint={t().appearance.fontHint}>
          <NativeSelect
            id="setting-font"
            value={preferences().font}
            options={fonts.map((font) => ({
              value: font,
              label: font === "atkinson" ? t().appearance.atkinson : t().appearance.systemFont,
            }))}
            onValueChange={(value) => setPreference("font", value as Font)}
          />
        </Setting>
        <ThemesSettings />
        <section data-interactions aria-label={t().interactions.title}>
          <h3 class="font-semibold">{t().interactions.title}</h3>
          <label>
            {t().interactions.density}
            <select
              value={preferences().interactions.density}
              onChange={(event) => change("density", event.currentTarget.value)}
            >
              <option value="standard">{t().interactions.standard}</option>
              <option value="compact">{t().interactions.compact}</option>
              <option value="roomy">{t().interactions.roomy}</option>
            </select>
          </label>
          <label>
            {t().interactions.corners}
            <select
              value={preferences().interactions.corners}
              onChange={(event) => change("corners", event.currentTarget.value)}
            >
              <option value="theme">{t().interactions.theme}</option>
              <option value="square">{t().interactions.square}</option>
              <option value="round">{t().interactions.round}</option>
            </select>
          </label>
          <label>
            {t().interactions.motion}
            <select
              value={preferences().interactions.motion}
              onChange={(event) => change("motion", event.currentTarget.value)}
            >
              <option value="full">{t().interactions.full}</option>
              <option value="reduced">{t().interactions.reduced}</option>
              <option value="off">{t().interactions.off}</option>
            </select>
          </label>
          <label>
            {t().interactions.surface}
            <select
              value={preferences().interactions.surface}
              onChange={(event) => change("surface", event.currentTarget.value)}
            >
              <option value="auto">{t().interactions.auto}</option>
              <option value="opaque">{t().interactions.opaque}</option>
              <option value="tinted">{t().interactions.tinted}</option>
              <option value="glass">{t().interactions.glass}</option>
            </select>
          </label>
          <div class="interaction-preview" data-shown={String(shown())}>
            <div>
              <span>{t().interactions.sample}</span>
            </div>
          </div>
          <div class="interaction-tools">
            <button type="button" onClick={() => setShown(!shown())}>
              {t().interactions.preview}
            </button>
            <button
              type="button"
              onClick={() => openCommands()}
              aria-keyshortcuts="Control+k Meta+k"
            >
              {t().interactions.commands}
            </button>
            <button type="button" onClick={() => resetInteractions()}>
              {t().interactions.reset}
            </button>
          </div>
        </section>
      </section>
      <VisualEffectsSettings />
    </>
  );
}
