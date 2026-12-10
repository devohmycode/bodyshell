// Menus that swell: a glass button that opens into a frosted surface. The trigger is a glass button; the
// surface is card glass (frost 10.25 px, saturation 1.5, tint 0.6, no rim light, a CSS shadow). A mouse press
// only swells the trigger; it opens on release over it. Keys open and close at once, with no motion (the
// liquid-glass kit's glass-popup.tsx; see motion.ts). `Popup` holds what every popup shares: the trigger's
// press, the light of a press and of a choice on the surface, the items and their keys. `MorphPopup` is the
// Dropdown Menu's and the Popover's: the button's glass grows over it into the surface, and folds back.
import { buttonLook, type Geo, type Look, mixLook, type Prim, surfaceLook } from "./lens.ts";
import {
  choiceFlash,
  choiceVec,
  clamp,
  enterLabel,
  flashLevel,
  landChoice,
  lerp,
  light,
  lightVec,
  PULSE,
  reduced,
  smooth,
  spring,
  step,
  stepChoice,
  stepLight,
} from "./motion.ts";
import { bindPress, listen, Press, type PressGeo } from "./press.ts";
import { ask, type Part, type Stage } from "./stage.ts";

/** The elements of a popup: its positioned root, the trigger and its wrapper, the surface and its list. */
export interface PopupElements {
  readonly root: HTMLElement;
  readonly trigger: HTMLButtonElement;
  /** The trigger's wrapper, measured where the trigger rests. */
  readonly wrap: HTMLElement;
  readonly panel: HTMLElement;
  readonly list: HTMLElement;
  /** A box that follows the surface's glass and casts its shadow. */
  readonly shadow: HTMLElement | null;
}

/** A glass on the stage with its full size and corner radius. */
export interface SurfaceGeo extends Geo {
  w: number;
  h: number;
  r: number;
}

const ITEMS = "[role=option],[role=menuitem],[role=menuitemcheckbox],[role=menuitemradio]";
const disabled = (item: Element) => item.getAttribute("aria-disabled") === "true";

export abstract class Popup implements Part {
  readonly stage: Stage;
  readonly root: HTMLElement;
  readonly trigger: HTMLButtonElement;
  readonly wrap: HTMLElement;
  readonly panel: HTMLElement;
  readonly list: HTMLElement;
  readonly shadow: HTMLElement | null;
  readonly pr = new Press();
  /** The light group of the trigger and the surface. */
  readonly group: number;
  tw = 1;
  th = 48;
  trest: [number, number] = [0, 0];
  isOpen = false;
  /** Whether this opening or closing plays no motion (from the keys, or under reduced motion). */
  instant = false;
  readonly light = light();
  held = false;
  readonly fl = choiceFlash();
  /** The height of the item last pressed: the size of its light. */
  ih = 40;
  hi = -1;
  /** Told when it opens or closes. */
  onOpenChange: (open: boolean) => void = () => {};
  /** A select opens on its selected item; a menu on its first. */
  protected opensOnSelected = false;
  private readonly off: () => void;

