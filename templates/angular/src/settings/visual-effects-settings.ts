// The page's wash, kept by this browser (visual-effects.ts): off by default,
// then a blur, a strength, a grain and a blend, with a colour or an image.
import { Component, computed, signal } from "@angular/core";

import { Button } from "../components/ui/button";
import { NativeSelect, type NativeSelectOption } from "../components/ui/native-select";
import { t } from "../i18n/index";
import { preferences, setPreference } from "../preferences";
import {
  blendModes,
  BUILTIN_WASH,
  defaultVisualEffects,
  type VisualEffects,
} from "../visual-effects";

const MAX_IMAGE_BYTES = 1_500_000;

/** The amounts a slider sets, each with its bounds (visual-effects.ts keeps them too). */
const AMOUNTS = [
  { key: "blur", id: "setting-wash-blur", min: 0, max: 128, step: 1 },
  { key: "opacity", id: "setting-wash-opacity", min: 0, max: 50, step: 1 },
  { key: "contrast", id: "setting-wash-contrast", min: 50, max: 200, step: 1 },
  { key: "brightness", id: "setting-wash-brightness", min: 50, max: 200, step: 1 },
  { key: "grain", id: "setting-wash-grain", min: 0, max: 20, step: 1 },
  { key: "grainScale", id: "setting-wash-grain-scale", min: 0.2, max: 2, step: 0.1 },
] as const;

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

@Component({
  selector: "app-visual-effects-settings",
  imports: [Button, NativeSelect],
  host: { class: "contents" },
  template: `
    <section id="visual-effects" class="grid scroll-mt-4 gap-4">
      <h2 class="text-base font-semibold">{{ t().effects.title }}</h2>
      <label for="setting-visual-effects" class="flex items-center gap-2 text-sm font-medium">
        <input
          id="setting-visual-effects"
          type="checkbox"
          class="size-4 accent-primary"
          [checked]="effects().enabled"
          (change)="set({ enabled: checkedOf($event) })"
        />
        {{ t().effects.enable }}
      </label>
      <p class="text-xs text-muted-foreground">{{ t().effects.hint }}</p>
      @if (effects().enabled) {
        <div class="grid max-w-md gap-3">
          @for (amount of amounts; track amount.key) {
            <div class="grid gap-1 text-sm">
              <label [attr.for]="amount.id" class="flex items-baseline justify-between gap-3 font-medium">
                {{ t().effects[amount.key] }}
                <span class="text-xs text-muted-foreground tabular-nums">{{
                  effects()[amount.key]
                }}</span>
              </label>
              <input
                [id]="amount.id"
                type="range"
                [min]="amount.min"
                [max]="amount.max"
                [step]="amount.step"
                [value]="effects()[amount.key]"
                (input)="setAmount(amount.key, numberOf($event))"
                class="accent-primary"
              />
            </div>
          }
          <div class="grid gap-1.5 sm:grid-cols-[8rem_1fr] sm:items-center">
            <label for="setting-wash-blend" class="text-sm font-medium">{{ t().effects.blend }}</label>
            <app-native-select
              id="setting-wash-blend"
              [value]="effects().blend"
              [options]="blends()"
              (valueChange)="setBlend($event)"
            />
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <label class="text-sm font-medium" for="setting-wash-colour">{{ t().effects.colour }}</label>
            <input
              id="setting-wash-colour"
              type="color"
              [value]="colour()"
              (input)="set({ source: valueOf($event) })"
              class="size-8 cursor-pointer rounded-md border border-input bg-transparent"
            />
            <label
              class="inline-flex h-8 cursor-pointer items-center rounded-lg border border-input px-2.5 text-sm has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
            >
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                class="sr-only"
                (change)="useImage($event)"
              />
              {{ t().effects.image }}
            </label>
            <button appButton variant="ghost" size="sm" (click)="reset()">
              {{ t().effects.reset }}
            </button>
          </div>
          @if (rejected()) {
            <p role="alert" class="text-xs text-destructive">{{ t().effects.imageRejected }}</p>
          }
        </div>
      }
    </section>
  `,
})
export class VisualEffectsSettings {
  protected readonly t = t;
  protected readonly amounts = AMOUNTS;
  protected readonly effects = computed(() => preferences().visualEffects);
  /** The image chosen was not one the wash can take. */
  protected readonly rejected = signal(false);

  /** What the colour field shows: the colour chosen, else the built-in wash. */
  protected readonly colour = computed(() => {
    const source = this.effects().source;
    return source.startsWith("#") ? source : BUILTIN_WASH;
  });

  protected readonly blends = computed<ReadonlyArray<NativeSelectOption>>(() =>
    blendModes.map((mode) => ({ value: mode, label: t().effects.blends[mode] })),
  );

  protected set(changes: Partial<VisualEffects>): void {
    setPreference("visualEffects", { ...this.effects(), ...changes });
  }

  protected setAmount(key: (typeof AMOUNTS)[number]["key"], value: number): void {
    this.set({ [key]: value });
  }

  protected setBlend(value: string): void {
    const blend = blendModes.find((mode) => mode === value);
    if (blend !== undefined) this.set({ blend });
  }

  protected reset(): void {
    this.rejected.set(false);
    setPreference("visualEffects", { ...defaultVisualEffects, enabled: true });
  }

  protected useImage(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = "";
    if (file === undefined) return;
    readImage(file).then(
      (source) => {
        this.rejected.set(false);
        this.set({ source });
      },
      () => this.rejected.set(true),
    );
  }

  protected valueOf(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  protected numberOf(event: Event): number {
    return Number(this.valueOf(event));
  }

  protected checkedOf(event: Event): boolean {
    return (event.target as HTMLInputElement).checked;
  }
}
