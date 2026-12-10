// The motion of liquid glass: springs, and the values a glass button answers the pointer with.
// The values are those of the liquid-glass kit (engine.ts, glass-layer.tsx, glass-action-button.tsx,
// glass-button-group.tsx, glass-slide-to-confirm.tsx; MIT, Copyright (c) 2026 Bilal Abdullah Gürşen,
// https://github.com/bilalgursen/liquid-glass). Its pull and press light are those of Glass HQ's
// liquid-glass 0.0.2 (MIT, Copyright (c) 2026 Glass HQ, https://github.com/Glass-HQ/liquid-glass).
// THIRD_PARTY_NOTICES.md holds both notices.

const TAU = Math.PI * 2;
const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
const lerp = (from, to, t) => from + (to - from) * t;
/** Smoothstep: 0 below `from`, 1 above `to`, an S between. */
const smooth = (from, to, x) => {
  const t = clamp((x - from) / (to - from));
  return t * t * (3 - 2 * t);
};
/** The pixel ratio pictures are drawn at, 2 at most. */
const ratio = () => Math.min(globalThis.devicePixelRatio || 1, 2);

let motionQuery;
/** Whether the system asks for less motion: every spring then sits at its target. */
function reduced() {
  if (typeof matchMedia !== "function") return false;
  motionQuery ??= matchMedia("(prefers-reduced-motion: reduce)");
  return motionQuery.matches;
}

/**
 * A spring's angular frequency and damping ratio.
 * @typedef {readonly [omega: number, zeta: number]} Tune
 */

const PRESS_SCALE = 1.08;
const HOVER_SCALE = 1.04;
const HOVER_GROW = 0.08;
const MAX_GROW_PX = 6;
const SPR = {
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
};
const PULL = {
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
};
const GLOW = {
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
};
const GLOW_SMALL = { ...GLOW, reach: 0.7, spread: 0.7, riseSpeed: 24 };
const GLOW_BRIEF = { hold: 0.05, riseSpeed: 90, fadeSpeed: 11, spreadSpeed: 10 };
const LIGHT = { strength: 0.3, size: 0.9, sizeMin: 36, sizeMax: 180, rise: 0.24, riseBounce: 0.2, fade: 0.42 };
const COHESION = { reach: 1.2, reachMin: 2, reachMax: 6, light: 0.07 };
const DROPLET_GAP = 0.25;
const PULSE = 0.16;
const NOD_AT = 0.15;

/** How far past its limit a pull goes: less and less, never past `limit`. */
const rubberBand = (offset, limit, resistance) =>
  limit > 0 ? Math.sign(offset) * limit * (1 - 1 / ((Math.abs(offset) * resistance) / limit + 1)) : 0;

/**
 * A value on a spring: where it is and how fast it moves.
 * @typedef {object} Spring
 * @property {number} v
 * @property {number} vel
 */
const spring = (v = 0) => ({ v, vel: 0 });

/**
 * Moves a damped spring towards `target` over `dt` seconds; false once it rests. Under reduced motion
 * every spring is at its target at once.
 */
