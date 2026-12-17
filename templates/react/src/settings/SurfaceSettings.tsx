import { useSyncExternalStore } from "react";
import { useI18n } from "../i18n/index.ts";
import { adjustedOpacity } from "../theme/theme.ts";
import { preferences, setPreference } from "../preferences.ts";
import {
  materials,
  shadows,
  readSurfaceEffects,
  ranges,
  type Material,
  type SurfaceEffects,
} from "../surfaceEffects.ts";
import { followSurfaceLimit, surfaceLimit } from "../surfaceLimit.ts";

export function SurfaceSettings() {
  const {
    t: { surfaces: t },
  } = useI18n();
  const { effectsEnabled, surfaceEffects: selection } = useSyncExternalStore(preferences.subscribe, preferences.get);
  const limit = useSyncExternalStore(followSurfaceLimit, surfaceLimit);
  const adjusted = useSyncExternalStore(adjustedOpacity.subscribe, adjustedOpacity.get);
  const reason = effectsEnabled ? limit : "off";
  const set = (changes: Partial<SurfaceEffects>) =>
    setPreference("surfaceEffects", readSurfaceEffects({ ...selection, ...changes }));
  const choose = (material: Material) =>
    setPreference("surfaceEffects", readSurfaceEffects({ material, shadow: selection.shadow }));
  const material = selection.material;
  const fields =
    material === "glass"
      ? (["opacity", "blur", "grain"] as const)
      : material === "tinted"
        ? (["opacity", "grain"] as const)
        : [];
  return (
    <div className="surface-settings max-w-md">
      <label>
        <input
          id="effects-enabled"
          type="checkbox"
          checked={effectsEnabled}
          onChange={(event) => setPreference("effectsEnabled", event.target.checked)}
        />
        {t.enabled}
      </label>
      {effectsEnabled && (
        <>
          <label>
            {t.material}
            <select id="surface-material" value={material} onChange={(event) => choose(event.target.value as Material)}>
              {materials.map((name) => (
                <option key={name} value={name}>
                  {t[name]}
                </option>
              ))}
            </select>
          </label>
          {fields.map((key) => {
            const [min, max] = key === "blur" ? [8, 40] : ranges[material === "tinted" ? "tinted" : "glass"][key];
            return (
              <label key={key}>
                {t[key]}
                <input
                  id={"surface-" + key}
                  type="range"
                  min={min}
                  max={max}
                  value={selection[key]}
                  onChange={(event) => set({ [key]: Number(event.target.value) })}
                />
                <output>
                  {selection[key]}
                  {key === "blur" ? "px" : "%"}
                </output>
              </label>
            );
          })}
          {material !== "auto" && (
            <label>
              {t.shadow}
              <select
                id="surface-shadow"
                value={selection.shadow}
                onChange={(event) => set({ shadow: event.target.value as SurfaceEffects["shadow"] })}
              >
                {shadows.map((name) => (
                  <option key={name} value={name}>
                    {t[name]}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="surface-preview">
            <div className="surface-example">{t.preview}</div>
          </div>
          {material !== "auto" && (
            <button
              className="justify-self-start text-sm underline"
              type="button"
              onClick={() => setPreference("surfaceEffects", readSurfaceEffects())}
            >
              {t.reset}
            </button>
          )}
        </>
      )}
      {reason ? (
        <p role="status">{t[reason]}</p>
      ) : (
        adjusted !== null && <p role="status">{t.adjusted.replace("{value}", String(adjusted))}</p>
      )}
    </div>
  );
}
