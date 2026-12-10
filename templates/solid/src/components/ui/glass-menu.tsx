// A menu of liquid glass on a GlassStage: the button's own glass pours down into the menu, the side facing it
// first, and runs back when it closes. One entry may hold a submenu: a card of the same glass beside its row,
// opened by pointing at it, Enter, Space or the right arrow (the left arrow and Escape close it). From the keys
// the menu opens and closes at once. Values from the liquid-glass kit (glass-menu.tsx and glass-popup.tsx).
import { cn } from "cn";
import ChevronRightIcon from "lucide-solid/icons/chevron-right";
import { createMemo, createUniqueId, For, type JSX, onCleanup, onMount, Show } from "solid-js";
import { Dynamic } from "solid-js/web";

import { useGlassStage } from "./glass-stage.tsx";
import type { Geo, Prim } from "./lib/glass/lens.ts";
import { clamp, lerp, smooth, spring, step, TAU } from "./lib/glass/motion.ts";
import { listen } from "./lib/glass/press.ts";
import { Popup, type PopupElements, type SurfaceGeo } from "./lib/glass/popup.ts";
import { ask, type Stage } from "./lib/glass/stage.ts";

class MenuPart extends Popup {
  private readonly p = spring();
  private readonly label: HTMLElement | null;
  private readonly sub: HTMLElement | null;
  private readonly subGroup: number;
  private subOpen = false;
  private readonly subA = spring();
  private mg: (SurfaceGeo & { card: number }) | null = null;
  private sg: (Geo & { a: number }) | null = null;
  private closeAt = 0;
  private readonly offMenu: () => void;

  constructor(stage: Stage, elements: PopupElements, sub: HTMLElement | null) {
    super(stage, elements);
    this.sub = sub;
    this.subGroup = stage.group();
    this.label = this.trigger.querySelector<HTMLElement>("[data-glass-label]");
    const list = listen(this.list);
    // Pointing at the submenu's row opens it; pointing at another item closes it.
    list.on("pointerover", (e) => {
      const item = e.target instanceof Element ? e.target.closest("[role=menuitem]") : null;
      if (!item) return;
      if (item === this.subRow) this.openSub();
      else this.closeSub();
    });
    const subEvents = sub ? listen(sub) : null;
    subEvents?.on("keydown", (e) => {
      const items = this.subItems;
      const index = items.indexOf(document.activeElement as HTMLElement);
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        items[(index + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length]?.focus();
      } else if (e.key === "ArrowLeft" || e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        this.closeSub();
        this.subRow?.focus();
      } else if (
        (e.key === "Enter" || e.key === " ") &&
        e.target instanceof HTMLElement &&
        items.includes(e.target)
      ) {
        e.preventDefault();
        e.stopPropagation();
        e.target.click();
      }
    });
    this.offMenu = () => {
      list.off();
      subEvents?.off();
    };
  }

  override dispose(): void {
    this.offMenu();
    super.dispose();
  }

  private get subRow(): HTMLElement | null {
    return this.list.querySelector<HTMLElement>("[aria-haspopup=menu]");
  }

  private get subItems(): HTMLElement[] {
    return this.sub ? Array.from(this.sub.querySelectorAll<HTMLElement>("[role=menuitem]")) : [];
  }

  override keys(e: KeyboardEvent): void {
    if (this.sub?.contains(document.activeElement)) return;
    if (e.key === "ArrowRight" && document.activeElement === this.subRow) {
      e.preventDefault();
      this.openSub();
      this.subItems[0]?.focus();
      return;
    }
    super.keys(e);
  }

  private openSub(): void {
    const sub = this.sub;
    const row = this.subRow;
    if (this.subOpen || !sub || !row) return;
    sub.style.top = `${this.stage.rectOf(row).y - this.stage.rectOf(this.panel).y - 6}px`;
    // Beside its row, on the side with room; on a stage too narrow for either side, kept inside it.
    sub.hidden = false;
    const P = this.stage.rectOf(this.panel);
    const SW = sub.offsetWidth;
    const W = this.stage.width;
    let left = P.w + 8;
    if (P.x + left + SW > W - 12) left = -8 - SW;
    if (P.x + left < 12) left = Math.min(P.w + 8, W - 12 - SW - P.x);
    sub.style.left = `${left}px`;
    sub.style.transformOrigin = left < 0 ? "right top" : "left top";
    this.subOpen = true;
    row.setAttribute("aria-expanded", "true");
    ask();
  }

