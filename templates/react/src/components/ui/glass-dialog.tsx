// A dialog of liquid glass on a GlassStage: a glass button opens a pane of frosted glass over the stage. The
// pane rises a little past its size, then settles, while the stage dims behind it and the button fades out.
// Escape and a press outside ask to close it; focus stays in the pane while it is open, and goes back to the
// button after. A button marked `data-glass-close` lets in the soft light of a choice where it is pressed.
// The pane and the dim cover the stage: put the dialog straight in its GlassStage. Values from the
// liquid-glass kit (glass-dialog.tsx, the Card's glass).
import { cn } from "cn";
import { type ComponentProps, type ReactNode, useEffect, useId, useRef } from "react";

import { useGlassStage } from "./glass-stage.tsx";
import type { Prim } from "./lib/glass/lens.ts";
import {
  cardBend,
  choiceFlash,
  choiceVec,
  landChoice,
  light,
  lightVec,
  reduced,
  stepChoice,
  stepLight,
} from "./lib/glass/motion.ts";
import { bindPress, listen, Press } from "./lib/glass/press.ts";
import { ask, type Part, type Stage } from "./lib/glass/stage.ts";

/** The pane's rise: 0.6 s, a little past its size, then back (the kit's spring as a CSS curve). */
const RISE =
  "linear(0,.094,.303,.54,.752,.914,1.02,1.076,1.094,1.089,1.07,1.048,1.027,1.011,1,.993,.991,.991,.993,.995,1)";
const FOCUSABLE =
  "input:not([disabled]),select:not([disabled]),textarea:not([disabled]),button:not([disabled]),[href],[tabindex]:not([tabindex='-1'])";

interface Parts {
  readonly trigger: HTMLButtonElement;
  readonly wrap: HTMLElement;
  readonly pane: HTMLElement;
  readonly dim: HTMLElement;
}

class DialogPart implements Part {
  readonly stage: Stage;
  readonly el: Parts;
  open = false;
  onClose: () => void = () => {};
  private readonly group: number;
  private readonly paneGroup: number;
  private readonly pr = new Press();
  private bw = 1;
  private bh = 48;
  private brest: [number, number] = [0, 0];
  private animUntil = 0;
  private alpha = 0;
  private pg: { cx: number; cy: number; hx: number; hy: number; k: number } | null = null;
  private readonly light = light();
  private held = false;
  private readonly fl = choiceFlash();
  private hideTimer = 0;
  private readonly off: () => void;

