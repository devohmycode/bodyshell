// A stage: one picture of what lies under its glass, and a canvas that shows every glass on it. Every
// stage of the page draws into one shared WebGL2 context (a browser keeps about 16 at most), then copies
// the result into its own 2D canvas; one animation frame loop moves every part of every stage. Without
// WebGL2, or when the picture cannot be taken, the stage says so (data-glass="css") and the components
// fall back on CSS. Ported from a prototype built on the liquid-glass kit (see motion.ts).
import {
  FAR,
  type Geo,
  type LensProgram,
  type LensSettings,
  LENS_PRESETS,
  type Look,
  makeLens,
  MAXP,
  newTexture,
  type Prim,
  prim,
  type Rgb,
  type Vec4,
} from "./lens.ts";
import { COHESION, ratio } from "./motion.ts";
import { type Picture, takePicture } from "./snapshot.ts";

/**
 * One piece of glass on a stage, or several that move together. `step` moves its springs (true while
 * anything moves), `place` lays it out, `shapes` adds its glasses for the lens; `paint` draws what its
 * glass bends over the picture (a track, a fill), which makes the stage draw the whole picture itself.
 */
export interface Part {
  step(dt: number): boolean;
  place(): void;
  shapes(list: Prim[]): void;
  resize?(width: number, height: number): void;
  paint?(context: CanvasRenderingContext2D): void;
  /** The stage's lean: point, pull, haze; ripple front, ripple strength, ring blur, span. */
  leanField?(): readonly number[] | null;
  /** A picture of its own for the lens to bend instead of the stage's. */
  backTexture?(
    gl: WebGL2RenderingContext,
    canvasWidth: number,
    canvasHeight: number,
    width: number,
    height: number,
  ): WebGLTexture | null;
}

/** Where the stage is: waiting for its picture, showing its glass, or falling back on CSS. */
export type StageState = "wait" | "ready" | "css";

/** A colour of the page, for a canvas and for the lens. */
export interface Color {
  /** As a canvas takes it. */
  readonly css: string;
  /** Red, green and blue from 0 to 1. */
  readonly rgb: Rgb;
  readonly alpha: number;
}

interface Shared {
  readonly canvas: HTMLCanvasElement;
  readonly gl: WebGL2RenderingContext | null;
  lens: LensProgram | null;
  lost: boolean;
}

let shared: Shared | undefined;
const stages = new Set<Stage>();

function sharedGl(): Shared {
  if (shared) return shared;
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", { premultipliedAlpha: true, antialias: false, alpha: true });
  const made: Shared = { canvas, gl, lens: gl ? makeLens(gl) : null, lost: false };
  if (gl) {
    canvas.addEventListener("webglcontextlost", (event) => {
      event.preventDefault();
      made.lost = true;
    });
    canvas.addEventListener("webglcontextrestored", () => {
      made.lens = makeLens(gl);
      made.lost = false;
      for (const stage of stages) stage.restored();
      ask();
    });
  }
  shared = made;
  return made;
}

/** The shared WebGL2 context, once a stage has made it (null without WebGL2). */
export function sharedContext(): WebGL2RenderingContext | null {
  return shared?.gl ?? null;
}

let raf = 0;
let last = 0;
/** Asks for a frame: the loop runs while anything moves, then stops. */
export function ask(): void {
  if (!raf && typeof requestAnimationFrame === "function") raf = requestAnimationFrame(frame);
}
function frame(now: number): void {
  raf = 0;
  const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
  last = now;
  let any = false;
  for (const stage of stages) if (stage.step(dt)) any = true;
  for (const stage of stages) stage.draw();
  if (any) ask();
  else last = 0;
}

// The theme lives on <html> (its classes and style, data-font): when it changes, every picture is taken again.
let themeWatch: MutationObserver | undefined;
let themeTimers: number[] = [];
function watchTheme(on: boolean): void {
  if (on && !themeWatch) {
    themeWatch = new MutationObserver(() => {
      for (const timer of themeTimers) clearTimeout(timer);
      for (const stage of stages) stage.themeChanged(false);
      // Once at once for the tint, then after the page's colour transitions have settled.
      themeTimers = [80, 500].map((delay) =>
        window.setTimeout(() => stages.forEach((stage) => stage.themeChanged(true)), delay),
      );
    });
    themeWatch.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "style", "data-font", "data-theme", "data-glass-flat", "data-surface-effect"],
    });
  } else if (!on && themeWatch) {
    themeWatch.disconnect();
    themeWatch = undefined;
  }
}

