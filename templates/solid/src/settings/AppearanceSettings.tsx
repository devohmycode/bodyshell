// Appearance: the mode, the font, the themes and the page's veil.
import { NativeSelect } from "../components/ui/native-select.tsx";
import { t } from "../i18n/index.ts";
import { type Font, fonts, type Mode, modes, preferences, setPreference } from "../preferences.ts";
import { Setting } from "./Setting.tsx";
import { ThemesSettings } from "./ThemesSettings.tsx";
import { VisualEffectsSettings } from "./VisualEffectsSettings.tsx";

export function AppearanceSettings() {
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
      </section>
      <VisualEffectsSettings />
    </>
  );
}