  constructor(stage: Stage, el: Parts) {
    this.stage = stage;
    this.el = el;
    this.group = stage.group();
    this.paneGroup = stage.group();
    const unbind = bindPress(el.trigger, this.pr, stage, { keys: true, geo: () => this.pr.g });
    const pane = listen(el.pane);
    // A press on the pane lights it there; a press on a closing button also lets in the soft light of a choice.
    pane.on("pointerdown", (e) => {
      if (e.button !== 0 || !this.pg) return;
      const p = stage.toBox(e);
      this.held = true;
      this.light.liAt = [p[0] - this.pg.cx, p[1] - this.pg.cy];
      if (e.target instanceof Element && e.target.closest("[data-glass-close]"))
        landChoice(this.fl, this.light.liAt[0], this.light.liAt[1]);
      ask();
    });
    for (const type of ["pointerup", "pointercancel", "pointerleave"] as const) {
      pane.on(type, () => {
        this.held = false;
        ask();
      });
    }
    pane.on("keydown", (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        this.onClose();
        return;
      }
      if (
        (e.key === " " || e.key === "Enter") &&
        e.target instanceof Element &&
        e.target.closest("[data-glass-close]") &&
        this.pg
      ) {
        const r = stage.rectOf(e.target);
        landChoice(this.fl, r.x + r.w / 2 - this.pg.cx, r.y + r.h / 2 - this.pg.cy);
        ask();
      }
      if (e.key !== "Tab") return;
      // Focus stays in the pane.
      const focusable = Array.from(el.pane.querySelectorAll<HTMLElement>(FOCUSABLE));
      const index = focusable.indexOf(document.activeElement as HTMLElement);
      e.preventDefault();
      focusable[(index + (e.shiftKey ? -1 : 1) + focusable.length) % focusable.length]?.focus();
    });
    const dim = listen(el.dim);
    dim.on("pointerdown", () => this.onClose());
    this.off = () => {
      unbind();
      pane.off();
      dim.off();
    };
  }

  dispose(): void {
    this.off();
    clearTimeout(this.hideTimer);
    this.el.trigger.style.translate = "";
    this.el.trigger.style.scale = "";
    this.el.wrap.style.opacity = "";
  }

  show(): void {
    if (this.open) return;
    this.open = true;
    clearTimeout(this.hideTimer);
    const { pane, dim } = this.el;
    pane.hidden = false;
    dim.hidden = false;
    for (const a of [...pane.getAnimations(), ...dim.getAnimations()]) a.cancel();
    pane.inert = dim.inert = false;
    this.animUntil = 0;
    if (!reduced() && typeof pane.animate === "function") {
      pane.animate([{ scale: 0.92 }, { scale: 1 }], { id: "ui-motion", duration: 600, easing: RISE, fill: "both" });
      for (const layer of [pane, dim])
        layer.animate([{ opacity: 0 }, { opacity: 1 }], {
          id: "ui-motion",
          duration: 200,
          easing: "ease-out",
          fill: "both",
        });
      this.animUntil = performance.now() + 650;
    }
    // The first field takes the focus, its text selected; else the first control.
    const first = pane.querySelector<HTMLElement>("input,textarea") ?? pane.querySelector<HTMLElement>(FOCUSABLE);
    first?.focus({ preventScroll: true });
    if (first instanceof HTMLInputElement || first instanceof HTMLTextAreaElement) first.select();
    ask();
  }

  hide(): void {
    if (!this.open) return;
    this.open = false;
    const { pane, dim } = this.el;
    for (const a of [...pane.getAnimations(), ...dim.getAnimations()]) a.cancel();
    pane.inert = dim.inert = true;
    if (!reduced() && typeof pane.animate === "function") {
      pane.animate(
        [
          { scale: 1, opacity: 1 },
          { scale: 0.97, opacity: 0 },
        ],
        {
          id: "ui-motion",
          duration: 150,
          easing: "cubic-bezier(.23,1,.32,1)",
          fill: "both",
        },
      );
      dim.animate([{ opacity: 1 }, { opacity: 0 }], {
        id: "ui-motion",
        duration: 150,
        easing: "ease-out",
        fill: "both",
      });
      this.animUntil = performance.now() + 220;
      this.hideTimer = window.setTimeout(() => {
        if (this.open) return;
        pane.hidden = dim.hidden = true;
        ask();
      }, 170);
    } else {
      this.animUntil = 0;
      pane.hidden = dim.hidden = true;
    }
    this.el.trigger.focus({ preventScroll: true });
    ask();
  }

  step(dt: number): boolean {
    if (this.animUntil && reduced()) {
      this.animUntil = 0;
      clearTimeout(this.hideTimer);
      if (!this.open) this.el.pane.hidden = this.el.dim.hidden = true;
    }
    let m = performance.now() < this.animUntil;
    const r = this.stage.rectOf(this.el.wrap);
    this.bw = r.w;
    this.bh = r.h;
    this.brest = [r.x + r.w / 2, r.y + r.h / 2];
    if (this.pr.step(dt, this.bw, this.bh, this.brest[0], this.brest[1], this.stage.pull)) m = true;
    if (stepLight(this.light, this.held, dt)) m = true;
    if (stepChoice(this.fl, dt, this.held)) m = true;
    return m;
  }

  place(): void {
    const g = this.pr.geo(this.bw, this.bh, this.brest[0], this.brest[1]);
    const { trigger, pane, wrap } = this.el;
    trigger.style.translate = `${this.pr.px.v.toFixed(2)}px ${this.pr.py.v.toFixed(2)}px`;
    trigger.style.scale = `${(this.pr.scale.v * g.sx).toFixed(4)} ${(this.pr.scale.v * g.sy).toFixed(4)}`;
    if (pane.hidden) {
      this.pg = null;
      this.alpha = 0;
    } else {
      const r = this.stage.rectOf(pane);
      const k = r.w / Math.max(pane.offsetWidth, 1);
      this.pg = { cx: r.x + r.w / 2, cy: r.y + r.h / 2, hx: r.w / 2, hy: r.h / 2, k };
      this.alpha = Number(getComputedStyle(pane).opacity);
    }
    // The trigger fades out under the pane.
    wrap.style.opacity = (1 - this.alpha).toFixed(3);
  }

  shapes(list: Prim[]): void {
    const g = this.pr.g;
    const tint = this.stage.tint(0.6);
    list.push(
      this.stage.prim(g, {
        group: this.group,
        k: 1e-3,
        tint,
        alpha: 1 - this.alpha,
        light: this.pr.lightVec(g),
        flash: this.pr.flashVec(g),
      }),
    );
    const p = this.pg;
    if (!p || this.alpha < 0.002) return;
    list.push(
      this.stage.prim(p, {
        group: this.paneGroup,
        k: 1e-3,
        r: 38 * p.k,
        bevel: 12 * p.k,
        bend: cardBend() * p.k,
        mag: 0,
        disp: 0,
        frost: 10.25 * p.k,
        tint,
        sat: 1.5,
        shine: 0,
        shadow: 0,
        alpha: this.alpha,
        light: lightVec(this.light, p),
        flash: choiceVec(this.fl, p, 48),
      }),
    );
  }
}

