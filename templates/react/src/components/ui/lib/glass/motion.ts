// The motion of liquid glass: springs, and the values a glass button answers the pointer with.
// The values are those of the liquid-glass kit (engine.ts, glass-layer.tsx, glass-action-button.tsx,
// glass-button-group.tsx, glass-slide-to-confirm.tsx; MIT, Copyright (c) 2026 Bilal Abdullah Gürşen,
// https://github.com/bilalgursen/liquid-glass). Its pull and press light are those of Glass HQ's
// liquid-glass 0.0.2 (MIT, Copyright (c) 2026 Glass HQ, https://github.com/Glass-HQ/liquid-glass).
// THIRD_PARTY_NOTICES.md holds both notices.
import type { Geo, Vec4 } from "./lens.ts";

export const TAU = Math.PI * 2;
export const clamp = (value: number, low = 0, high = 1): number => Math.min(high, Math.max(low, value));
export const lerp = (from: number, to: number, t: number): number => from + (to - from) * t;
/** Smoothstep: 0 below `from`, 1 above `to`, an S between. */
export const smooth = (from: number, to: number, x: number): number => {
  const t = clamp((x - from) / (to - from));
  return t * t * (3 - 2 * t);
};
/** The pixel ratio pictures are drawn at, 2 at most. */
export const ratio = (): number => Math.min(globalThis.devicePixelRatio || 1, 2);

let motionQuery: MediaQueryList | undefined;
function motionMode() {
  return typeof document === "undefined" ? undefined : document.documentElement.dataset["motion"];
}

/** Standalone controls also work without the app's motion preference. */
export function reduced(): boolean {
  const mode = motionMode();
  if (mode === "off" || mode === "reduced") return true;
  if (typeof matchMedia !== "function") return false;
  motionQuery ??= matchMedia("(prefers-reduced-motion: reduce)");
  return motionQuery.matches;
}

/** A spring's angular frequency and damping ratio. */
export type Tune = readonly [omega: number, zeta: number];

export const PRESS_SCALE = 1.08;
export const HOVER_SCALE = 1.04;
export const HOVER_GROW = 0.08;
export const MAX_GROW_PX = 6;
export const SPR = {
  press: [16, 0.6],
  hoverX: [17, 0.42],
  hoverY: [12, 0.34],
  move: [34, 0.82],
  dropOut: [5, 0.72],
  dropIn: [13, 0.7],
  slide: [14, 0.75],
  drag: [40, 0.999],
  draw: [13.4, 1],
  home: [22, 0.75],
} as const satisfies Record<string, Tune>;
export const PULL = {
  smallUntil: 72,
  smallReach: 4,
  smallReachPerPx: 0.15,
  reach: 3,
  reachPerPx: 0.04,
  reachMax: 10,
  resistance: 0.55,
  follow: 0.18,
  followPerPx: 5e-4,
  release: 0.5,
  releaseBounce: 0.42,
  stretch: 0.5,
  stretchPerSpeed: 7e-5,
  stretchPerDrift: 5e-5,
  smallStretchMax: 0.2,
  stretchMax: 0.12,
} as const;
export const GLOW = {
  amount: 3.55,
  stack: 3,
  reach: 1.65,
  spread: 3,
  hold: 0.2,
  riseSpeed: 60,
  fadeSpeed: 5.5,
  spreadSpeed: 5,
  select: 0.45,
  selectReach: 1.6,
  selectSpread: 1.2,
} as const;
export const GLOW_SMALL = { ...GLOW, reach: 0.7, spread: 0.7, riseSpeed: 24 } as const;
export const GLOW_BRIEF = { hold: 0.05, riseSpeed: 90, fadeSpeed: 11, spreadSpeed: 10 } as const;
export const LIGHT = {
  strength: 0.3,
  size: 0.9,
  sizeMin: 36,
  sizeMax: 180,
  rise: 0.24,
  riseBounce: 0.2,
  fade: 0.42,
} as const;
export const COHESION = { reach: 1.2, reachMin: 2, reachMax: 6, light: 0.07 } as const;
export const DROPLET_GAP = 0.25;
export const PULSE = 0.16;
export const NOD_AT = 0.15;

/** How far past its limit a pull goes: less and less, never past `limit`. */
export const rubberBand = (offset: number, limit: number, resistance: number): number =>
  limit > 0 ? Math.sign(offset) * limit * (1 - 1 / ((Math.abs(offset) * resistance) / limit + 1)) : 0;

/** A value on a spring: where it is and how fast it moves. */
export interface Spring {
  v: number;
  vel: number;
}
export const spring = (v = 0): Spring => ({ v, vel: 0 });

/**
 * Moves a damped spring towards `target` over `dt` seconds; false once it rests. Under reduced motion
 * every spring is at its target at once.
 */