  private closeSub(): void {
    if (!this.subOpen) return;
    this.subOpen = false;
    this.subRow?.setAttribute("aria-expanded", "false");
    ask();
  }

  override onOpen(): void {
    if (this.instant) Object.assign(this.p, { v: 1, vel: 0 });
  }

  override onClose(): void {
    this.closeSub();
    this.closeAt = performance.now();
    if (this.instant) {
      Object.assign(this.p, { v: 0, vel: 0 });
      this.closed();
    }
  }

  override closed(): void {
    super.closed();
    if (this.sub) this.sub.hidden = true;
    this.subA.v = 0;
  }

  override choose(item: HTMLElement, instant: boolean): void {
    const role = item.getAttribute("role");
    if (role === "menuitemcheckbox") {
      item.setAttribute("aria-checked", String(item.getAttribute("aria-checked") !== "true"));
      return;
    }
    if (role === "menuitemradio") {
      for (const other of this.items)
        if (other.getAttribute("role") === "menuitemradio")
          other.setAttribute("aria-checked", String(other === item));
      return;
    }
    if (item === this.subRow) {
      this.openSub();
      if (instant) this.subItems[0]?.focus();
      return;
    }
    this.close(false);
  }

  override surfaceG(): Geo | null {
    return this.mg;
  }

  step(dt: number): boolean {
    let m = this.stepCommon(dt);
    if (!this.instant) {
      // One spring both ways: 0.94 s a period with a little bounce opening, 0.56 s closing.
      const [omega, zeta] = this.isOpen ? [TAU / 0.94, 0.82] : [TAU / 0.56, 0.9];
      if (step(this.p, this.isOpen ? 1 : 0, omega, zeta, dt, 5e-4)) m = true;
      if (!this.isOpen && !this.panel.hidden && this.p.v <= 0.012 && Math.abs(this.p.vel) <= 0.15) {
        Object.assign(this.p, { v: 0, vel: 0 });
        this.closed();
      }
    }
    if (step(this.subA, this.subOpen ? 1 : 0, this.subOpen ? 26 : 34, 1, dt, 5e-4)) m = true;
    if (!this.subOpen && this.subA.v <= 0.001 && this.sub && !this.sub.hidden)
      this.sub.hidden = true;
    return m;
  }

  place(): void {
    const g = this.placeTrigger();
    const p = this.p.v;
    const away = smooth(0.02, 0.3, p);
    if (this.label) {
      this.label.style.opacity = (1 - away).toFixed(3);
      this.label.style.filter = away > 0.001 ? `blur(${(3 * away).toFixed(2)}px)` : "";
    }
    const list = this.list;
    if (this.panel.hidden || p <= 0) {
      this.mg = null;
      list.style.opacity = "";
      this.sg = null;
      this.shadowTo(null);
      return;
    }
    const M = this.stage.rectOf(this.panel);
    const mcx = M.x + M.w / 2;
    const mcy = M.y + M.h / 2;
    // The axis that faces the menu leads; the other follows later.
    const apartY = M.y >= g.cy + g.hy || M.y + M.h <= g.cy - g.hy;
    const apartX = M.x >= g.cx + g.hx || M.x + M.w <= g.cx - g.hx;
    const yLeads =
      apartY !== apartX ? apartY : Math.abs(mcy - g.cy) / M.h >= Math.abs(mcx - g.cx) / M.w;
    const lead = p >= 1 ? p : 1 - Math.pow(1 - p, 1.6);
    const trail = p >= 1 ? p : Math.pow(Math.max(p, 0), 1.4);
    const px = yLeads ? trail : lead;
    const py = yLeads ? lead : trail;
    const hx = lerp(g.hx, M.w / 2, px);
    const hy = lerp(g.hy, M.h / 2, py);
    const cx = lerp(g.cx, mcx, px);
    const cy = lerp(g.cy, mcy, py);
    const half = Math.min(hx, hy);
    const own = lerp(Math.min(g.hx, g.hy), Math.min(24, half), clamp(p));
    const round = Math.min(half, Math.max(own, 0.68 * half));
    const r = lerp(own, round, 1 - smooth(0.35, 0.8, p));
    this.mg = { cx, cy, hx, hy, w: M.w, h: M.h, r, card: smooth(0, 0.3, p) };
    // The items show through as the glass reaches them, clipped to it while it is smaller than the menu.
    // Closing, the items go first, in 0.12 s.
    const t = this.isOpen
      ? smooth(0.4, 0.9, p)
      : Math.min(clamp(1 - (performance.now() - this.closeAt) / 120), smooth(0.4, 0.9, p));
    list.style.opacity = t.toFixed(3);
    list.style.filter = t < 0.999 ? `blur(${(6 * (1 - t)).toFixed(2)}px)` : "";
    const top = cy - hy - M.y;
    const left = cx - hx - M.x;
    const bottom = M.y + M.h - (cy + hy);
    const right = M.x + M.w - (cx + hx);
    const inset = [top, right, bottom, left].map((v) => Math.max(0, v).toFixed(1)).join("px ");
    list.style.clipPath = `inset(${inset}px round ${r.toFixed(1)}px)`;
    this.shadowTo(this.mg, r, smooth(0, 48, 2 * Math.max(hx - g.hx, hy - g.hy)));
    // The submenu: a card of the same glass beside its row, in from 0.97.
    const sub = this.sub;
    if (sub && !sub.hidden) {
      const S = this.stage.rectOf(sub);
      const a = this.subA.v;
      const k = lerp(0.97, 1, a);
      sub.style.opacity = a.toFixed(3);
      sub.style.scale = k.toFixed(4);
      this.sg = { cx: S.x + S.w / 2, cy: S.y + S.h / 2, hx: (S.w / 2) * k, hy: (S.h / 2) * k, a };
    } else this.sg = null;
  }