function GlassDialog({
  open,
  onOpenChange,
  trigger,
  triggerLabel,
  title,
  description,
  children,
  className,
  ...props
}: Omit<ComponentProps<"div">, "title" | "role"> & {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  /** What the glass button that opens it shows. */
  readonly trigger: ReactNode;
  /** The button's accessible name, when what it shows is not text. */
  readonly triggerLabel?: string;
  readonly title: ReactNode;
  readonly description?: ReactNode;
}) {
  const stage = useGlassStage();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const wrap = useRef<HTMLSpanElement>(null);
  const pane = useRef<HTMLDivElement>(null);
  const dim = useRef<HTMLDivElement>(null);
  const part = useRef<DialogPart | null>(null);
  const latest = useRef(onOpenChange);
  latest.current = onOpenChange;
  const id = useId();

  useEffect(() => {
    if (!triggerRef.current || !wrap.current || !pane.current || !dim.current) return;
    const made = new DialogPart(stage, {
      trigger: triggerRef.current,
      wrap: wrap.current,
      pane: pane.current,
      dim: dim.current,
    });
    made.onClose = () => latest.current(false);
    part.current = made;
    const remove = stage.add(made);
    return () => {
      remove();
      made.dispose();
      part.current = null;
    };
  }, [stage]);

  useEffect(() => {
    if (open) part.current?.show();
    else part.current?.hide();
  }, [open]);

  return (
    <>
      <span ref={wrap} data-glass-skip="" className="relative z-2 inline-block shrink-0">
        <button
          ref={triggerRef}
          type="button"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-label={triggerLabel}
          data-slot="glass-dialog-trigger"
          onClick={() => onOpenChange(true)}
          className="inline-flex h-12 origin-center cursor-pointer touch-none items-center gap-2 rounded-full border-0 bg-transparent px-5 text-[15px] leading-none font-semibold text-foreground outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring in-data-[glass=css]:bg-background/60 in-data-[glass=css]:ring-1 in-data-[glass=css]:ring-foreground/10 in-data-[glass=wait]:bg-background/60 [&_svg]:size-4 [&_svg]:shrink-0"
        >
          {trigger}
        </button>
      </span>
      <div ref={dim} hidden data-glass-skip="" aria-hidden="true" className="absolute inset-0 bg-black/30" />
      <div
        {...props}
        ref={pane}
        hidden
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        aria-describedby={description === undefined ? undefined : `${id}-description`}
        data-slot="glass-dialog"
        data-glass-skip=""
        className={cn(
          "absolute inset-0 z-2 m-auto flex h-fit w-[min(360px,100%-32px)] flex-col gap-4 rounded-[38px] px-[22px] pt-[23px] pb-3.5 text-[15px] leading-5 text-foreground shadow-[0_16.5px_36px_rgb(0_0_0/0.08),0_26.4px_55.9px_rgb(0_0_0/0.08),0_28px_70px_rgb(0_0_0/0.16)]",
          "in-data-[glass=css]:bg-background/60 in-data-[glass=css]:backdrop-blur-[10px] in-data-[glass=wait]:bg-background/85",
          className,
        )}
      >
        <h2 id={`${id}-title`} className="text-[17px] leading-[22px] font-semibold">
          {title}
        </h2>
        {description === undefined ? null : (
          <p id={`${id}-description`} className="-mt-2.5 text-muted-foreground">
            {description}
          </p>
        )}
        {children}
      </div>
    </>
  );
}

export { GlassDialog };