  constructor(stage: Stage, elements: PopupElements) {
    this.stage = stage;
    this.group = stage.group();
    ({
      root: this.root,
      trigger: this.trigger,
      wrap: this.wrap,
      panel: this.panel,
      list: this.list,
      shadow: this.shadow,
    } = elements);
    const unbind = bindPress(this.trigger, this.pr, stage, { keys: true, geo: () => this.pr.g });
    const trigger = listen(this.trigger);
    // A click the press let through opens or closes it; from the keys (no pointer) at once.
    trigger.on("click", (e) => {
      if (e.defaultPrevented) return;
      if (this.isOpen) this.close(e.detail === 0);
      else this.open(e.detail === 0);
    });
    trigger.on("keydown", (e) => {
      if (!this.isOpen && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
        e.preventDefault();
        this.open(true, e.key === "ArrowUp" ? -1 : 0);
      }
    });
    const panel = listen(this.panel);
    // A press on the surface lights it there; a press on an item also lets in the soft light of a choice.
    panel.on("pointerdown", (e) => {
      if (e.button !== 0) return;
      const g = this.surfaceG();
      if (!g) return;
      const p = stage.toBox(e);
      this.held = true;
      this.light.liAt = [p[0] - g.cx, p[1] - g.cy];
      const item =
        e.target instanceof Element
          ? e.target.closest<HTMLElement>(`${ITEMS},[data-glass-close]`)
          : null;
      if (item && !disabled(item)) {
        this.ih = item.offsetHeight;
        landChoice(this.fl, this.light.liAt[0], this.light.liAt[1]);
      }
      ask();
    });
    for (const type of ["pointerup", "pointercancel", "pointerleave"] as const) {
      panel.on(type, () => {
        this.held = false;
        ask();
      });
    }
    panel.on("pointermove", (e) => {
      const item = e.target instanceof Element ? e.target.closest(ITEMS) : null;
      const index = item ? this.items.indexOf(item as HTMLElement) : -1;
      if (index >= 0 && index !== this.hi && item && !disabled(item)) this.highlight(index, false);
    });
    panel.on("click", (e) => {
      const item = e.target instanceof Element ? e.target.closest<HTMLElement>(ITEMS) : null;
      if (item && this.panel.contains(item) && !disabled(item)) this.choose(item, e.detail === 0);
    });
    panel.on("keydown", (e) => this.keys(e));
    // A press outside closes it, with the motion played back.
    const page = listen(document);
    page.on("pointerdown", (e) => {
      const target = e.target instanceof Node ? e.target : null;
      if (this.isOpen && !this.panel.contains(target) && !this.trigger.contains(target))
        this.close(false);
    });
    this.off = () => {
      unbind();
      trigger.off();
      panel.off();
      page.off();
    };
  }

  dispose(): void {
    this.off();
    this.trigger.style.translate = "";
    this.trigger.style.scale = "";
  }

  /** The items of the main list, in order. */
  get items(): HTMLElement[] {
    return Array.from(this.list.querySelectorAll<HTMLElement>(ITEMS));
  }

  enabled(): HTMLElement[] {
    return this.items.filter((item) => !disabled(item));
  }

  highlight(index: number, focus = true): void {
    this.hi = index;
    const items = this.items;
    items.forEach((item, j) => item.toggleAttribute("data-highlighted", j === index));
    if (focus) items[index]?.focus({ preventScroll: true });
  }

  keys(e: KeyboardEvent): void {
    const enabled = this.enabled();
    const items = this.items;
    const now = items[this.hi];
    const current = now ? enabled.indexOf(now) : -1;
    const move = (to: number) => {
      e.preventDefault();
      const next = enabled[(to + enabled.length) % enabled.length];
      if (next) this.highlight(items.indexOf(next));
    };
    if (e.key === "ArrowDown") move(current + 1);
    else if (e.key === "ArrowUp") move(current - 1);
    else if (e.key === "Home") move(0);
    else if (e.key === "End") move(enabled.length - 1);
    else if (e.key === "Escape" || e.key === "Tab") {
      e.preventDefault();
      this.close(true);
    } else if (
      (e.key === "Enter" || e.key === " ") &&
      e.target instanceof HTMLElement &&
      e.target.matches(ITEMS)
    ) {
      // An item is chosen from the keys as by a click (with no pointer: at once).
      e.preventDefault();
      e.target.click();
    } else if (e.key.length === 1 && /\S/.test(e.key)) {
      const key = e.key.toLowerCase();
      for (let j = 0; j < enabled.length; j++) {
        const item = enabled[(current + 1 + j) % enabled.length];
        if (item && (item.textContent ?? "").trim().toLowerCase().startsWith(key)) {
          this.highlight(items.indexOf(item));
          break;
        }
      }
    }
  }

  open(instant: boolean, at = 0): void {
    if (this.isOpen) return;
    this.isOpen = true;
    this.instant = instant || reduced();
    this.trigger.setAttribute("aria-expanded", "true");
    this.panel.hidden = false;
    this.root.dataset["state"] = "open";
    this.onOpen();
    const enabled = this.enabled();
    const items = this.items;
    const selected = items.findIndex(
      (item) =>
        item.getAttribute("aria-selected") === "true" ||
        item.getAttribute("aria-checked") === "true",
    );
    const first = at < 0 ? enabled[enabled.length - 1] : enabled[0];
    this.highlight(
      selected >= 0 && this.opensOnSelected ? selected : first ? items.indexOf(first) : -1,
    );
    this.onOpenChange(true);
    ask();
  }