function step(s, target, omega, zeta, dt, eps) {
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

/**
 * The press light of a control: where it came up on the glass, and how lit it is.
 * @typedef {object} Light
 * @property {Spring} li
 * @property {[number, number]} liAt
 */
const light = () => ({ li: spring(), liAt: [0, 0] });

/** The press light comes up where a press lands (or at the centre from the keys) and stays there. */
const stepLight = (s, on, dt) =>
  step(s.li, on ? 1 : 0, TAU / (on ? LIGHT.rise : LIGHT.fade), on ? 1 - LIGHT.riseBounce : 1, dt, 0.002);

/**
 * A soft flash of light (the kit's lightGlass) that comes up, holds briefly and fades as it spreads.
 * @typedef {object} Flash
 * @property {Spring} glow
 * @property {Spring} spread
 * @property {number} hold
 * @property {number} level
 */
const flash = () => ({ glow: spring(), spread: spring(), hold: 0, level: 0 });

/** A brief flash: up at the brief speeds while it holds, then down; true while it moves. */
function stepBriefFlash(f, dt) {
  const lit = f.hold > 0;
  f.hold = Math.max(0, f.hold - dt);
  const rising = step(f.glow, lit ? f.level : 0, lit ? GLOW_BRIEF.riseSpeed : GLOW_BRIEF.fadeSpeed, 1, dt, 0.002);
  const spreading = step(f.spread, lit || f.glow.v > 0.004 ? 1 : 0, GLOW_BRIEF.spreadSpeed, 1, dt, 0.002);
  return lit || rising || (spreading && f.glow.v > 0.004);
}

/** How much a flash shows: nothing once it is nearly out. */
const flashLevel = (f) => (f.glow.v > 0.004 ? f.glow.v : 0) * GLOW.amount;

/** The press light of a part, as the lens takes it: where it came up on the glass `g`, its size and strength. */
const lightVec = (s, g) => [
  g.cx + s.liAt[0],
  g.cy + s.liAt[1],
  clamp(LIGHT.size * 2 * Math.max(g.hx, g.hy), LIGHT.sizeMin, LIGHT.sizeMax),
  LIGHT.strength * Math.max(0, s.li.v),
];

/**
 * The soft light of a choice (lightGlass): a press on an item, or a surface that lands.
 * @typedef {Flash & object} ChoiceFlash
 * @property {number} x
 * @property {number} y
 */
const choiceFlash = () => ({ ...flash(), x: 0, y: 0 });

/** A choice lands at (x, y) from the glass's centre: its light comes up there, and presses add up. */
function landChoice(f, x = 0, y = 0) {
  if (reduced()) return;
  f.level = Math.min(Math.max(f.glow.v, 0) + GLOW.select, GLOW.stack);
  f.hold = GLOW.hold;
  f.x = x;
  f.y = y;
}

/** Moves a choice's light: it holds while `held` (and `hold` at least), then fades as it spreads. True while it moves. */
function stepChoice(f, dt, held = false) {
  if (held && f.level > 0) f.hold = Math.max(f.hold, dt);
  const lit = f.hold > 0;
  f.hold = Math.max(0, f.hold - dt);
  const rising = step(f.glow, lit ? f.level : 0, lit ? GLOW.riseSpeed : GLOW.fadeSpeed, 1, dt, 0.002);
  const spreading = step(f.spread, lit || f.glow.v > 0.004 ? 1 : 0, GLOW.spreadSpeed, 1, dt, 0.002);
  if (!lit && f.glow.v < 0.004) f.level = 0;
  return lit || rising || (spreading && f.glow.v > 0.004);
}

/** A choice's light on the glass `g`, for an item `h` pixels tall. */
const choiceVec = (f, g, h) => [
  g.cx + f.x,
  g.cy + f.y,
  h * (GLOW.selectReach + GLOW.selectSpread * clamp(f.spread.v)),
  flashLevel(f),
];

/** How far the rim of a frosted surface bends the picture: more on a wider window, 100 px at most. */
const cardBend = () => Math.min(100, 0.065 * window.innerWidth);

/** Smoothstep on 0 to 1. */
const ease3 = (p) => p * p * (3 - 2 * p);

/** A CSS cubic-bezier as a function of time (Newton's method on x, then y). */
function bezier(x1, y1, x2, y2) {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const X = (t) => ((ax * t + bx) * t + cx) * t;
  const Y = (t) => ((ay * t + by) * t + cy) * t;
  const dX = (t) => (3 * ax * t + 2 * bx) * t + cx;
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
function springEasing(omega, zeta, n = 49) {
  const wd = omega * Math.sqrt(1 - zeta * zeta);
  const f = (t) => 1 - Math.exp(-zeta * omega * t) * (Math.cos(wd * t) + ((zeta * omega) / wd) * Math.sin(wd * t));
  let end = 0.05;
  while (end < 3 && (Math.abs(1 - f(end)) > 0.001 || Math.abs(1 - f(end + 0.02)) > 0.001)) end += 0.01;
  const points = Array.from({ length: n }, (_, i) => f((end * i) / (n - 1)).toFixed(4));
  points[n - 1] = "1";
  return { easing: `linear(${points.join(", ")})`, ms: Math.round(end * 1000) };
}

/** The two tempos of a label change (the kit's GlassSwap): `quick` plays Emil Kowalski's timings. */
const SWAP_TEMPO = {
  default: { swap: 380, swapEase: "cubic-bezier(.2,.8,.2,1)", letter: 400, letterEase: "ease-out" },
  quick: { swap: 250, swapEase: "cubic-bezier(0.23,1,0.32,1)", letter: 250, letterEase: "cubic-bezier(0.23,1,0.32,1)" },
};
/**
 * @typedef {keyof typeof SWAP_TEMPO} SwapTempo
 */

/**
 * Plays the entrance of a label inside `element`: its letters (`data-glass-letter`) one by one out of a blur
 * and the dark, or the whole of it rising out of a soft blur. Under reduced motion it fades in.
 */
function enterLabel(element, tempo = "default") {
  if (typeof element.animate !== "function") return;
  const t = SWAP_TEMPO[tempo];
  if (reduced()) {
    element.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, easing: "ease-out", fill: "backwards" });
    return;
  }
  const letters = element.querySelectorAll("[data-glass-letter]");
  if (letters.length === 0) {
    element.animate(
      [
        { opacity: 0, filter: "blur(3px)", transform: "translateY(4px)" },
        { opacity: 1, filter: "blur(0px)", transform: "none" },
      ],
      { duration: t.swap, easing: t.swapEase, fill: "backwards" },
    );
    return;
  }
  letters.forEach((letter, index) => {
    letter.animate(
      [
        { opacity: 0, filter: "blur(10px) brightness(0)" },
        { opacity: 1, filter: "blur(0px) brightness(1)" },
      ],
      { duration: t.letter, easing: t.letterEase, delay: index * 10, fill: "backwards" },
    );
  });
}

/** Turns an icon once every 0.8 s; under reduced motion it breathes instead. The function returned stops it. */
function spinElement(element) {
  if (typeof element.animate !== "function") return () => {};
  const animation = reduced()
    ? element.animate([{ opacity: 1 }, { opacity: 0.35 }, { opacity: 1 }], { duration: 1600, easing: "ease-in-out", iterations: Infinity })
    : element.animate([{ transform: "rotate(0turn)" }, { transform: "rotate(1turn)" }], { duration: 800, iterations: Infinity });
  return () => animation.cancel();
}

/** Draws a stroke of length 25 or less from its start (a check mark); nothing plays under reduced motion. */
function drawElement(element) {
  if (typeof element.animate !== "function" || reduced()) return;
  element.animate([{ strokeDasharray: "25", strokeDashoffset: "25" }, { strokeDasharray: "25", strokeDashoffset: "0" }], {
    duration: 420,
    delay: 120,
    easing: "cubic-bezier(.65,0,.35,1)",
    fill: "backwards",
  });
}
