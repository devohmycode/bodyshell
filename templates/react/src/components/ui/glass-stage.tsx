// A stage for liquid glass: its children are what the glass lies over, and the glass components inside
// it draw on one canvas over a picture of them in WebGL2. The glass bends, magnifies and frosts it.
//
// The picture is the stage's own markup and the app's stylesheets painted as an image (an SVG
// foreignObject), taken again when the stage changes size, when what lies under the glass changes and when
// the theme changes. The page's web fonts are put into the picture; images and anything loaded from
// another address are not. The glass components mark their own elements `data-glass-skip`: they keep their
// place in the picture but show nothing there. Without WebGL2 the stage sets `data-glass="css"` and the
// components fall back on CSS (`data-glass` is `wait` until the first picture is ready, then `ready`).
import { cn } from "cn";
import { type ComponentProps, createContext, useContext, useEffect, useRef, useState } from "react";

import { type LensPreset, LENS_PRESETS } from "./lib/glass/lens.ts";
import { Stage } from "./lib/glass/stage.ts";

const StageContext = createContext<Stage | null>(null);

/** The stage a glass component draws on: the nearest GlassStage around it. */
function useGlassStage(): Stage {
  const stage = useContext(StageContext);
  if (stage === null) throw new Error("A glass component needs a GlassStage around it.");
  return stage;
}

function GlassStage({
  className,
  children,
  preset = "clear",
  ...props
}: ComponentProps<"div"> & {
  /** The look of glass the components do not set themselves: clear (default), frosted or thick. */
  readonly preset?: LensPreset;
}) {
  const [stage] = useState(() => new Stage());
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    stage.lens = LENS_PRESETS[preset];
    stage.mark();
  }, [stage, preset]);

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

export { GlassStage, useGlassStage };
