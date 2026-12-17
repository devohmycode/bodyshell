// A glass button that turns its GlassStage behind a wave of colour. While its action runs the stage leans in
// towards the button (1.5 s at least); when it is done the stage is struck further in, `onTurn` changes what the
// stage shows, and a ring of colour opens from under the button with the new page behind it, bending and
// blurring the picture as it passes and leaving its colour on the edges. Its ref turns the stage from a side
// too. Under reduced motion, or without WebGL2, the page simply changes. Values from the liquid-glass kit
// (glass-sweep.ts) and, for the wave, Distortion Waves by Jakub Antalik (MIT; see lib/glass/sweep.ts).
import { cn } from "cn";
import { type ComponentProps, type Ref, useEffect, useImperativeHandle, useRef, useState } from "react";
import { flushSync } from "react-dom";

import { useGlassStage } from "./glass-stage.tsx";
import type { Prim, Rgb } from "./lib/glass/lens.ts";
import { clamp, ease3, reduced } from "./lib/glass/motion.ts";
import { bindPress, Press } from "./lib/glass/press.ts";
import { ask, type Part, sharedContext, type Stage } from "./lib/glass/stage.ts";
import type { Picture } from "./lib/glass/snapshot.ts";
import { palette, SweepPass, type Wave, WAVE } from "./lib/glass/sweep.ts";

/** Where a turn starts: under the button, or from a side of the stage. */
export type GlassSweepFrom = "center" | "top" | "bottom" | "left" | "right";
/** The wave's four colours (any CSS colour or theme token): deep, vivid, light, pale. */
export type GlassSweepColors = readonly [string, string, string, string];

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const DIRECTIONS: Record<GlassSweepFrom, readonly [number, number]> = {
  top: [0, 1],
  bottom: [0, -1],
  left: [1, 0],
  right: [-1, 0],
  center: [0, 0],
};

interface Lean {
  readonly at: readonly [number, number];
  readonly t0: number;
  readonly span: number;
  g: number;
  haze: number;
  t1: number;
  t2: number;
  from: number;
}

class SweepPart implements Part {
  readonly stage: Stage;
  readonly element: HTMLButtonElement;
  readonly wrap: HTMLElement;
  private readonly group: number;
  private readonly pr = new Press();
  private bw = 1;
  private bh = 48;
  private brest: [number, number] = [0, 0];
  private phase: "idle" | "lean" | "strike" | "wave" = "idle";
  private lean: Lean | null = null;
  private wave: Wave | null = null;
  private picture: Picture | null = null;
  private settled: (() => void) | null = null;
  private readonly pass = new SweepPass();
  private readonly unbind: () => void;

  constructor(stage: Stage, element: HTMLButtonElement, wrap: HTMLElement) {
    this.stage = stage;
    this.element = element;
    this.wrap = wrap;
    this.group = stage.group();
    this.unbind = bindPress(element, this.pr, stage, {
      keys: true,
      geo: () => this.pr.g,
      can: () => this.phase === "idle" && element.getAttribute("aria-disabled") !== "true" && !element.disabled,
    });
  }

  dispose(): void {
    this.unbind();
    this.pass.dispose(sharedContext());
    this.settled?.();
    this.element.style.translate = "";
    this.element.style.scale = "";
  }

  private pause(ms: number) {
    return new Promise<void>((resolve) => {
      const timer = window.setTimeout(() => {
        this.settled = null;
        resolve();
      }, ms);
      this.settled = () => {
        clearTimeout(timer);
        this.settled = null;
        resolve();
      };
    });
  }

  get busy(): boolean {
    return this.phase !== "idle";
  }

  /** The stage draws its whole picture, so it can lean it and bend the wave's. */
  paint(): void {}

