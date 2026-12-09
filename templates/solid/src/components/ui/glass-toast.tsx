// Toasts of liquid glass on a GlassStage: news that arrives on the stage. The stage leans in towards where the
// toast will stand, the toast comes up out of it on a spring, and a ripple runs out as the stage lets go.
// Toasts pile up behind the newest; press the pile and it opens into a list. Swipe one to the right to dismiss
// it, press its action, or focus it and press Escape; each leaves on its own after 5 s, paused while the
// pointer is over them. The toaster stands at the stage's top right: put it straight in its GlassStage, and
// call `notify` on the handle its `ref` receives. Values from the liquid-glass kit (glass-toast.tsx, and
// glass-gather.ts as formulas in the lens's lean).
import { cn } from "cn";
import {
  createEffect,
  createSignal,
  createUniqueId,
  For,
  type JSX,
  onCleanup,
  onMount,
  type Ref,
  Show,
} from "solid-js";

import { useGlassStage } from "./glass-stage.tsx";
import { type Geo, MAXP, PANE_LOOK, type Prim } from "./lib/glass/lens.ts";
import {
  cardBend,
  ease3,
  type Light,
  light,
  lightVec,
  reduced,
  springEasing,
  stepLight,
} from "./lib/glass/motion.ts";
import { bindPress, listen, Press } from "./lib/glass/press.ts";
import { ask, type Part, type Stage } from "./lib/glass/stage.ts";

/** How a toast comes up, and how the pile moves. */
const TOAST_IN = springEasing(16, 0.6, 24);
const PILE_EASE = "cubic-bezier(.22,1,.36,1)";

interface Toast {
  readonly id: string;
  readonly el: HTMLElement;
  readonly group: number;
  left: number;
  start: number;
  timer: number;
  leaving: boolean;
  readonly light: Light;
  held: boolean;
  g: (Geo & { k: number }) | null;
  alpha: number;
  swipe: { x: number; id: number; dx: number; lastX: number; lastT: number; v: number } | null;
  y: number;
  scale: number;
}

interface HeadButton {
  readonly el: HTMLButtonElement;
  readonly pr: Press;
  readonly group: number;
  w: number;
  h: number;
  rest: [number, number];
}

class ToasterPart implements Part {
  readonly stage: Stage;
  readonly region: HTMLElement;
  readonly head: HTMLElement;
  /** Told once a toast has left, so the page lets go of it. */
  onRemove: (id: string) => void = () => {};
  private toasts: Toast[] = [];
  private listOpen = false;
  private hovered = false;
  private lean: { at: number; x: number; y: number; from: number } | null = null;
  private busyUntil = 0;
  private readonly heads: HeadButton[];
  private readonly off: () => void;

  constructor(stage: Stage, region: HTMLElement, head: HTMLElement) {
    this.stage = stage;
    this.region = region;
    this.head = head;
    const unbinds: (() => void)[] = [];
    this.heads = Array.from(head.querySelectorAll<HTMLButtonElement>("button")).map((el) => {
      const pr = new Press();
      unbinds.push(bindPress(el, pr, stage, { keys: true, geo: () => pr.g }));
      return { el, pr, group: stage.group(), w: 1, h: 32, rest: [0, 0] };
    });
    const events = listen(region);
    events.on("pointerenter", () => {
      this.hovered = true;
      this.pause(true);
    });
    events.on("pointerleave", () => {
      this.hovered = false;
      this.pause(false);
    });
    events.on("click", (e) => {
      const target = e.target instanceof Element ? e.target : null;
      const button = target?.closest("button");
      if (button?.dataset["glassAct"] === "clear" && !e.defaultPrevented) this.clearAll();
      else if (button?.dataset["glassAct"] === "less" && !e.defaultPrevented) this.setList(false);
      else if (button?.hasAttribute("data-glass-dismiss")) {
        const toast = this.toasts.find((entry) => entry.el.contains(button));
        if (toast) this.dismiss(toast);
      } else if (!button && !this.listOpen && this.live().length >= 2) this.setList(true);
    });
    events.on("keydown", (e) => {
      const toast = this.toasts.find((entry) => entry.el === e.target);
      if (e.key === "Escape" && toast) this.dismiss(toast);
    });
    events.on("pointerdown", (e) => {
      const target = e.target instanceof Element ? e.target : null;
      const toast = this.toasts.find((entry) => entry.el.contains(target));
      if (toast && !target?.closest("button")) this.press(toast, e);
    });
    this.off = () => {
      events.off();
      for (const unbind of unbinds) unbind();
      for (const toast of this.toasts) clearTimeout(toast.timer);
    };
  }

