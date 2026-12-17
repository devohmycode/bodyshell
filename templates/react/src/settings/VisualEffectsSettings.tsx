// The page's wash, kept by this browser (visualEffects.ts): off by default,
// then a blur, a strength, a grain and a blend, with a colour or an image.
import { useSyncExternalStore } from "react";

import { Button } from "../components/ui/button.tsx";
import { NativeSelect, NativeSelectOption } from "../components/ui/native-select.tsx";
import { useI18n } from "../i18n/index.ts";
import { preferences, setPreference } from "../preferences.ts";
import { blendModes, BUILTIN_WASH, defaultVisualEffects, type VisualEffects } from "../visualEffects.ts";
// @bodyshell:if styles
import { SurfaceSettings } from "./SurfaceSettings.tsx";
// @bodyshell:end

const MAX_IMAGE_BYTES = 1_500_000;

function Amount({
  id,
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  readonly id: string;
  readonly label: string;
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly onChange: (value: number) => void;
}) {
  return (
    <div className="grid gap-1 text-sm">
      <label htmlFor={id} className="flex items-baseline justify-between gap-3 font-medium">
        {label}
        <span className="text-xs text-muted-foreground tabular-nums">{value}</span>
      </label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="accent-primary"
      />
    </div>
  );
}

/** Reads one image the user chose, or says why it cannot be the wash. */
function readImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error("not-image"));
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      reject(new Error("too-large"));
      return;
    }
    const reader = new FileReader();
    reader.addEventListener("load", () => resolve(String(reader.result)), { once: true });
    reader.addEventListener("error", () => reject(reader.error ?? new Error("failed")), {
      once: true,
    });
    reader.readAsDataURL(file);
  });
}

export function VisualEffectsSettings() {
  const { t } = useI18n();
  const effects = useSyncExternalStore(preferences.subscribe, () => preferences.get().visualEffects);
  const enabled = useSyncExternalStore(preferences.subscribe, () => preferences.get().effectsEnabled);
  // @bodyshell:if agents
  const promptFrost = useSyncExternalStore(preferences.subscribe, () => preferences.get().promptFrost);
  // @bodyshell:end
  const set = (changes: Partial<VisualEffects>) => setPreference("visualEffects", { ...effects, ...changes });

  return (
    <section id="visual-effects" className="grid scroll-mt-4 gap-4">
      <h2 className="text-base font-semibold">{t.effects.title}</h2>
      {/* @bodyshell:if styles */}
      <SurfaceSettings />
      {/* @bodyshell:end */}
      {enabled && (
        <div className="grid gap-3">
          <label htmlFor="setting-visual-effects" className="flex items-center gap-2 text-sm font-medium">
            <input
              id="setting-visual-effects"
              type="checkbox"
              className="size-4 accent-primary"
              checked={effects.enabled}
              onChange={(event) => set({ enabled: event.target.checked })}
            />
            {t.effects.enable}
          </label>
          <p className="text-xs text-muted-foreground">{t.effects.hint}</p>
          {effects.enabled ? (
            <div className="grid max-w-md gap-3">
              <Amount
                id="setting-wash-blur"
                label={t.effects.blur}
                value={effects.blur}
                min={0}
                max={128}
                step={1}
                onChange={(blur) => set({ blur })}
              />
              <Amount
                id="setting-wash-opacity"
                label={t.effects.opacity}
                value={effects.opacity}
                min={0}
                max={50}
                step={1}
                onChange={(opacity) => set({ opacity })}
              />
              <Amount
                id="setting-wash-contrast"
                label={t.effects.contrast}
                value={effects.contrast}
                min={50}
                max={200}
                step={1}
                onChange={(contrast) => set({ contrast })}
              />
              <Amount
                id="setting-wash-brightness"
                label={t.effects.brightness}
                value={effects.brightness}
                min={50}
                max={200}
                step={1}
                onChange={(brightness) => set({ brightness })}
              />
              <Amount
                id="setting-wash-grain"
                label={t.effects.grain}
                value={effects.grain}
                min={0}
                max={20}
                step={1}
                onChange={(grain) => set({ grain })}
              />
              <Amount
                id="setting-wash-grain-scale"
                label={t.effects.grainScale}
                value={effects.grainScale}
                min={0.2}
                max={2}
                step={0.1}
                onChange={(grainScale) => set({ grainScale })}
              />
              <div className="grid gap-1.5 sm:grid-cols-[8rem_1fr] sm:items-center">
                <label htmlFor="setting-wash-blend" className="text-sm font-medium">
                  {t.effects.blend}
                </label>
                <NativeSelect
                  id="setting-wash-blend"
                  value={effects.blend}
                  onChange={(event) => set({ blend: event.target.value as VisualEffects["blend"] })}
                >
                  {blendModes.map((mode) => (
                    <NativeSelectOption key={mode} value={mode}>
                      {t.effects.blends[mode]}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="text-sm font-medium" htmlFor="setting-wash-colour">
                  {t.effects.colour}
                </label>
                <input
                  id="setting-wash-colour"
                  type="color"
                  value={effects.source.startsWith("#") ? effects.source : BUILTIN_WASH}
                  onChange={(event) => set({ source: event.target.value })}
                  className="size-8 cursor-pointer rounded-md border border-input bg-transparent"
                />
                <label className="inline-flex h-8 cursor-pointer items-center rounded-lg border border-input px-2.5 text-sm">
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    className="sr-only"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      event.target.value = "";
                      if (file === undefined) return;
                      readImage(file).then(
                        (source) => set({ source }),
                        () => set({ source: effects.source }),
                      );
                    }}
                  />
                  {t.effects.image}
                </label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setPreference("visualEffects", defaultVisualEffects)}
                >
                  {t.effects.reset}
                </Button>
              </div>
            </div>
          ) : null}
          {/* @bodyshell:if agents */}
          <label htmlFor="setting-prompt-frost" className="flex items-center gap-2 text-sm font-medium">
            <input
              id="setting-prompt-frost"
              type="checkbox"
              className="size-4 accent-primary"
              checked={promptFrost}
              onChange={(event) => setPreference("promptFrost", event.target.checked)}
            />
            {t.effects.frost}
          </label>
          <p className="text-xs text-muted-foreground">{t.effects.frostHint}</p>
          {/* @bodyshell:end */}
        </div>
      )}
    </section>
  );
}