  shapes(list: Prim[]): void {
    const m = this.mg;
    const g = this.pr.g;
    if (!m) {
      list.push(
        this.stage.prim(g, {
          group: this.group,
          ...this.buttonLook(),
          light: this.pr.lightVec(g),
          flash: this.pr.flashVec(g),
        }),
      );
      return;
    }
    list.push(
      this.stage.prim(m, {
        group: this.group,
        r: m.r,
        ...this.surfaceLook(m.card),
        light: this.lightOn(m),
        flash: this.choosing
          ? this.choiceFlash(m)
          : this.pr.flashVec({ ...g, w: this.tw, h: this.th }),
      }),
    );
    if (this.sg)
      list.push(
        this.stage.prim(this.sg, {
          group: this.subGroup,
          k: 1e-3,
          r: 24,
          ...this.surfaceLook(),
          alpha: this.sg.a,
        }),
      );
  }
}

/** One entry of a GlassMenu: an item (one may hold a submenu's items), or a line between items. */
export type GlassMenuEntry =
  | {
      readonly label: JSX.Element;
      /** An icon before the label, such as one of lucide-solid's. */
      readonly icon?: ((props: { readonly "aria-hidden"?: "true" }) => JSX.Element) | undefined;
      /** Shown in the destructive colour. */
      readonly danger?: boolean | undefined;
      readonly disabled?: boolean | undefined;
      readonly onSelect?: (() => void) | undefined;
      /** The submenu's items: they open beside this entry. */
      readonly items?: readonly GlassMenuEntry[] | undefined;
    }
  | "separator";

const ITEM =
  "flex h-10 cursor-pointer items-center gap-2.5 rounded-2xl px-3.5 whitespace-nowrap outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-disabled:cursor-default aria-disabled:opacity-40 data-highlighted:bg-foreground/10 [&_svg]:size-4 [&_svg]:shrink-0";
const SURFACE_FALLBACK =
  "in-data-[glass=css]:rounded-3xl in-data-[glass=css]:border in-data-[glass=css]:bg-background/85 in-data-[glass=css]:backdrop-blur-lg";

