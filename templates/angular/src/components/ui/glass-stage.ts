// A stage for liquid glass: its content is what the glass lies over, and the glass components inside it
// draw on one canvas over a picture of it in WebGL2. The glass bends, magnifies and frosts it.
//
// The picture is the stage's own markup and the app's stylesheets painted as an image (an SVG
// foreignObject), taken again when the stage changes size, when what lies under the glass changes and when
// the theme changes. The page's web fonts are put into the picture; images and anything loaded from
// another address are not. The glass components mark their own elements `data-glass-skip`: they keep their
// place in the picture but show nothing there. Without WebGL2 the stage sets `data-glass="css"` and the
// components fall back on CSS (`data-glass` is `wait` until the first picture is ready, then `ready`).
//
// `<app-glass-stage class="h-64">`, the glass components inside; each one finds its stage by injection.
// GlassConfig (`<ng-container appGlassConfig [lens]="…">`) sets what the stages and labels inside it do
// unless they say otherwise: the look of the lens, whether held glass follows the pointer, and the tempo of
// label changes.
import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  inject,
  input,
  viewChild,
} from "@angular/core";
import { cn } from "cn";

import { type LensPreset, type LensSettings, LENS_PRESETS } from "./lib/glass/lens";
import type { SwapTempo } from "./lib/glass/motion";
import { Stage } from "./lib/glass/stage";

/** What the glass inside it does unless it says otherwise: `<ng-container appGlassConfig tempo="quick">`. */
@Directive({ selector: "[appGlassConfig]" })
class GlassConfig {
  /** The look of the stages' lens: clear (default), frosted or thick. */
  readonly preset = input<LensPreset>();
  /** Settings of the lens laid over the preset, for the stages that do not choose a preset of their own. */
  readonly lens = input<Partial<LensSettings>>();
  /** Whether a held glass follows the pointer a little and swings back when let go (on by default). */
  readonly pull = input<boolean>();
  /** The tempo of label changes (GlassSwap): default, or quick (250 ms instead of about 400). */
  readonly tempo = input<SwapTempo>();
}

/** The settings of the nearest GlassConfig around (none: every default). Called where Angular can inject. */
function injectGlassConfig(): GlassConfig | null {
  return inject(GlassConfig, { optional: true });
}

/** The stage a glass component draws on: the nearest GlassStage around it. Called where Angular can inject. */
function injectGlassStage(): Stage {
  const stage = inject(Stage, { optional: true });
  if (stage === null) throw new Error("A glass component needs a GlassStage around it.");
  return stage;
}

@Component({
  selector: "app-glass-stage",
  providers: [{ provide: Stage, useFactory: () => new Stage() }],
  host: {
    "data-slot": "glass-stage",
    "[class]": "classes()",
  },
  template: `
    <ng-content />
    <canvas
      #canvas
      aria-hidden="true"
      data-glass-skip=""
      class="pointer-events-none absolute inset-0 z-1 size-full"
    ></canvas>
  `,
})
class GlassStage {
  /** The look of glass the components do not set themselves: clear (default), frosted or thick. */
  readonly preset = input<LensPreset>();
  /** Settings of the lens laid over the preset (bend, mag, disp, frost, tint, bevel). */
  readonly lens = input<Partial<LensSettings>>();
  /** Whether a held glass follows the pointer a little and swings back when let go (on by default). */
  readonly pull = input<boolean>();
  readonly userClass = input("", { alias: "class" });

  /** The engine's stage, which the glass components inside draw on. */
  readonly stage = inject(Stage);
  private readonly config = injectGlassConfig();
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>("canvas");

  protected readonly classes = computed(() => cn("relative isolate block overflow-hidden", this.userClass()));

  /** A stage that chooses its own preset leaves the GlassConfig's lens aside. */
  private readonly settings = computed<LensSettings>(() => {
    const preset = this.preset();
    return {
      ...LENS_PRESETS[preset ?? this.config?.preset() ?? "clear"],
      ...(preset === undefined ? this.config?.lens() : undefined),
      ...this.lens(),
    };
  });

  constructor() {
    const stage = this.stage;
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    effect(() => {
      const { bend, mag, disp, frost, tint, bevel } = this.settings();
      stage.lens = { bend, mag, disp, frost, tint, bevel };
      stage.pull = this.pull() ?? this.config?.pull() ?? true;
      stage.mark();
    });
    afterNextRender(() => stage.attach(host, this.canvas().nativeElement));
    inject(DestroyRef).onDestroy(() => stage.detach());
  }
}

export { GlassConfig, GlassStage, injectGlassConfig, injectGlassStage };