  /**
   * The work runs while the stage leans in (1.5 s at least), the strike, then `change` and the wave. Resolves
   * once the wave has crossed; rejects, with the stage let go, when the work fails.
   */
  async turn(
    from: GlassSweepFrom,
    colors: readonly [Rgb, Rgb, Rgb, Rgb] | null,
    change: () => void,
    work: Promise<unknown>,
  ): Promise<void> {
    if (this.phase !== "idle") return;
    if (reduced() || this.stage.state !== "ready") {
      await work;
      change();
      return;
    }
    const W = this.stage.width;
    const H = this.stage.height;
    const at: readonly [number, number] =
      from === "center"
        ? [this.brest[0], this.brest[1]]
        : from === "top"
          ? [W / 2, 0]
          : from === "bottom"
            ? [W / 2, H]
            : from === "left"
              ? [0, H / 2]
              : [W, H / 2];
    this.phase = "lean";
    const lean: Lean = { at, t0: performance.now(), span: Math.min(W, H), g: 0, haze: 0, t1: 0, t2: 0, from: 0 };
    this.lean = lean;
    ask();
    try {
      await Promise.all([work, this.pause(1500)]);
    } catch (error) {
      this.settled?.();
      this.phase = "idle";
      this.lean = null;
      ask();
      throw error;
    }
    if (this.lean && !reduced()) {
      this.phase = "strike";
      lean.t1 = performance.now();
      lean.from = lean.g;
      await this.pause(175);
    }
    const old = this.stage.backdrop;
    change();
    let picture: Picture;
    try {
      picture = await this.stage.picture();
    } catch {
      this.phase = "idle";
      ask();
      return;
    }
    if (!old || !this.lean || reduced()) {
      this.lean = null;
      this.stage.show(picture);
      this.phase = "idle";
      return;
    }
    const ring = from === "center";
    const tune = ring ? WAVE.ring : WAVE.side;
    const dir = DIRECTIONS[from];
    const k = clamp(Math.sqrt((W * H) / (393 * 852)), 0.6, 2.2);
    const corners: readonly (readonly [number, number])[] = [
      [0, 0],
      [W, 0],
      [0, H],
      [W, H],
    ];
    const reach = ring ? Math.max(...corners.map(([x, y]) => Math.hypot(x - at[0], y - at[1]))) : dir[0] ? W : H;
    this.picture = picture;
    this.wave = {
      t0: performance.now(),
      ring,
      tune,
      dir,
      k,
      at,
      startR: ring ? Math.min(this.bw, this.bh) / 2 : 0,
      crossed: reach + (tune.swell + 60) * k,
      palette: palette(colors),
      old,
      next: picture.canvas,
    };
    this.phase = "wave";
    lean.t2 = performance.now();
    ask();
    await new Promise<void>((resolve) => {
      this.settled = resolve;
    });
  }

  leanField(): readonly number[] | null {
    const L = this.lean;
    if (!L) return null;
    const now = performance.now();
    if (this.phase === "lean") {
      const p = Math.min(1, (now - L.t0) / 1500);
      L.g = 1.35 * ease3(p) * p;
      L.haze = 0;
    } else if (this.phase === "strike") {
      const k = Math.min(1, (now - L.t1) / (700 * (1 - L.from / 1.8)));
      L.g = L.from + (1.8 - L.from) * (1 - (1 - k) ** 3);
      L.haze = ease3(k);
    } else {
      const s = (now - L.t2) / 240;
      if (s >= 1) {
        this.lean = null;
        return null;
      }
      L.g = 1.8 * (1 - s) ** 2;
      L.haze = (1 - s) ** 2;
    }
    return [L.at[0], L.at[1], L.g, L.haze, 0, 0, 16, L.span];
  }

  /** During the wave the stage bends a picture drawn here: the old and new pages mixed across the front. */
  backTexture(gl: WebGL2RenderingContext, cw: number, ch: number, w: number, h: number): WebGLTexture | null {
    const V = this.wave;
    if (!V) return null;
    const t = (performance.now() - V.t0) / 1000;
    if (t < V.tune.total) return this.pass.draw(gl, V, t, cw, ch, w, h);
    // The end: the new page becomes the stage's picture from the next frame; this one shows the wave's last.
    this.wave = null;
    this.phase = "idle";
    if (this.picture) this.stage.show(this.picture);
    this.picture = null;
    this.settled?.();
    this.settled = null;
    return this.pass.draw(gl, V, V.tune.total, cw, ch, w, h);
  }

  step(dt: number): boolean {
    if (reduced() && (this.lean || this.wave)) {
      this.lean = null;
      if (this.wave) {
        this.wave = null;
        this.phase = "idle";
        if (this.picture) this.stage.show(this.picture);
        this.picture = null;
      }
      this.settled?.();
      this.settled = null;
    }
    let m = this.wave !== null || this.lean !== null;
    const r = this.stage.rectOf(this.wrap);
    this.bw = r.w;
    this.bh = r.h;
    this.brest = [r.x + r.w / 2, r.y + r.h / 2];
    if (this.pr.step(dt, this.bw, this.bh, this.brest[0], this.brest[1], this.stage.pull && this.phase === "idle"))
      m = true;
    return m;
  }

  place(): void {
    const g = this.pr.geo(this.bw, this.bh, this.brest[0], this.brest[1]);
    this.element.style.scale = `${(this.pr.scale.v * g.sx).toFixed(4)} ${(this.pr.scale.v * g.sy).toFixed(4)}`;
    this.element.style.translate = `${this.pr.px.v.toFixed(2)}px ${this.pr.py.v.toFixed(2)}px`;
  }