/** One row of a menu or its submenu; `entry` is read once, as a row of a list is. */
function Entry(props: { readonly entry: GlassMenuEntry; readonly id?: string | undefined }) {
  const entry = props.entry;
  if (entry === "separator")
    return <div role="separator" class="mx-3.5 my-1 h-px bg-foreground/15" />;
  const parent = entry.items !== undefined;
  return (
    <div
      id={props.id}
      role="menuitem"
      tabIndex={-1}
      aria-disabled={entry.disabled ? true : undefined}
      aria-haspopup={parent ? "menu" : undefined}
      aria-expanded={parent ? false : undefined}
      onClick={() => {
        if (!entry.disabled && !parent) entry.onSelect?.();
      }}
      class={cn(ITEM, entry.danger && "text-destructive")}
    >
      <Show when={entry.icon}>{(icon) => <Dynamic component={icon()} aria-hidden="true" />}</Show>
      {entry.label}
      <Show when={parent}>
        <ChevronRightIcon aria-hidden="true" class="ml-auto text-muted-foreground" />
      </Show>
    </div>
  );
}

function GlassMenu(props: {
  /** What the round glass button shows. */
  readonly icon: JSX.Element;
  /** The button's and the menu's accessible name. */
  readonly label: string;
  readonly items: readonly GlassMenuEntry[];
  readonly onOpenChange?: ((open: boolean) => void) | undefined;
  readonly class?: string | undefined;
}) {
  const stage = useGlassStage();
  let root!: HTMLDivElement;
  let trigger!: HTMLButtonElement;
  let wrap!: HTMLSpanElement;
  let shadow!: HTMLSpanElement;
  let panel!: HTMLDivElement;
  let list!: HTMLDivElement;
  let sub: HTMLDivElement | undefined;
  const id = createUniqueId();
  const subItems = createMemo(() => {
    const parent = props.items.find((entry) => entry !== "separator" && entry.items !== undefined);
    return parent !== undefined && parent !== "separator" ? parent.items : undefined;
  });

  onMount(() => {
    const made = new MenuPart(stage, { root, trigger, wrap, panel, list, shadow }, sub ?? null);
    made.onOpenChange = (open) => props.onOpenChange?.(open);
    const remove = stage.add(made);
    onCleanup(() => {
      remove();
      made.dispose();
    });
  });

  return (
    <div
      ref={root}
      data-slot="glass-menu"
      data-glass-skip=""
      class={cn("relative z-2 flex flex-col items-center", props.class)}
    >
      <span ref={wrap} class="block">
        <button
          ref={trigger}
          type="button"
          aria-label={props.label}
          aria-haspopup="menu"
          aria-expanded="false"
          aria-controls={`${id}-menu`}
          class="inline-flex size-12 origin-center cursor-pointer touch-none items-center justify-center rounded-full border-0 bg-transparent p-0 text-foreground outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring in-data-[glass=css]:bg-background/60 in-data-[glass=css]:ring-1 in-data-[glass=css]:ring-foreground/10 in-data-[glass=wait]:bg-background/60 [&_svg]:size-4 [&_svg]:shrink-0"
        >
          <span data-glass-label="" class="inline-flex items-center">
            {props.icon}
          </span>
        </button>
      </span>
      <span
        ref={shadow}
        aria-hidden="true"
        class="pointer-events-none absolute top-0 left-0 opacity-0 shadow-[0_20px_48px_rgb(0_0_0/0.105),0_3px_10px_rgb(0_0_0/0.045)]"
      />
      <div
        ref={panel}
        id={`${id}-menu`}
        hidden
        class={cn(
          "absolute top-[calc(100%+8px)] left-1/2 z-2 min-w-44 -translate-x-1/2 text-[15px] leading-tight font-medium text-foreground",
          SURFACE_FALLBACK,
        )}
      >
        <div
          ref={list}
          role="menu"
          aria-label={props.label}
          class="flex origin-center flex-col p-1.5"
        >
          <For each={props.items}>
            {(entry) => (
              <Entry
                entry={entry}
                id={entry !== "separator" && entry.items !== undefined ? `${id}-parent` : undefined}
              />
            )}
          </For>
        </div>
        <Show when={subItems()}>
          {(entries) => (
            <div
              ref={sub}
              role="menu"
              aria-labelledby={`${id}-parent`}
              hidden
              class={cn(
                "absolute top-0 left-[calc(100%+8px)] min-w-44 origin-top-left",
                SURFACE_FALLBACK,
              )}
            >
              <div class="flex flex-col p-1.5">
                <For each={entries()}>{(entry) => <Entry entry={entry} />}</For>
              </div>
            </div>
          )}
        </Show>
      </div>
    </div>
  );
}

export { GlassMenu };
