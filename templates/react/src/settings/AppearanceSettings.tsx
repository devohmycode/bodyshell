// Appearance: the mode, the font, the window's material and its tint (in the
// desktop app on Windows 11), the themes and the page's wash.
import { useSyncExternalStore } from "react";

import { Button } from "../components/ui/button.tsx";
import { ColorPicker } from "../components/ui/color-picker.tsx";
import { NativeSelect, NativeSelectOption } from "../components/ui/native-select.tsx";
import { hasMaterials } from "../desktop.ts";
import { useI18n } from "../i18n/index.ts";
import { motionModes, readMotion } from "../motion.ts";
import {
  type Font,
  fonts,
  type Mode,
  modes,
  preferences,
  setPreference,
  type WindowMaterial,
  windowMaterials,
} from "../preferences.ts";
import { themeTint } from "../theme/theme.ts";
import { Setting } from "./Setting.tsx";
import { ThemesSettings } from "./ThemesSettings.tsx";
// @bodyshell:if styles
import { ComponentStyleEditor } from "./ComponentStyleEditor.tsx";
// @bodyshell:end
import { VisualEffectsSettings } from "./VisualEffectsSettings.tsx";

export function AppearanceSettings() {
  const { t } = useI18n();
  const preferred = useSyncExternalStore(preferences.subscribe, preferences.get);
  return (
    <>
      <section id="appearance" className="grid scroll-mt-4 gap-4">
        <h2 className="text-base font-semibold">{t.settings.categories.appearance}</h2>
        <Setting id="setting-mode" label={t.appearance.mode} hint={t.appearance.modeHint}>
          <NativeSelect
            id="setting-mode"
            value={preferred.mode}
            onChange={(event) => setPreference("mode", event.target.value as Mode)}
          >
            {modes.map((mode) => (
              <NativeSelectOption key={mode} value={mode}>
                {t.modes[mode]}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Setting>
        <Setting id="setting-motion" label={t.appearance.motion} hint={t.appearance.motionHint}>
          <NativeSelect
            id="setting-motion"
            value={preferred.motion}
            onChange={(event) => setPreference("motion", readMotion(event.target.value))}
          >
            {motionModes.map((mode) => (
              <NativeSelectOption key={mode} value={mode}>
                {t.appearance.motionModes[mode]}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Setting>
        <Setting id="setting-font" label={t.appearance.font} hint={t.appearance.fontHint}>
          <NativeSelect
            id="setting-font"
            value={preferred.font}
            onChange={(event) => setPreference("font", event.target.value as Font)}
          >
            {fonts.map((font) => (
              <NativeSelectOption key={font} value={font}>
                {font === "atkinson" ? "Atkinson Hyperlegible" : t.appearance.systemFont}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Setting>
        {hasMaterials() ? (
          <Setting id="setting-window-material" label={t.appearance.material} hint={t.appearance.materialHint}>
            <NativeSelect
              id="setting-window-material"
              value={preferred.windowMaterial}
              onChange={(event) => setPreference("windowMaterial", event.target.value as WindowMaterial)}
            >
              {windowMaterials.map((material) => (
                <NativeSelectOption key={material} value={material}>
                  {t.appearance.materials[material]}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Setting>
        ) : null}
        {hasMaterials() && preferred.windowMaterial !== "none" ? (
          <Setting id="setting-window-tint" label={t.appearance.tint} hint={t.appearance.tintHint}>
            <div className="flex flex-wrap items-center gap-2">
              <ColorPicker
                label={t.appearance.tint}
                labels={t.ui.colorPicker}
                value={preferred.windowTint ?? themeTint()}
                onValueChange={(value) => setPreference("windowTint", value)}
                alpha
                align="start"
              >
                {preferred.windowTint === null ? t.appearance.themeTint : preferred.windowTint}
              </ColorPicker>
              {preferred.windowTint === null ? null : (
                <Button type="button" variant="ghost" size="sm" onClick={() => setPreference("windowTint", null)}>
                  {t.appearance.resetTint}
                </Button>
              )}
            </div>
          </Setting>
        ) : null}
        <ThemesSettings />
        {/* @bodyshell:if styles */}
        <ComponentStyleEditor />
        {/* @bodyshell:end */}
      </section>
      <VisualEffectsSettings />
    </>
  );
}