let probe: CanvasRenderingContext2D | null | undefined;
/** A colour the browser has resolved, read back from a pixel: the canvas and the lens take it as is. */
function readColor(resolved: string): Color {
  probe ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!probe) return { css: resolved, rgb: [0, 0, 0], alpha: 1 };
  probe.canvas.width = probe.canvas.height = 1;
  probe.clearRect(0, 0, 1, 1);
  probe.fillStyle = "#000000";
  probe.fillStyle = resolved;
  probe.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0, a = 255] = probe.getImageData(0, 0, 1, 1).data;
  return { css: `rgba(${r},${g},${b},${(a / 255).toFixed(3)})`, rgb: [r / 255, g / 255, b / 255], alpha: a / 255 };
}

/** The track of a switch or a slider under its glass: the muted text colour, faint. */
export const TRACK_COLOR = "color-mix(in oklab, var(--muted-foreground) 40%, transparent)";

/** A rectangle in the stage's coordinates. */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export class Stage {
  host: HTMLElement | null = null;
  canvas: HTMLCanvasElement | null = null;
  readonly parts: Part[] = [];
  /** The look of glass where a part does not say otherwise. */
  lens: LensSettings = LENS_PRESETS.clear;
  /** Whether a held glass follows the pointer a little and swings back when let go (the kit's pull). */
  pull = true;
  /** How far the looks of two glasses blend across a bridge. */
  kc: number = COHESION.reachMax;
  state: StageState = "wait";
  /** Whether the page is dark: glass is tinted black then, white otherwise. */
  dark = false;
  visible = true;
  /** Set by a part that paints when what it paints has changed. */
  repaint = false;
  /** The picture under the glass, and its size in CSS pixels. */
  backdrop: HTMLCanvasElement | null = null;
  texSize: [number, number] = [1, 1];
  private context: CanvasRenderingContext2D | null = null;
  private ready = false;
  private flat = false;
  private frost: number | undefined;
  /** Whether the stage had no size when it last meant to take its picture: it takes it once it has one. */
  private sizeless = false;
  private dirty = true;
  private moving = false;
  private fresh = false;
  private texture: WebGLTexture | null = null;
  private composite: HTMLCanvasElement | null = null;
  private job = 0;
  private timer = 0;
  private groups = 0;
  private colors = new Map<string, Color>();
  private sizer: ResizeObserver | null = null;
  private seen: IntersectionObserver | null = null;
  private watcher: MutationObserver | null = null;
  private readonly arrays = {
    box: new Float32Array(MAXP * 4),
    shape: new Float32Array(MAXP * 4),
    opt: new Float32Array(MAXP * 4),
    tint: new Float32Array(MAXP * 4),
    light: new Float32Array(MAXP * 4),
    flash: new Float32Array(MAXP * 4),
    extra: new Float32Array(MAXP * 4),
    look: new Float32Array(MAXP * 4),
    corner: new Float32Array(MAXP * 4),
  };

  get width(): number {
    return this.host?.clientWidth ?? 1;
  }
  get height(): number {
    return this.host?.clientHeight ?? 1;
  }
  /** Whether the stage draws its whole picture itself: when a part paints under its glass. */
  get opaque(): boolean {
    return this.parts.some((part) => typeof part.paint === "function");
  }

  /** Starts drawing into `canvas` over the markup of `host`. */
  attach(host: HTMLElement, canvas: HTMLCanvasElement): void {
    if (this.host) this.detach();
    this.host = host;
    this.canvas = canvas;
    this.context = canvas.getContext("2d");
    this.dark = document.documentElement.classList.contains("dark");
    stages.add(this);
    watchTheme(true);
    this.setState("wait");
    this.sizer = new ResizeObserver(() => this.resize());
    this.sizer.observe(host);
    this.seen = new IntersectionObserver(([entry]) => {
      this.visible = entry?.isIntersecting ?? true;
      if (this.visible) this.mark();
    });
    this.seen.observe(host);
    // What lies under the glass changed (not the glass itself): take the picture again.
    this.watcher = new MutationObserver((records) => {
      for (const record of records) {
        const node = record.target instanceof Element ? record.target : record.target.parentElement;
        if (node === null || (node === host && record.type === "attributes")) continue;
        if (node.closest("[data-glass-skip]") !== null) continue;
        this.schedule(160);
        return;
      }
    });
    this.watcher.observe(host, { subtree: true, childList: true, characterData: true, attributes: true });
    this.readEffects();
    this.resize();
    if (this.flat || !sharedGl().lens) {
      this.fallback();
      return;
    }
    this.snap();
  }

  /** Stops drawing and lets go of everything the stage holds. */
  detach(): void {
    this.sizer?.disconnect();
    this.seen?.disconnect();
    this.watcher?.disconnect();
    this.sizer = this.seen = this.watcher = null;
    clearTimeout(this.timer);
    this.job++;
    if (this.texture && shared?.gl) shared.gl.deleteTexture(this.texture);
    this.texture = null;
    this.backdrop = null;
    this.ready = false;
    this.sizeless = false;
    if (this.host) delete this.host.dataset["glass"];
    if (this.canvas) this.canvas.style.display = "";
    this.host = null;
    this.canvas = null;
    this.context = null;
    stages.delete(this);
    if (stages.size === 0) watchTheme(false);
  }

  /**
   * Puts a part on the stage; the function returned takes it off. A part that moves others (`first`) steps
   * before them, so they measure where it has put them in the same frame.
   */
  add(part: Part, first = false): () => void {
    if (first) this.parts.unshift(part);
    else this.parts.push(part);
    if (this.host) part.resize?.(this.width, this.height);
    this.repaint = true;
    this.mark();
    return () => {
      const index = this.parts.indexOf(part);
      if (index >= 0) this.parts.splice(index, 1);
      this.repaint = true;
      this.mark();
    };
  }

  /** A group number of its own for a part's glass: glasses of one group share their light. */
  group(): number {
    this.groups = (this.groups + 1) % 98;
    return this.groups;
  }

  /** Asks for the stage to be drawn again. */
  mark(): void {
    this.dirty = true;
    ask();
  }

  /** A pointer's place in the stage's coordinates. */
  toBox(event: { readonly clientX: number; readonly clientY: number }): [number, number] {
    const host = this.host;
    if (!host) return [0, 0];
    const box = host.getBoundingClientRect();
    return [event.clientX - box.left - host.clientLeft, event.clientY - box.top - host.clientTop];
  }

  /** An element's rectangle in the stage's coordinates. */
  rectOf(element: Element): Rect {
    const host = this.host;
    if (!host) return { x: 0, y: 0, w: 1, h: 1 };
    const box = host.getBoundingClientRect();
    const rect = element.getBoundingClientRect();
    return {
      x: rect.left - box.left - host.clientLeft,
      y: rect.top - box.top - host.clientTop,
      w: rect.width,
      h: rect.height,
    };
  }

  /** A colour as the stage resolves it (a token such as `var(--primary)`, or any CSS colour). */
  color(value: string): Color {
    const known = this.colors.get(value);
    if (known) return known;
    let resolved = value;
    const canvas = this.canvas;
    if (canvas) {
      canvas.style.color = value;
      resolved = getComputedStyle(canvas).color;
      canvas.style.color = "";
    }
    const color = readColor(resolved);
    this.colors.set(value, color);
    return color;
  }

  /** The glass's tint colour with `cover`: white on a light page, black on a dark one. */
  tint(cover: number): Vec4 {
    return this.dark ? [0, 0, 0, cover] : [1, 1, 1, cover];
  }

  /** One glass for the lens, the stage's lens settings and tint by default. */
  prim(g: Geo, look: Look = {}): Prim {
    const pane = prim(g, look, this.lens, this.dark ? [0, 0, 0] : [1, 1, 1]);
    if (this.frost !== undefined) pane.frost = this.frost;
    return pane;
  }

  /** Takes a picture of what the stage shows now, without putting it under the glass. */
  picture(): Promise<Picture> {
    if (this.flat) return Promise.reject(new Error("Surface effects are disabled"));
    return this.host ? takePicture(this.host) : Promise.reject(new Error("The stage is not on the page"));
  }

  /** Puts a picture taken with `picture()` under the glass, in place of any picture still being taken. */
  show(picture: Picture): void {
    if (this.flat || !this.host) return;
    clearTimeout(this.timer);
    this.job++;
    this.backdrop = picture.canvas;
    this.texSize = [picture.width, picture.height];
    this.fresh = true;
    this.ready = true;
    this.setState("ready");
    this.mark();
  }

  // The host may suppress glass without unmounting a focused or open control.
  private readEffects(): void {
    const root = document.documentElement;
    this.flat = root.hasAttribute("data-glass-flat");
    const blur = Number.parseFloat(root.style.getPropertyValue("--surface-blur"));
    this.frost = root.dataset["surfaceEffect"] === "glass" && blur >= 8 && blur <= 40 ? blur : undefined;
  }

  /** The page's theme changed: forget its colours and, once it has settled, take the picture again. */
  themeChanged(settled: boolean): void {
    const wasFlat = this.flat;
    this.readEffects();
    if (this.flat !== wasFlat) {
      if (this.flat || !sharedGl().lens) this.fallback();
      else {
        this.setState("wait");
        if (this.canvas) this.canvas.style.display = "";
      }
      this.resize();
    }
    this.colors.clear();
    this.dark = document.documentElement.classList.contains("dark");
    this.repaint = true;
    this.mark();
    if (settled && this.state !== "css") this.snap();
  }

  /** The shared context came back: every texture is made again. */
  restored(): void {
    this.texture = null;
    this.fresh = this.backdrop !== null;
    this.dirty = true;
  }

  step(dt: number): boolean {
    this.moving = false;
    for (const part of this.parts) if (part.step(dt)) this.moving = true;
    return this.moving;
  }

  draw(): void {
    for (const part of this.parts) part.place();
    this.render();
  }

  private setState(state: StageState): void {
    this.state = state;
    if (this.host) this.host.dataset["glass"] = state;
  }

  private resize(): void {
    const canvas = this.canvas;
    if (!this.host || !canvas) return;
    const scale = ratio();
    canvas.width = this.flat ? 1 : Math.max(1, Math.round(this.width * scale));
    canvas.height = this.flat ? 1 : Math.max(1, Math.round(this.height * scale));
    for (const part of this.parts) part.resize?.(this.width, this.height);
    if ((this.ready || this.sizeless) && this.state !== "css") this.schedule(160);
    this.mark();
  }

  private fallback(): void {
    if (this.texture && shared?.gl) shared.gl.deleteTexture(this.texture);
    this.texture = null;
    this.backdrop = null;
    this.composite = null;
    this.ready = false;
    // A picture still being taken would mark the stage ready again.
    clearTimeout(this.timer);
    this.job++;
    this.setState("css");
    if (this.canvas) this.canvas.style.display = "none";
  }

  private schedule(delay: number): void {
    // A stage on CSS glass takes no picture: what changes under it (a toast's words for a screen reader, a
    // page turned by a sweep) would otherwise mark it ready with no glass to draw.
    if (this.state === "css") return;
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.snap(), delay);
  }

  private snap(): void {
    this.snapshot().catch((error: unknown) => {
      console.warn(error);
      this.fallback();
    });
  }

  private async snapshot(): Promise<void> {
    const host = this.host;
    if (!host) return;
    // A stage with no size (hidden, or in a closed panel) takes no picture: it keeps the one it has, or stays
    // "wait", until the size watcher sees it get a size again.
    this.sizeless = host.clientWidth === 0 || host.clientHeight === 0;
    if (this.sizeless) return;
    const job = ++this.job;
    const picture = await takePicture(host);
    if (job !== this.job || this.host !== host) return;
    this.backdrop = picture.canvas;
    this.texSize = [picture.width, picture.height];
    this.fresh = true;
    this.ready = true;
    this.setState("ready");
    this.mark();
    // The layout may have moved while the picture was taken (fonts, a scrollbar): take it again.
    if (host.clientWidth !== picture.width || host.clientHeight !== picture.height) this.schedule(0);
  }

  /** The texture: the picture, with what the parts paint over it (a slide's track). */
  private upload(gl: WebGL2RenderingContext): void {
    let source: HTMLCanvasElement | null = this.backdrop;
    if (!source) return;
    const painters = this.parts.filter((part) => typeof part.paint === "function");
    if (painters.length) {
      const composite = (this.composite ??= document.createElement("canvas"));
      if (composite.width !== source.width || composite.height !== source.height) {
        composite.width = source.width;
        composite.height = source.height;
      }
      const context = composite.getContext("2d");
      if (context) {
        context.setTransform(1, 0, 0, 1, 0, 0);
        context.clearRect(0, 0, composite.width, composite.height);
        context.drawImage(source, 0, 0);
        context.setTransform(composite.width / this.texSize[0], 0, 0, composite.height / this.texSize[1], 0, 0);
        for (const part of painters) part.paint?.(context);
        source = composite;
      }
    }
    this.texture ??= newTexture(gl);
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.generateMipmap(gl.TEXTURE_2D);
  }

  private render(): void {
    const gl = shared?.gl;
    const lens = shared?.lens;
    const canvas = this.canvas;
    const context = this.context;
    if (!shared || !gl || !lens || shared.lost || !canvas || !context) return;
    if (!this.ready || this.state === "css" || !this.visible) return;
    const repaint = this.repaint && this.opaque;
    if (!this.dirty && !this.moving && !this.fresh && !repaint) return;
    try {
      if (this.fresh || repaint || !this.texture) this.upload(gl);
    } catch (error) {
      console.warn(error);
      this.fallback();
      return;
    }
    this.fresh = false;
    this.repaint = false;
    this.dirty = false;
    const list: Prim[] = [];
    for (const part of this.parts) part.shapes(list);
    const count = Math.max(1, Math.min(list.length, MAXP));
    const a = this.arrays;
    for (let index = 0; index < MAXP; index++) {
      const p = list[index] ?? FAR;
      const at = index * 4;
      a.box.set([p.x, p.y, p.hx, p.hy], at);
      a.shape.set([p.r, p.k, p.group, p.bevel], at);
      a.opt.set([p.bend, p.mag, p.disp, p.frost], at);
      a.tint.set(p.tint, at);
      a.light.set(p.light, at);
      a.flash.set(p.flash, at);
      a.extra.set([p.cross, p.halo, p.shadow, p.neck[1]], at);
      a.look.set([p.shine, p.sat, p.alpha, p.neck[0]], at);
      a.corner.set(p.corners, at);
    }
    const u = lens.uniforms;
    const width = this.width;
    const height = this.height;
    const cw = canvas.width;
    const ch = canvas.height;
    // The shared canvas is as large as the largest stage; this one draws in its bottom-left corner.
    if (shared.canvas.width < cw || shared.canvas.height < ch) {
      shared.canvas.width = Math.max(shared.canvas.width, cw);
      shared.canvas.height = Math.max(shared.canvas.height, ch);
    }
    gl.useProgram(lens.program);
    gl.viewport(0, 0, cw, ch);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(u.uSize, width, height);
    gl.uniform1f(u.uDpr, cw / width);
    gl.uniform2f(u.uTexSize, this.texSize[0], this.texSize[1]);
    gl.uniform1f(u.uKc, this.kc);
    gl.uniform1f(u.uOpaque, this.opaque ? 1 : 0);
    gl.uniform1i(u.uN, count);
    gl.uniform4fv(u.uBox, a.box);
    gl.uniform4fv(u.uShape, a.shape);
    gl.uniform4fv(u.uOpt, a.opt);
    gl.uniform4fv(u.uTintC, a.tint);
    gl.uniform4fv(u.uLight, a.light);
    gl.uniform4fv(u.uFlash, a.flash);
    gl.uniform4fv(u.uExtra, a.extra);
    gl.uniform4fv(u.uLook, a.look);
    gl.uniform4fv(u.uCorner, a.corner);
    // A part may lean the picture, or hand the stage a picture of its own to bend.
    const field = this.parts.find((part) => typeof part.leanField === "function")?.leanField?.() ?? [
      0, 0, 0, 0, 0, 0, 0, 1,
    ];
    gl.uniform4f(u.uField, field[0] ?? 0, field[1] ?? 0, field[2] ?? 0, field[3] ?? 0);
    gl.uniform4f(u.uField2, field[4] ?? 0, field[5] ?? 0, field[6] ?? 0, field[7] ?? 1);
    let back = this.texture;
    for (const part of this.parts) {
      const own = part.backTexture?.(gl, cw, ch, width, height);
      if (own) back = own;
    }
    gl.useProgram(lens.program);
    gl.viewport(0, 0, cw, ch);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, back);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    context.clearRect(0, 0, cw, ch);
    context.drawImage(shared.canvas, 0, shared.canvas.height - ch, cw, ch, 0, 0, cw, ch);
  }
}