  dispose(): void {
    this.off();
  }

  /** The stage draws its whole picture, so it can lean it. */
  paint(): void {}

  /** The page's toasts, newest first: a new one comes up, the others keep their place. */
  sync(): void {
    const known = new Map(this.toasts.map((toast) => [toast.id, toast]));
    const next: Toast[] = [];
    const added: Toast[] = [];
    for (const el of Array.from(this.region.querySelectorAll<HTMLElement>("[data-glass-toast]"))) {
      const id = el.dataset["id"] ?? "";
      const toast = known.get(id) ?? this.make(id, el);
      if (!known.has(id)) added.push(toast);
      next.push(toast);
    }
    this.toasts = next;
    for (const toast of added) this.arrive(toast);
  }

  private make(id: string, el: HTMLElement): Toast {
    return {
      id,
      el,
      group: this.stage.group(),
      left: 5000,
      start: 0,
      timer: 0,
      leaving: false,
      light: light(),
      held: false,
      g: null,
      alpha: 0,
      swipe: null,
      y: 0,
      scale: 1,
    };
  }

  /** In: opacity 0 and scale 0.8; 228 ms later it rises on a spring while the stage leans in. */
  private arrive(toast: Toast): void {
    const el = toast.el;
    el.style.opacity = "0";
    el.style.scale = "0.8";
    this.layout();
    if (reduced()) {
      el.style.transition = "opacity .2s";
      el.style.opacity = "1";
      el.style.scale = "1";
    } else {
      window.setTimeout(() => {
        el.style.transition = `opacity .2s ease-out, scale ${TOAST_IN.ms}ms ${TOAST_IN.easing}, translate .45s ${PILE_EASE}, height .45s ${PILE_EASE}`;
        el.style.opacity = "";
        el.style.scale = "";
        this.layout();
      }, 228);
      const r = this.stage.rectOf(this.region);
      this.lean = {
        at: performance.now() + 48,
        x: r.x + r.w / 2,
        y: r.y + 34,
        from: this.lean ? this.leanG() : 0,
      };
    }
    this.arm(toast);
    ask();
  }

  private live(): Toast[] {
    return this.toasts.filter((toast) => !toast.leaving);
  }

  /** Leaves on its own after 5 s, paused while the pointer is in the region. */
  private arm(toast: Toast): void {
    clearTimeout(toast.timer);
    if (this.hovered || this.listOpen) return;
    toast.start = performance.now();
    toast.timer = window.setTimeout(() => this.dismiss(toast), toast.left);
  }

  private pause(on: boolean): void {
    for (const toast of this.live()) {
      if (on) {
        clearTimeout(toast.timer);
        toast.left = Math.max(
          800,
          toast.left - (performance.now() - (toast.start || performance.now())),
        );
      } else this.arm(toast);
    }
  }