export function step(s: Spring, target: number, omega: number, zeta: number, dt: number, eps: number): boolean {
  if (reduced()) {
    s.v = target;
    s.vel = 0;
    return false;
  }
  const n = Math.max(1, Math.ceil(dt * 240));
  const h = dt / n;
  for (let i = 0; i < n; i++) {
    const acc = -omega * omega * (s.v - target) - 2 * zeta * omega * s.vel;
    s.vel += acc * h;
    s.v += s.vel * h;
  }
  if (Math.abs(s.v - target) < eps && Math.abs(s.vel) < eps * 20) {
    s.v = target;
    s.vel = 0;
    return false;
  }
  return true;
}

/** The press light of a control: where it came up on the glass, and how lit it is. */
export interface Light {
  li: Spring;
  liAt: [number, number];
}
export const light = (): Light => ({ li: spring(), liAt: [0, 0] });

/** The press light comes up where a press lands (or at the centre from the keys) and stays there. */
export const stepLight = (s: Light, on: boolean, dt: number): boolean =>
  step(s.li, on ? 1 : 0, TAU / (on ? LIGHT.rise : LIGHT.fade), on ? 1 - LIGHT.riseBounce : 1, dt, 0.002);

/** A soft flash of light (the kit's lightGlass) that comes up, holds briefly and fades as it spreads. */
export interface Flash {
  glow: Spring;
  spread: Spring;
  hold: number;
  level: number;
}
export const flash = (): Flash => ({ glow: spring(), spread: spring(), hold: 0, level: 0 });

/** A brief flash: up at the brief speeds while it holds, then down; true while it moves. */
export function stepBriefFlash(f: Flash, dt: number): boolean {
  if (reduced()) {
    f.hold = 0;
    f.level = 0;
  }
  const lit = f.hold > 0;
  f.hold = Math.max(0, f.hold - dt);
  const rising = step(f.glow, lit ? f.level : 0, lit ? GLOW_BRIEF.riseSpeed : GLOW_BRIEF.fadeSpeed, 1, dt, 0.002);
  const spreading = step(f.spread, lit || f.glow.v > 0.004 ? 1 : 0, GLOW_BRIEF.spreadSpeed, 1, dt, 0.002);
  return lit || rising || (spreading && f.glow.v > 0.004);
}

/** How much a flash shows: nothing once it is nearly out. */
export const flashLevel = (f: Flash): number => (f.glow.v > 0.004 ? f.glow.v : 0) * GLOW.amount;

/** The press light of a part, as the lens takes it: where it came up on the glass `g`, its size and strength. */
export const lightVec = (s: Light, g: Geo): Vec4 => [
  g.cx + s.liAt[0],
  g.cy + s.liAt[1],
  clamp(LIGHT.size * 2 * Math.max(g.hx, g.hy), LIGHT.sizeMin, LIGHT.sizeMax),
  LIGHT.strength * Math.max(0, s.li.v),
];

/** The soft light of a choice (lightGlass): a press on an item, or a surface that lands. */
export interface ChoiceFlash extends Flash {
  x: number;
  y: number;
}
export const choiceFlash = (): ChoiceFlash => ({ ...flash(), x: 0, y: 0 });

/** A choice lands at (x, y) from the glass's centre: its light comes up there, and presses add up. */
export function landChoice(f: ChoiceFlash, x = 0, y = 0): void {
  if (reduced()) return;
  f.level = Math.min(Math.max(f.glow.v, 0) + GLOW.select, GLOW.stack);
  f.hold = GLOW.hold;
  f.x = x;
  f.y = y;
}

/** Moves a choice's light: it holds while `held` (and `hold` at least), then fades as it spreads. True while it moves. */
export function stepChoice(f: ChoiceFlash, dt: number, held = false): boolean {
  if (reduced()) {
    f.hold = 0;
    f.level = 0;
  }
  if (held && f.level > 0) f.hold = Math.max(f.hold, dt);
  const lit = f.hold > 0;
  f.hold = Math.max(0, f.hold - dt);
  const rising = step(f.glow, lit ? f.level : 0, lit ? GLOW.riseSpeed : GLOW.fadeSpeed, 1, dt, 0.002);
  const spreading = step(f.spread, lit || f.glow.v > 0.004 ? 1 : 0, GLOW.spreadSpeed, 1, dt, 0.002);
  if (!lit && f.glow.v < 0.004) f.level = 0;
  return lit || rising || (spreading && f.glow.v > 0.004);
}

/** A choice's light on the glass `g`, for an item `h` pixels tall. */
export const choiceVec = (f: ChoiceFlash, g: Geo, h: number): Vec4 => [
  g.cx + f.x,
  g.cy + f.y,
  h * (GLOW.selectReach + GLOW.selectSpread * clamp(f.spread.v)),
  flashLevel(f),
];