  close(instant: boolean, refocus = true): void {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.instant = instant || reduced();
    this.trigger.setAttribute("aria-expanded", "false");
    this.root.dataset["state"] = "closing";
    this.onClose();
    if (refocus) this.trigger.focus({ preventScroll: true });
    this.onOpenChange(false);
    ask();
  }

  /** Called once the glass is back in the trigger. */
  closed(): void {
    this.panel.hidden = true;
    delete this.root.dataset["state"];
    for (const item of this.items) item.removeAttribute("data-highlighted");
    this.hi = -1;
    if (!reduced()) this.pr.hoverFor = PULSE;
  }

  choose(_item: HTMLElement, _instant: boolean): void {}
  onOpen(): void {}
  onClose(): void {}
  surfaceG(): Geo | null {
    return null;
  }

  abstract step(dt: number): boolean;
  abstract place(): void;
  abstract shapes(list: Prim[]): void;

  stepCommon(dt: number): boolean {
    let m = false;
    const r = this.stage.rectOf(this.wrap);
    this.tw = r.w;
    this.th = r.h;
    this.trest = [r.x + r.w / 2, r.y + r.h / 2];
    if (
      this.pr.step(
        dt,
        this.tw,
        this.th,
        this.trest[0],
        this.trest[1],
        this.stage.pull && !this.isOpen,
      )
    )
      m = true;
    if (stepLight(this.light, this.held, dt)) m = true;
    if (stepChoice(this.fl, dt, this.held)) m = true;
    return m;
  }

  placeTrigger(): PressGeo {
    const g = this.pr.geo(this.tw, this.th, this.trest[0], this.trest[1]);
    this.trigger.style.translate = `${this.pr.px.v.toFixed(2)}px ${this.pr.py.v.toFixed(2)}px`;
    this.trigger.style.scale = `${(this.pr.scale.v * g.sx).toFixed(4)} ${(this.pr.scale.v * g.sy).toFixed(4)}`;
    return g;
  }

  /** The light of a choice on the surface `g`, `amount` of it. */
  choiceFlash(g: Geo, amount = 1): readonly [number, number, number, number] {
    const v = choiceVec(this.fl, g, this.ih);
    return [v[0], v[1], v[2], v[3] * amount];
  }

  /** Whether a choice's light shows now. */
  get choosing(): boolean {
    return flashLevel(this.fl) > 0;
  }

  /** The look of the trigger's glass, with the stage's tint. */
  buttonLook(): Look {
    return { ...buttonLook(this.th), tint: this.stage.tint(0.6) };
  }

  /** The look of the surface's glass, `card` of the way from the trigger's, with the stage's tint. */
  surfaceLook(card = 1): Look {
    const look =
      card >= 1 ? surfaceLook(this.th) : mixLook(buttonLook(this.th), surfaceLook(this.th), card);
    return { ...look, tint: this.stage.tint(0.6) };
  }

  /** The press light on the surface `g`. */
  lightOn(g: Geo): readonly [number, number, number, number] {
    return lightVec(this.light, g);
  }

  /** The surface's drop shadow is CSS, on a box that follows its glass. */
  shadowTo(g: Geo | null, r = 0, out = 0): void {
    const el = this.shadow;
    if (!el) return;
    if (!g || out <= 0.001) {
      el.style.opacity = "0";
      return;
    }
    const parent = el.offsetParent instanceof HTMLElement ? el.offsetParent : this.root;
    const o = this.stage.rectOf(parent);
    const x = g.cx - g.hx - o.x - parent.clientLeft;
    const y = g.cy - g.hy - o.y - parent.clientTop;
    el.style.cssText = `left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${(2 * g.hx).toFixed(1)}px;height:${(2 * g.hy).toFixed(1)}px;border-radius:${r.toFixed(1)}px;opacity:${out.toFixed(3)}`;
  }
}