  private press(toast: Toast, e: PointerEvent): void {
    if (e.button !== 0) return;
    const p = this.stage.toBox(e);
    toast.held = true;
    toast.light.liAt = toast.g ? [p[0] - toast.g.cx, p[1] - toast.g.cy] : [0, 0];
    toast.swipe = {
      x: e.clientX,
      id: e.pointerId,
      dx: 0,
      lastX: e.clientX,
      lastT: performance.now(),
      v: 0,
    };
    const el = toast.el;
    el.setPointerCapture(e.pointerId);
    const move = (ev: PointerEvent) => {
      const s = toast.swipe;
      if (!s || ev.pointerId !== s.id) return;
      const dx = ev.clientX - s.x;
      const now = performance.now();
      s.v = (ev.clientX - s.lastX) / Math.max(1, now - s.lastT);
      s.lastX = ev.clientX;
      s.lastT = now;
      if (Math.abs(dx) > 8) s.dx = dx > 0 ? dx : -4 * Math.log(1 + -dx / 4);
      el.style.transition = "none";
      el.style.translate = `${s.dx.toFixed(1)}px ${toast.y}px`;
      ask();
    };
    const up = (ev: PointerEvent) => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      toast.held = false;
      const s = toast.swipe;
      toast.swipe = null;
      // Swiped far enough, or fast enough, it leaves sideways; otherwise it snaps back.
      if (s && ev.type === "pointerup" && (s.dx >= 40 || (s.dx > 8 && s.v >= 0.3)))
        this.dismiss(toast, true);
      else {
        el.style.transition = `opacity .25s ease-out, translate .45s ${PILE_EASE}, scale .45s ${PILE_EASE}, height .45s ${PILE_EASE}`;
        this.layout();
      }
      ask();
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    ask();
  }

  dismiss(toast: Toast, swiped = false): void {
    if (toast.leaving) return;
    toast.leaving = true;
    clearTimeout(toast.timer);
    const el = toast.el;
    el.style.transition = reduced()
      ? "opacity .15s ease-out"
      : "opacity .15s ease-out, scale .15s ease-out, translate .3s cubic-bezier(.32,.72,0,1)";
    el.style.opacity = "0";
    if (!reduced()) {
      el.style.scale = String(toast.scale * 1.03);
      el.toggleAttribute("data-leaving", true);
      if (swiped) el.style.translate = `110% ${toast.y}px`;
    }
    window.setTimeout(() => {
      this.toasts = this.toasts.filter((other) => other !== toast);
      this.onRemove(toast.id);
      if (this.live().length <= 1 && this.listOpen) this.setList(false);
      else this.layout();
      ask();
    }, 320);
    this.layout();
    ask();
  }

  private clearAll(): void {
    for (const toast of this.live()) this.dismiss(toast);
    this.setList(false);
  }

  private setList(open: boolean): void {
    this.listOpen = open;
    this.region.toggleAttribute("data-list", open);
    this.head.hidden = !open;
    for (const toast of this.live()) {
      if (open) clearTimeout(toast.timer);
      else this.arm(toast);
    }
    this.layout();
    ask();
  }

  /** The pile: the newest in front, two behind it, smaller and lower; the list: each at its own height, under the header. */
  private layout(): void {
    const live = this.live();
    const frontH = live[0]?.el.scrollHeight ?? 0;
    let off = 0;
    live.forEach((toast, i) => {
      const el = toast.el;
      if (this.listOpen) {
        toast.y = off + 10 * i + 54;
        toast.scale = 1;
        el.style.height = "";
        off += el.scrollHeight;
        el.toggleAttribute("data-behind", false);
        el.style.display = "";
      } else {
        toast.y = 10 * Math.min(i, 2);
        toast.scale = 1 - 0.05 * Math.min(i, 2);
        el.style.height = i ? `${frontH}px` : "";
        el.toggleAttribute("data-behind", i > 0);
        el.style.display = i > 2 ? "none" : "";
      }
      el.style.zIndex = String(100 - i);
      if (!toast.swipe) {
        el.style.translate = `0 ${toast.y}px`;
        if (el.style.opacity !== "0") el.style.scale = String(toast.scale);
      }
    });
    this.busyUntil = performance.now() + 700;
  }

  private leanG(): number {
    const L = this.lean;
    if (!L) return 0;
    const t = performance.now() - L.at;
    if (t < 0) return L.from;
    if (t < 360) {
      const p = t / 360;
      return L.from + (1 - L.from) * ease3(p) * p;
    }
    return Math.max(0, 1 - (t - 360) / 220) ** 2;
  }

