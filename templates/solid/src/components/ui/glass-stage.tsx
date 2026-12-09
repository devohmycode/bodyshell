// A stage for liquid glass: its children are what the glass lies over, and the glass components inside
// it draw on one canvas over a picture of them in WebGL2. The glass bends, magnifies and frosts it.
//
// The picture is the stage's own markup and the app's stylesheets painted as an image (an SVG
// foreignObject), taken again when the stage changes size, when what lies under the glass changes and when
// the theme changes. The page's web fonts are put into the picture; images and anything loaded from
// another address are not. The glass components mark their own elements `data-glass-skip`: they keep their
// place in the picture but show nothing there. Without WebGL2 the stage sets `data-glass="css"` and the
// components fall back on CSS (`data-glass` is `wait` until the first picture is ready, then `ready`).
//
// GlassConfig sets what the stages and labels inside it do unless they say otherwise: the look of the lens,
// whether held glass follows the pointer, and the tempo of label changes.
import { cn } from "cn";
import {
  createContext,
  createEffect,
  type JSX,
  onCleanup,
  onMount,
  splitProps,
  useContext,
} from "solid-js";

import { type LensPreset, type LensSettings, LENS_PRESETS } from "./lib/glass/lens.ts";
import type { SwapTempo } from "./lib/glass/motion.ts";
import { Stage } from "./lib/glass/stage.ts";

const StageContext = createContext<Stage | null>(null);

/** What the glass inside a GlassConfig does unless it says otherwise. */
interface GlassConfigValue {
  /** The look of the stages' lens: clear (default), frosted or thick. */
  readonly preset?: LensPreset | undefined;
  /** Settings of the lens laid over the preset, for the stages that do not choose a preset of their own. */
  readonly lens?: Partial<LensSettings> | undefined;
  /** Whether a held glass follows the pointer a little and swings back when let go (on by default). */
  readonly pull?: boolean | undefined;
  /** The tempo of label changes (GlassSwap): default, or quick (250 ms instead of about 400). */
  readonly tempo?: SwapTempo | undefined;
}

const ConfigContext = createContext<GlassConfigValue>({});

/** The settings of the nearest GlassConfig around (none: every default). Read them where they are used: they follow. */
function useGlassConfig(): GlassConfigValue {
  return useContext(ConfigContext);
}

function GlassConfig(props: GlassConfigValue & { readonly children: JSX.Element }) {
  // The settings stay the props themselves, so that the glass inside follows their changes.
  const [local, value] = splitProps(props, ["children"]);
  return <ConfigContext.Provider value={value}>{local.children}</ConfigContext.Provider>;
}

/** The stage a glass component draws on: the nearest GlassStage around it. */
function useGlassStage(): Stage {
  const stage = useContext(StageContext);
  if (stage === null) throw new Error("A glass component needs a GlassStage around it.");
  return stage;
}

type GlassStageProps = JSX.HTMLAttributes<HTMLDivElement> & {
  /** The look of glass the components do not set themselves: clear (default), frosted or thick. */
  readonly preset?: LensPreset | undefined;
  /** Settings of the lens laid over the preset (bend, mag, disp, frost, tint, bevel). */
  readonly lens?: Partial<LensSettings> | undefined;
  /** Whether a held glass follows the pointer a little and swings back when let go (on by default). */
  readonly pull?: boolean | undefined;
};

function GlassStage(props: GlassStageProps) {
  const [local, others] = splitProps(props, ["class", "children", "preset", "lens", "pull"]);
  const config = useGlassConfig();
  const stage = new Stage();
  let host!: HTMLDivElement;
  let canvas!: HTMLCanvasElement;

  createEffect(() => {
    // A stage that chooses its own preset leaves the GlassConfig's lens aside.
    const settings: LensSettings = {
      ...LENS_PRESETS[local.preset ?? config.preset ?? "clear"],
      ...(local.preset === undefined ? config.lens : undefined),
      ...local.lens,
    };
    const { bend, mag, disp, frost, tint, bevel } = settings;
    stage.lens = { bend, mag, disp, frost, tint, bevel };
    stage.pull = local.pull ?? config.pull ?? true;
    stage.mark();
  });

  onMount(() => stage.attach(host, canvas));
  onCleanup(() => stage.detach());

  return (
    <StageContext.Provider value={stage}>
      <div
        {...others}
        ref={host}
        data-slot="glass-stage"
        class={cn("relative isolate overflow-hidden", local.class)}
      >
        {local.children}
        <canvas
          ref={canvas}
          aria-hidden="true"
          data-glass-skip=""
          class="pointer-events-none absolute inset-0 z-1 size-full"
        />
      </div>
    </StageContext.Provider>
  );
}

export { GlassConfig, type GlassConfigValue, GlassStage, useGlassConfig, useGlassStage };