/**
 * The Dropdown Menu's and the Popover's motion. The press throws the button (`way` +1 down for a menu that
 * comes from above, -1 up for a popover from below); the surface grows from the button's box on two springs,
 * one axis leading, carried past its place and dropped back, its corners rounding late to `radius`; its glass
 * turns from the button's into the card's (the kit's MORPH, glass-popup.tsx).
 */
export class MorphPopup extends Popup {
  readonly way: number;
  readonly radius: number;
  private readonly rc = spring();
  private readonly op = spring();
  private readonly cr = spring();
  private readonly calm = spring();
  private readonly drop = spring();
  private since = 0;
  private sg: (SurfaceGeo & { card: number }) | null = null;
  private body: PressGeo | null = null;
  private closeAt = 0;
  private readonly offMorph: () => void;

  constructor(stage: Stage, elements: PopupElements, way: number, radius: number) {
    super(stage, elements);
    this.way = way;
    this.radius = radius;
    const panel = listen(this.panel);
    // A choice in the surface closes it; its own click does the rest.
    panel.on("click", (e) => {
      if (e.target instanceof Element && e.target.closest("[data-glass-close]")) this.close(false);
    });
    // Focus leaving the surface closes it.
    panel.on("focusout", (e) => {
      const to = e.relatedTarget instanceof Node ? e.relatedTarget : null;
      if (this.isOpen && to && !this.panel.contains(to) && to !== this.trigger)
        this.close(false, false);
    });
    this.offMorph = panel.off;
  }

  override dispose(): void {
    this.offMorph();
    super.dispose();
  }

  override onOpen(): void {
    // Reopened while it closes, it carries on from there: no throw, no wait.
    const mid = this.calm.v > 0.004 || this.op.v > 0.004;
    this.since = mid ? 0.2 : 0;
    if (!mid && !this.instant) this.rc.vel += 1;
    // The button lets go of its label and its icons at once.
    this.trigger.dataset["away"] = "";
    if (this.instant)
      for (const s of [this.op, this.cr, this.calm, this.drop]) Object.assign(s, { v: 1, vel: 0 });
    this.panel.querySelector<HTMLElement>("[data-glass-close]")?.focus({ preventScroll: true });
  }

  override onClose(): void {
    this.closeAt = performance.now();
    if (this.instant) {
      for (const s of [this.op, this.cr, this.calm, this.drop]) Object.assign(s, { v: 0, vel: 0 });
      this.closed();
    }
  }

  override closed(): void {
    super.closed();
    this.pr.hoverFor = 0;
    // The label comes back letter by letter, the icons rise in.
    delete this.trigger.dataset["away"];
    for (const child of Array.from(this.trigger.children)) enterLabel(child);
  }

  override choose(item: HTMLElement): void {
    if (!item.hasAttribute("aria-haspopup")) this.close(false);
  }

  /** A menu takes the menu keys; a popover with no items lets Tab move through it (leaving it closes it). */
  override keys(e: KeyboardEvent): void {
    if (this.items.length > 0) super.keys(e);
    else if (e.key === "Escape") {
      e.preventDefault();
      this.close(true);
    }
  }

  override surfaceG(): Geo | null {
    return this.sg;
  }

  step(dt: number): boolean {
    let m = this.stepCommon(dt);
    if (step(this.rc, 0, 17.5 / Math.sqrt(8), 0.6, dt, 0.003)) m = true;
    if (this.isOpen && !this.instant) {
      this.since += dt;
      if (this.since >= 0.1) {
        if (step(this.op, 1, 30, 1, dt, 5e-4)) m = true;
        if (step(this.cr, 1, 16, 0.58, dt, 5e-4)) m = true;
        if (step(this.calm, 1, 12, 1, dt, 5e-4)) m = true;
      }
      if (this.since >= 0.2 && step(this.drop, 1, 9, 1, dt, 5e-4)) m = true;
      if (this.since < 0.25) m = true;
    } else if (!this.isOpen && !this.instant && !this.panel.hidden) {
      for (const s of [this.op, this.cr, this.calm, this.drop]) step(s, 0, 14, 1, dt, 1e-4);
      if (Math.max(this.op.v, this.cr.v, this.calm.v, this.drop.v) < 0.004) {
        for (const s of [this.op, this.cr, this.calm, this.drop])
          Object.assign(s, { v: 0, vel: 0 });
        this.closed();
      }
      m = true;
    }
    return m;
  }