  leanField(): readonly number[] | null {
    const L = this.lean;
    if (!L) return null;
    const t = performance.now() - L.at;
    const span = 420;
    const reach = 1.15 * span;
    const G = this.leanG();
    let front = 0;
    let ring = 0;
    if (t >= 360) {
      const s = t - 360;
      const k = s / 1100;
      if (k >= 1) {
        this.lean = null;
        return null;
      }
      front = (0.08 + 0.92 * (1 - (1 - k) ** 2.4)) * reach;
      ring = (1 - k) ** 1.2 * ease3(Math.min(1, s / 140)) * ease3(Math.min(1, s / 120));
    }
    return [L.x, L.y, G, G, front, ring, 40, span];
  }

  step(dt: number): boolean {
    let m = this.busyUntil > performance.now() || this.lean !== null;
    if (!this.head.hidden) {
      for (const h of this.heads) {
        const r = this.stage.rectOf(h.el.parentElement ?? h.el);
        h.w = r.w;
        h.h = r.h;
        h.rest = [r.x + r.w / 2, r.y + r.h / 2];
        if (h.pr.step(dt, h.w, h.h, h.rest[0], h.rest[1], false)) m = true;
      }
    }
    for (const toast of this.toasts) if (stepLight(toast.light, toast.held, dt)) m = true;
    return m;
  }

  place(): void {
    if (!this.head.hidden) for (const h of this.heads) h.pr.geo(h.w, h.h, h.rest[0], h.rest[1]);
    for (const toast of this.toasts) {
      const r = this.stage.rectOf(toast.el);
      const k = r.w / Math.max(1, toast.el.offsetWidth);
      toast.g =
        r.w > 1 && toast.el.style.display !== "none"
          ? { cx: r.x + r.w / 2, cy: r.y + r.h / 2, hx: r.w / 2, hy: r.h / 2, k }
          : null;
      toast.alpha = Number(getComputedStyle(toast.el).opacity);
    }
  }

  shapes(list: Prim[]): void {
    if (!this.head.hidden) {
      for (const h of this.heads) {
        const g = h.pr.g;
        list.push(
          this.stage.prim(g, {
            group: h.group,
            k: 1e-3,
            tint: this.stage.tint(1),
            light: h.pr.lightVec(g),
            flash: h.pr.flashVec(g),
          }),
        );
      }
    }
    // Back to front, so the newest is drawn last and wins where they overlap.
    for (const toast of [...this.toasts].reverse()) {
      const g = toast.g;
      if (!g || toast.alpha < 0.002 || list.length >= MAXP) continue;
      list.push(
        this.stage.prim(g, {
          group: toast.group,
          k: 1e-3,
          r: 22 * g.k,
          ...PANE_LOOK,
          tint: this.stage.tint(0.6),
          bend: cardBend() * g.k,
          alpha: toast.alpha,
          light: lightVec(toast.light, g),
        }),
      );
    }
  }
}

/** One piece of news: a title, a line under it, and an action that dismisses it. */
export interface GlassToast {
  readonly title: JSX.Element;
  readonly description?: JSX.Element;
  readonly action?:
    | { readonly label: JSX.Element; readonly onClick?: (() => void) | undefined }
    | undefined;
  /** What a screen reader says when it arrives; the title by default when it is text. */
  readonly said?: string | undefined;
}

/** What a GlassToaster hands to its `ref`. */
export interface GlassToasterHandle {
  notify(toast: GlassToast): void;
}

const HEAD_BUTTON =
  "h-8 origin-center cursor-pointer rounded-full border-0 bg-transparent px-3.5 text-[13px] leading-none font-semibold text-inherit outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring in-data-[glass=css]:bg-background/85";

