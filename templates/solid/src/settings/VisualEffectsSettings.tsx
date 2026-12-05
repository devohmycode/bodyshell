// The page's wash, kept by this browser (visualEffects.ts): off by default,
// then a blur, a strength, a grain and a blend, with a colour or an image.
import { createSignal, Show } from "solid-js";

import { Button } from "../components/ui/button.tsx";
import { NativeSelect } from "../components/ui/native-select.tsx";
import { t } from "../i18n/index.ts";
import { preferences, setPreference } from "../preferences.ts";
import {
  blendModes,
  BUILTIN_WASH,
  defaultVisualEffects,
  type VisualEffects,
} from "../visualEffects.ts";

const MAX_IMAGE_BYTES = 1_500_000;

function Amount(props: {
  readonly id: string;
  readonly label: string;
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly onChange: (value: number) => void;
}) {
  return (
    <div class="grid gap-1 text-sm">
      <label for={props.id} class="flex items-baseline justify-between gap-3 font-medium">
        {props.label}
        <span class="text-xs text-muted-foreground tabular-nums">{props.value}</span>
      </label>
      <input
        id={props.id}
        type="range"
        min={props.min}
        max={props.max}
        step={props.step}
        value={props.value}
        onInput={(event) => props.onChange(Number(event.currentTarget.value))}
        class="accent-primary"
      />
    </div>
  );
}

/** Reads one image the user chose, or says why it cannot be the wash. */
function readImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!/^image\/(?:png|jpeg|webp|gif)$/.test(file.type)) {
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
  const effects = () => preferences().visualEffects;
  const [rejected, setRejected] = createSignal(false);
  const set = (changes: Partial<VisualEffects>) =>
    setPreference("visualEffects", { ...effects(), ...changes });

  return (
    <section id="visual-effects" class="grid scroll-mt-4 gap-4">
      <h2 class="text-base font-semibold">{t().effects.title}</h2>
      <label for="setting-visual-effects" class="flex items-center gap-2 text-sm font-medium">
        <input
          id="setting-visual-effects"
          type="checkbox"
          class="size-4 accent-primary"
          checked={effects().enabled}
          onChange={(event) => set({ enabled: event.currentTarget.checked })}
        />
        {t().effects.enable}
      </label>
      <p class="text-xs text-muted-foreground">{t().effects.hint}</p>
      <Show when={effects().enabled}>
        <div class="grid max-w-md gap-3">
          <Amount
            id="setting-wash-blur"
            label={t().effects.blur}
            value={effects().blur}
            min={0}
            max={128}
            step={1}
            onChange={(blur) => set({ blur })}
          />
          <Amount
            id="setting-wash-opacity"
            label={t().effects.opacity}
            value={effects().opacity}
            min={0}
            max={50}
            step={1}
            onChange={(opacity) => set({ opacity })}
          />
          <Amount
            id="setting-wash-contrast"
            label={t().effects.contrast}
            value={effects().contrast}
            min={50}
            max={200}
            step={1}
            onChange={(contrast) => set({ contrast })}
          />
          <Amount
            id="setting-wash-brightness"
            label={t().effects.brightness}
            value={effects().brightness}
            min={50}
            max={200}
            step={1}
            onChange={(brightness) => set({ brightness })}
          />
          <Amount
            id="setting-wash-grain"
            label={t().effects.grain}
            value={effects().grain}
            min={0}
            max={20}
            step={1}
            onChange={(grain) => set({ grain })}
          />
          <Amount
            id="setting-wash-grain-scale"
            label={t().effects.grainScale}
            value={effects().grainScale}
            min={0.2}
            max={2}
            step={0.1}
            onChange={(grainScale) => set({ grainScale })}
          />
          <div class="grid gap-1.5 sm:grid-cols-[8rem_1fr] sm:items-center">
            <label for="setting-wash-blend" class="text-sm font-medium">
              {t().effects.blend}
            </label>
            <NativeSelect
              id="setting-wash-blend"
              value={effects().blend}
              options={blendModes.map((mode) => ({ value: mode, label: t().effects.blends[mode] }))}
              onValueChange={(value) => set({ blend: value as VisualEffects["blend"] })}
            />
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <label class="text-sm font-medium" for="setting-wash-colour">
              {t().effects.colour}
            </label>
            <input
              id="setting-wash-colour"
              type="color"
              value={effects().source.startsWith("#") ? effects().source : BUILTIN_WASH}
              onInput={(event) => set({ source: event.currentTarget.value })}
              class="size-8 cursor-pointer rounded-md border border-input bg-transparent"
            />
            <label class="inline-flex h-8 cursor-pointer items-center rounded-lg border border-input px-2.5 text-sm has-focus-visible:ring-3 has-focus-visible:ring-ring/50">
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                class="sr-only"
                onChange={(event) => {
                  const input = event.currentTarget;
                  const file = input.files?.[0];
                  input.value = "";
                  if (file === undefined) return;
                  readImage(file).then(
                    (source) => {
                      setRejected(false);
                      set({ source });
                    },
                    () => setRejected(true),
                  );
                }}
              />
              {t().effects.image}
            </label>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setRejected(false);
                setPreference("visualEffects", { ...defaultVisualEffects, enabled: true });
              }}
            >
              {t().effects.reset}
            </Button>
          </div>
          <Show when={rejected()}>
            <p role="alert" class="text-xs text-destructive">
              {t().effects.imageRejected}
            </p>
          </Show>
        </div>
      </Show>
    </section>
  );
}