  shapes(list: Prim[]): void {
    const g = this.pr.g;
    list.push(
      this.stage.prim(g, {
        group: this.group,
        k: 1e-3,
        tint: this.stage.tint(0.6),
        light: this.pr.lightVec(g),
        flash: this.pr.flashVec(g),
      }),
    );
  }
}

/** What a GlassSweep's ref offers: a turn of its stage from anywhere. */
export interface GlassSweepHandle {
  /**
   * Turns the stage: it leans in towards `from` while `work` runs (a promise, or milliseconds; 1.5 s at
   * least), then `change` shows the new page and the wave uncovers it. Resolves once the wave has crossed.
   */
  turn(options: {
    readonly from: GlassSweepFrom;
    readonly change: () => void;
    readonly work?: Promise<unknown> | number;
    readonly colors?: GlassSweepColors;
  }): Promise<void>;
}

function GlassSweep({
  ref,
  onAction,
  onTurn,
  onSettled,
  colors,
  className,
  type = "button",
  "aria-disabled": ariaDisabled,
  ...props
}: Omit<ComponentProps<"button">, "ref" | "onClick" | "color"> & {
  readonly ref?: Ref<GlassSweepHandle>;
  /** The work the button starts: the stage leans in until it settles (a rejection lets the stage go). */
  readonly onAction?: () => unknown;
  /** Changes what the stage shows, once the work is done: the wave uncovers it. */
  readonly onTurn?: () => void;
  /** The wave has crossed. */
  readonly onSettled?: () => void;
  /** The wave's colours: deep, vivid, light, pale; the kit's own palette by default. */
  readonly colors?: GlassSweepColors;
}) {
  const stage = useGlassStage();
  const element = useRef<HTMLButtonElement>(null);
  const wrap = useRef<HTMLSpanElement>(null);
  const part = useRef<SweepPart | null>(null);
  const [busy, setBusy] = useState(false);
  const latest = useRef({ onAction, onTurn, onSettled, colors });
  latest.current = { onAction, onTurn, onSettled, colors };

  useEffect(() => {
    if (element.current === null || wrap.current === null) return;
    const made = new SweepPart(stage, element.current, wrap.current);
    part.current = made;
    const remove = stage.add(made);
    return () => {
      remove();
      made.dispose();
      part.current = null;
    };
  }, [stage]);

  /** The colours as the lens takes them. */
  const resolve = (list: GlassSweepColors | undefined): readonly [Rgb, Rgb, Rgb, Rgb] | null =>
    list
      ? [stage.color(list[0]).rgb, stage.color(list[1]).rgb, stage.color(list[2]).rgb, stage.color(list[3]).rgb]
      : null;

  const run = (
    from: GlassSweepFrom,
    change: () => void,
    work: Promise<unknown>,
    list: GlassSweepColors | undefined,
  ) => {
    const made = part.current;
    if (!made || made.busy) return Promise.resolve();
    setBusy(true);
    // The new page is on the page at once, so its picture can be taken.
    return made.turn(from, resolve(list), () => flushSync(change), work).finally(() => setBusy(false));
  };

  useImperativeHandle(
    ref,
    () => ({
      turn: ({ from, change, work = 0, colors: list }) =>
        run(from, change, typeof work === "number" ? sleep(work) : work, list).catch(() => {}),
    }),
    // `run` reads the part and the stage only.
    [stage],
  );

  const blocked = busy || ariaDisabled === true || ariaDisabled === "true";

  return (
    <span ref={wrap} data-glass-skip="" className="relative z-2 inline-block">
      <button
        {...props}
        ref={element}
        type={type}
        aria-disabled={blocked ? true : ariaDisabled}
        data-slot="glass-sweep"
        onClick={() => {
          if (blocked) return;
          const work = Promise.resolve().then(() => latest.current.onAction?.());
          run("center", () => latest.current.onTurn?.(), work, latest.current.colors)
            .then(() => latest.current.onSettled?.())
            .catch(() => {});
        }}
        className={cn(
          "inline-flex h-12 origin-center cursor-pointer touch-none items-center gap-2 rounded-full border-0 bg-transparent px-[22px] text-[15px] leading-none font-semibold text-foreground outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-disabled:cursor-default disabled:cursor-not-allowed disabled:opacity-50 in-data-[glass=css]:bg-background/60 in-data-[glass=css]:ring-1 in-data-[glass=css]:ring-foreground/10 in-data-[glass=wait]:bg-background/60 [&_svg]:size-4 [&_svg]:shrink-0",
          className,
        )}
      />
    </span>
  );
}

export { GlassSweep };