function GlassToaster(props: {
  /** Receives the toaster's handle: `let toaster!: GlassToasterHandle` and `ref={toaster}`, then `toaster.notify(…)`. */
  readonly ref?: Ref<GlassToasterHandle> | undefined;
  /** The region's accessible name. */
  readonly label: string;
  /** The list's header and its buttons. */
  readonly labels: {
    readonly title: JSX.Element;
    readonly showLess: JSX.Element;
    readonly clear: JSX.Element;
  };
  readonly class?: string | undefined;
}) {
  const stage = useGlassStage();
  let region!: HTMLDivElement;
  let head!: HTMLDivElement;
  let part: ToasterPart | null = null;
  const [toasts, setToasts] = createSignal<readonly (GlassToast & { readonly id: string })[]>([]);
  const [said, setSaid] = createSignal("");
  let count = 0;
  const id = createUniqueId();

  onMount(() => {
    const made = new ToasterPart(stage, region, head);
    made.onRemove = (gone) => setToasts((list) => list.filter((toast) => toast.id !== gone));
    part = made;
    const remove = stage.add(made);
    onCleanup(() => {
      remove();
      made.dispose();
      part = null;
    });
  });

  // Once the toasts are on the page, the part brings the new ones up.
  createEffect(() => {
    toasts();
    part?.sync();
  });

  const handle: GlassToasterHandle = {
    notify(toast) {
      count += 1;
      const key = `${id}-${count}`;
      setToasts((list) => [{ ...toast, id: key }, ...list]);
      const text = toast.said ?? (typeof toast.title === "string" ? toast.title : "");
      setSaid("");
      window.setTimeout(() => setSaid(text), 100);
    },
  };
  const ref = props.ref;
  if (typeof ref === "function") ref(handle);

  return (
    <>
      <div
        ref={region}
        role="region"
        aria-label={props.label}
        data-slot="glass-toaster"
        data-glass-skip=""
        class={cn("absolute top-4 right-4 z-3 h-0 w-[min(360px,100%-32px)]", props.class)}
      >
        <div
          ref={head}
          hidden
          class="absolute inset-x-0 top-0 flex h-11 items-center gap-2 pl-4 text-foreground"
        >
          <b class="flex-1 text-[15px] font-semibold">{props.labels.title}</b>
          <span class="inline-block">
            <button type="button" data-glass-act="less" class={HEAD_BUTTON}>
              {props.labels.showLess}
            </button>
          </span>
          <span class="inline-block">
            <button type="button" data-glass-act="clear" class={HEAD_BUTTON}>
              {props.labels.clear}
            </button>
          </span>
        </div>
        <For each={toasts()}>
          {(toast) => (
            <div
              data-glass-toast=""
              data-id={toast.id}
              role="group"
              aria-labelledby={`${toast.id}-title`}
              tabIndex={0}
              class="group/toast absolute inset-x-0 top-0 box-border origin-bottom touch-pan-y overflow-hidden rounded-[22px] py-3 pr-3 pl-4 text-foreground shadow-[0_10px_30px_rgb(0_0_0/0.1)] outline-none [transition:opacity_.25s_ease-out,translate_.45s_cubic-bezier(.22,1,.36,1),scale_.45s_cubic-bezier(.22,1,.36,1),height_.45s_cubic-bezier(.22,1,.36,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring in-data-[glass=css]:bg-background/85 in-data-[glass=wait]:bg-background/85"
            >
              <div class="flex items-center gap-3 transition-opacity duration-200 group-data-behind/toast:opacity-0 group-data-leaving/toast:blur-[10px] group-data-leaving/toast:[transition:filter_.15s_linear(.2,.55,.8,.93,1),opacity_.15s] motion-reduce:transition-none">
                <div class="flex min-w-0 flex-1 flex-col gap-0.5 py-0.5 text-sm">
                  <b id={`${toast.id}-title`} class="leading-[1.375] font-semibold">
                    {toast.title}
                  </b>
                  <Show when={toast.description !== undefined}>
                    <span class="text-muted-foreground">{toast.description}</span>
                  </Show>
                </div>
                <Show when={toast.action}>
                  {(action) => (
                    <button
                      type="button"
                      data-glass-dismiss=""
                      onClick={() => action().onClick?.()}
                      class="h-8 shrink-0 cursor-pointer rounded-full border-0 bg-foreground/10 px-3.5 text-[13px] leading-none font-semibold text-inherit outline-none hover:bg-foreground/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-97"
                    >
                      {action().label}
                    </button>
                  )}
                </Show>
              </div>
            </div>
          )}
        </For>
      </div>
      <span class="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {said()}
      </span>
    </>
  );
}

export { GlassToaster };