  place(): void {
    const g = this.placeTrigger();
    const throwY = this.way * 80 * this.rc.v;
    const b = (this.body = { ...g, cy: g.cy + throwY });
    this.trigger.style.translate = `${this.pr.px.v.toFixed(2)}px ${(this.pr.py.v + throwY).toFixed(2)}px`;
    if (this.panel.hidden) {
      this.sg = null;
      this.shadowTo(null);
      return;
    }
    const C = this.stage.rectOf(this.panel);
    const ccx = C.x + C.w / 2;
    const ccy = C.y + C.h / 2;
    const tall = Math.abs(C.h - 2 * b.hy) >= Math.abs(C.w - 2 * b.hx);
    const lead = this.op.v;
    const follow = this.cr.v;
    const drop = this.drop.v;
    const ax = tall ? follow : lead;
    const ay = tall ? lead : follow;
    const hx = Math.max(1, lerp(b.hx, C.w / 2, ax));
    const hy = Math.max(1, lerp(b.hy, C.h / 2, ay));
    const cx = lerp(b.cx, ccx, ax);
    const cy = lerp(b.cy, ccy, ay) - this.way * 60 * (ay - Math.min(drop, ay));
    const r = Math.min(lerp(Math.min(hx, hy), this.radius, smooth(0.3, 1, this.calm.v)), hx, hy);
    this.sg = { cx, cy, hx, hy, w: C.w, h: C.h, r, card: smooth(0, 0.05, this.calm.v) };
    this.shadowTo(this.sg, r, smooth(0, 48, 2 * Math.max(hx - b.hx, hy - b.hy)));
    // The content: fitted to the glass as it grows, clipped to it, out of a blur; closing, it goes first, in 0.12 s.
    const calm = this.calm.v;
    const t = this.isOpen
      ? smooth(0, 0.75, calm)
      : Math.min(clamp(1 - (performance.now() - this.closeAt) / 120), smooth(0, 0.75, calm));
    const k = clamp(Math.sqrt((hx / (C.w / 2)) * (hy / (C.h / 2))), 0.01, 1.06);
    const blur = 5.5 * (1 - smooth(0, 1, calm));
    this.list.style.opacity = t.toFixed(3);
    this.list.style.transform = `translate(${(cx - ccx).toFixed(2)}px, ${(cy - ccy).toFixed(2)}px) scale(${k.toFixed(4)})`;
    this.list.style.filter = blur > 1 ? `blur(${blur.toFixed(2)}px)` : "";
    const top = cy - hy - C.y;
    const left = cx - hx - C.x;
    this.panel.style.clipPath = `inset(${top.toFixed(1)}px ${(C.w - left - 2 * hx).toFixed(1)}px ${(C.h - top - 2 * hy).toFixed(1)}px ${left.toFixed(1)}px round ${r.toFixed(1)}px)`;
  }

  shapes(list: Prim[]): void {
    const s = this.sg;
    const g = this.pr.g;
    const body = this.body ?? g;
    if (!s) {
      list.push(
        this.stage.prim(body, {
          group: this.group,
          ...this.buttonLook(),
          light: this.pr.lightVec(g),
          flash: this.pr.flashVec(g),
        }),
      );
      return;
    }
    // The opening press's light grows with the surface until it covers it.
    let flash: readonly [number, number, number, number];
    if (this.choosing) flash = this.choiceFlash(s);
    else {
      const f = this.pr.flashVec(this.body ?? g);
      const o = this.op.v;
      flash = [
        lerp(f[0], s.cx, o),
        lerp(f[1], s.cy, o),
        Math.max(f[2], lerp(f[2], 1.8 * Math.hypot(s.hx, s.hy), o)),
        f[3],
      ];
    }
    if (s.card < 0.999)
      list.push(this.stage.prim(body, { group: this.group, ...this.buttonLook() }));
    list.push(
      this.stage.prim(s, {
        group: this.group,
        k: 0.05,
        r: s.r,
        ...this.surfaceLook(s.card),
        light: this.lightOn(s),
        flash,
      }),
    );
  }
}
