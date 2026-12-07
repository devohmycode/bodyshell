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
import { type ComponentProps, createContext, type ReactNode, useContext, useEffect, useRef, useState } from "react";

import { type LensPreset, type LensSettings, LENS_PRESETS } from "./lib/glass/lens.ts";
import type { SwapTempo } from "./lib/glass/motion.ts";
import { Stage } from "./lib/glass/stage.ts";

const StageContext = createContext<Stage | null>(null);

/** What the glass inside a GlassConfig does unless it says otherwise. */
interface GlassConfigValue {
  /** The look of the stages' lens: clear (default), frosted or thick. */
  readonly preset?: LensPreset;
  /** Settings of the lens laid over the preset, for the stages that do not choose a preset of their own. */
  readonly lens?: Partial<LensSettings>;
  /** Whether a held glass follows the pointer a little and swings back when let go (on by default). */
  readonly pull?: boolean;
  /** The tempo of label changes (GlassSwap): default, or quick (250 ms instead of about 400). */
  readonly tempo?: SwapTempo;
}

const ConfigContext = createContext<GlassConfigValue>({});

/** The settings of the nearest GlassConfig around (none: every default). */
function useGlassConfig(): GlassConfigValue {
  return useContext(ConfigContext);
}

function GlassConfig({ children, ...value }: GlassConfigValue & { readonly children: ReactNode }) {
  return <ConfigContext value={value}>{children}</ConfigContext>;
}

/** The stage a glass component draws on: the nearest GlassStage around it. */
function useGlassStage(): Stage {
  const stage = useContext(StageContext);
  if (stage === null) throw new Error("A glass component needs a GlassStage around it.");
  return stage;
}

function GlassStage({
  className,
  children,
  preset,
  lens,
  pull,
  ...props
}: ComponentProps<"div"> & {
  /** The look of glass the components do not set themselves: clear (default), frosted or thick. */
  readonly preset?: LensPreset;
  /** Settings of the lens laid over the preset (bend, mag, disp, frost, tint, bevel). */
  readonly lens?: Partial<LensSettings>;
  /** Whether a held glass follows the pointer a little and swings back when let go (on by default). */
  readonly pull?: boolean;
}) {
  const config = useGlassConfig();
  const [stage] = useState(() => new Stage());
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  // A stage that chooses its own preset leaves the GlassConfig's lens aside.
  const settings: LensSettings = {
    ...LENS_PRESETS[preset ?? config.preset ?? "clear"],
    ...(preset === undefined ? config.lens : undefined),
    ...lens,
  };
  const pulls = pull ?? config.pull ?? true;
  const { bend, mag, disp, frost, tint, bevel } = settings;

  useEffect(() => {
    stage.lens = { bend, mag, disp, frost, tint, bevel };
    stage.pull = pulls;
    stage.mark();
  }, [stage, bend, mag, disp, frost, tint, bevel, pulls]);

  useEffect(() => {
    if (host.current === null || canvas.current === null) return;
    stage.attach(host.current, canvas.current);
    return () => stage.detach();
  }, [stage]);

  return (
    <StageContext value={stage}>
      <div
        {...props}
        ref={host}
        data-slot="glass-stage"
        className={cn("relative isolate overflow-hidden", className)}
      >
        {children}
        <canvas
          ref={canvas}
          aria-hidden="true"
          data-glass-skip=""
          className="pointer-events-none absolute inset-0 z-1 size-full"
        />
      </div>
    </StageContext>
  );
}

export { GlassConfig, type GlassConfigValue, GlassStage, useGlassConfig, useGlassStage };