/** How far the rim of a frosted surface bends the picture: more on a wider window, 100 px at most. */
export const cardBend = (): number => Math.min(100, 0.065 * window.innerWidth);

/** Smoothstep on 0 to 1. */
export const ease3 = (p: number): number => p * p * (3 - 2 * p);

/** A CSS cubic-bezier as a function of time (Newton's method on x, then y). */
export function bezier(x1: number, y1: number, x2: number, y2: number): (x: number) => number {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const X = (t: number) => ((ax * t + bx) * t + cx) * t;
  const Y = (t: number) => ((ay * t + by) * t + cy) * t;
  const dX = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i++) {
      const d = dX(t);
      if (Math.abs(d) < 1e-6) break;
      t -= (X(t) - x) / d;
    }
    return Y(clamp(t));
  };
}

/** A damped spring from 0 to 1 as a CSS linear() curve, and how long it takes to settle. */
export function springEasing(omega: number, zeta: number, n = 49): { readonly easing: string; readonly ms: number } {
  const wd = omega * Math.sqrt(1 - zeta * zeta);
  const f = (t: number) =>
    1 - Math.exp(-zeta * omega * t) * (Math.cos(wd * t) + ((zeta * omega) / wd) * Math.sin(wd * t));
  let end = 0.05;
  while (end < 3 && (Math.abs(1 - f(end)) > 0.001 || Math.abs(1 - f(end + 0.02)) > 0.001)) end += 0.01;
  const points = Array.from({ length: n }, (_, i) => f((end * i) / (n - 1)).toFixed(4));
  points[n - 1] = "1";
  return { easing: `linear(${points.join(", ")})`, ms: Math.round(end * 1000) };
}

/** The two tempos of a label change (the kit's GlassSwap): `quick` plays Emil Kowalski's timings. */
export const SWAP_TEMPO = {
  default: { swap: 380, swapEase: "cubic-bezier(.2,.8,.2,1)", letter: 400, letterEase: "ease-out" },
  quick: { swap: 250, swapEase: "cubic-bezier(0.23,1,0.32,1)", letter: 250, letterEase: "cubic-bezier(0.23,1,0.32,1)" },
} as const;
export type SwapTempo = keyof typeof SWAP_TEMPO;

/**
 * Plays the entrance of a label inside `element`: its letters (`data-glass-letter`) one by one out of a blur
 * and the dark, or the whole of it rising out of a soft blur. Under reduced motion it fades in.
 */
export function enterLabel(element: Element, tempo: SwapTempo = "default"): void {
  if (typeof element.animate !== "function" || motionMode() === "off") return;
  const t = SWAP_TEMPO[tempo];
  if (reduced()) {
    element.animate([{ opacity: 0 }, { opacity: 1 }], {
      id: "ui-motion",
      duration: 100,
      easing: "ease-out",
      fill: "backwards",
    });
    return;
  }
  const letters = element.querySelectorAll<HTMLElement>("[data-glass-letter]");
  if (letters.length === 0) {
    element.animate(
      [
        { opacity: 0, filter: "blur(3px)", transform: "translateY(4px)" },
        { opacity: 1, filter: "blur(0px)", transform: "none" },
      ],
      { id: "ui-motion", duration: t.swap, easing: t.swapEase, fill: "backwards" },
    );
    return;
  }
  letters.forEach((letter, index) => {
    letter.animate(
      [
        { opacity: 0, filter: "blur(10px) brightness(0)" },
        { opacity: 1, filter: "blur(0px) brightness(1)" },
      ],
      { id: "ui-motion", duration: t.letter, easing: t.letterEase, delay: index * 10, fill: "backwards" },
    );
  });
}

/** A pending icon stays still when motion is reduced. */
export function spinElement(element: Element): () => void {
  if (typeof element.animate !== "function" || reduced()) return () => {};
  const animation = element.animate([{ transform: "rotate(0turn)" }, { transform: "rotate(1turn)" }], {
    id: "ui-motion",
    duration: 800,
    iterations: Infinity,
  });
  return () => animation.cancel();
}

/** Draws a stroke of length 25 or less from its start (a check mark); nothing plays under reduced motion. */
export function drawElement(element: Element): void {
  if (typeof element.animate !== "function" || reduced()) return;
  element.animate(
    [
      { strokeDasharray: "25", strokeDashoffset: "25" },
      { strokeDasharray: "25", strokeDashoffset: "0" },
    ],
    {
      id: "ui-motion",
      duration: 420,
      delay: 120,
      easing: "cubic-bezier(.65,0,.35,1)",
      fill: "backwards",
    },
  );
}
