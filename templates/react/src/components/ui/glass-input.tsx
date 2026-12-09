// A text field of liquid glass on a GlassStage. Type and its clear button pinches off its end as a droplet;
// clear it and the droplet melts back. When the browser finds the value invalid (a form's submit), the field
// shakes and the message rises under it, then floats away. Values from the liquid-glass kit (glass-input.tsx,
// DROPLET_GAP and the droplet springs of engine.ts).
import { cn } from "cn";
import { X } from "lucide-react";
import { type ComponentProps, type ReactNode, useEffect, useId, useRef } from "react";

import { useGlassStage } from "./glass-stage.tsx";
import type { Prim } from "./lib/glass/lens.ts";
import {
  clamp,
  DROPLET_GAP,
  lerp,
  light,
  lightVec,
  reduced,
  smooth,
  SPR,
  spring,
  springEasing,
  step,
  stepLight,
  TAU,
} from "./lib/glass/motion.ts";
import { listen } from "./lib/glass/press.ts";
import { ask, type Part, type Stage } from "./lib/glass/stage.ts";

/** The shake: ±2 px, in five 40 ms legs. */
const SHAKE = [0, -2, 2, -2, 2, 0] as const;
/** How a message comes up: a spring of 0.24 s. */
const PILL_IN = springEasing(TAU / 0.24, 0.8);
const PILL =
  "col-start-1 row-start-1 rounded-full bg-destructive/12 px-3.5 py-1.5 text-sm leading-5 tracking-[.02em] whitespace-nowrap text-destructive backdrop-blur-[3px]";

interface Parts {
  readonly root: HTMLElement;
  readonly field: HTMLElement;
  readonly input: HTMLInputElement;
  readonly clear: HTMLButtonElement;
  readonly pills: HTMLElement;
  readonly message: HTMLElement;
}

class InputPart implements Part {
  readonly stage: Stage;
  readonly el: Parts;
  /** The message for a value the browser finds invalid. */
  invalidMessage: ((validity: ValidityState) => string) | undefined = undefined;
  private readonly group: number;
  private readonly t = spring();
  private closing = 0;
  private readonly light = light();
  private held = false;
  private shakeAt = -1;
  private shift = 0;
  private busyUntil = 0;
  private pillTimer = 0;
  private width = 1;
  private body: { cx: number; cy: number; hx: number; hy: number } | null = null;
  private drop: { cx: number; cy: number; hx: number; hy: number; k: number } | null = null;
  private readonly off: () => void;

  constructor(stage: Stage, el: Parts) {
    this.stage = stage;
    this.el = el;
    this.group = stage.group();
    const field = listen(el.field);
    field.on("pointerdown", (e) => {
      const p = stage.toBox(e);
      const r = stage.rectOf(el.field);
      this.held = true;
      this.light.liAt = [p[0] - (r.x + r.w / 2), p[1] - (r.y + r.h / 2)];
      ask();
    });
    for (const type of ["pointerup", "pointercancel", "pointerleave"] as const) {
      field.on(type, () => {
        this.held = false;
        ask();
      });
    }
    const input = listen(el.input);
    input.on("input", () => {
      this.sync();
      // The message leaves once the value is valid again.
      if (el.input.validity.valid) this.unflag();
    });
    input.on("invalid", (e) => {
      const text = this.invalidMessage?.(el.input.validity);
      if (text === undefined) return;
      e.preventDefault();
      this.flag(text);
    });
    const clear = listen(el.clear);
    clear.on("click", () => {
      // Through the value's own setter and an input event, so a controlled field hears it too.
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(el.input, "");
      el.input.dispatchEvent(new Event("input", { bubbles: true }));
      el.input.focus();
    });
    this.off = () => {
      field.off();
      input.off();
      clear.off();
    };
    this.sync();
  }

  dispose(): void {
    this.off();
    clearTimeout(this.pillTimer);
    this.el.root.style.translate = "";
  }

  /** Out while there is text: the field makes room and the clear button comes in. */
  sync(): void {
    const out = this.el.input.value !== "";
    this.el.field.toggleAttribute("data-out", out);
    this.el.clear.tabIndex = out ? 0 : -1;
    this.el.clear.setAttribute("aria-hidden", String(!out));
    this.busyUntil = performance.now() + 360;
    ask();
  }

  flag(text: string): void {
    const { input, message, pills } = this.el;
    message.textContent = text;
    input.setAttribute("aria-invalid", "true");
    input.focus();
    // The shake restarts unless one began under 60 ms ago.
    const now = performance.now();
    if (!reduced() && (this.shakeAt < 0 || now - this.shakeAt >= 60)) this.shakeAt = now;
    for (const old of Array.from(pills.children)) this.leave(old as HTMLElement);
    const pill = document.createElement("span");
    pill.className = PILL;
    pill.textContent = text;
    pills.append(pill);
    if (typeof pill.animate === "function") {
      if (reduced()) pill.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, easing: "ease-out" });
      else
        pill.animate(
          [
            { opacity: 0, transform: "translateY(20px) scale(.9)", filter: "blur(4px)" },
            { opacity: 1, transform: "none", filter: "blur(0)" },
          ],
          { duration: PILL_IN.ms, easing: PILL_IN.easing },
        );
    }
    clearTimeout(this.pillTimer);
    this.pillTimer = window.setTimeout(() => this.leave(pill), 2000);
    ask();
  }

  unflag(): void {
    this.el.input.removeAttribute("aria-invalid");
    this.el.message.textContent = "";
    for (const pill of Array.from(this.el.pills.children)) this.leave(pill as HTMLElement);
  }

  private leave(pill: HTMLElement): void {
    if (pill.dataset["leaving"]) return;
    pill.dataset["leaving"] = "1";
    if (typeof pill.animate !== "function") {
      pill.remove();
      return;
    }
    const still = reduced();
    const animation = pill.animate(
      still
        ? [{ opacity: 1 }, { opacity: 0 }]
        : [{}, { opacity: 0, transform: "translateY(-20px) scale(1.4)", filter: "blur(12px)" }],
      still
        ? { duration: 150, easing: "ease-out", fill: "forwards" }
        : { duration: 300, easing: "cubic-bezier(0,0,.58,1)", fill: "forwards" },
    );
    animation.onfinish = () => pill.remove();
  }

  step(dt: number): boolean {
    let m = performance.now() < this.busyUntil;
    const w = this.el.field.offsetWidth;
    if (Math.abs(w - this.width) > 0.01) {
      this.width = w;
      m = true;
    }
    const out = this.el.input.value !== "";
    if (this.el.field.hasAttribute("data-out") !== out) this.sync();
    const [omega, zeta] = out ? SPR.dropOut : SPR.dropIn;
    if (step(this.t, out ? 1 : 0, omega, zeta, dt, 5e-4)) m = true;
    const closing = clamp(this.closing + (out ? -1 : 1) * dt * 12);
    if (closing !== this.closing) {
      this.closing = closing;
      m = true;
    }
    if (stepLight(this.light, this.held, dt)) m = true;
    // The shake: five 40 ms legs, each eased in.
    this.shift = 0;
    if (this.shakeAt >= 0) {
      const t = (performance.now() - this.shakeAt) / 40;
      if (t >= 5) this.shakeAt = -1;
      else {
        const i = Math.floor(t);
        this.shift = lerp(SHAKE[i] ?? 0, SHAKE[i + 1] ?? 0, Math.pow(t - i, 1.7));
        m = true;
      }
    }
    return m;
  }

  place(): void {
    this.el.root.style.translate = this.shift ? `${this.shift.toFixed(2)}px 0` : "";
    const r = this.stage.rectOf(this.el.field);
    const { w, h } = r;
    const cx = r.x + w / 2;
    const cy = r.y + h / 2;
    const t = clamp(this.t.v, 0, 1.06);
    const pull = h * (1 + DROPLET_GAP) * t;
    const hy = h / 2;
    this.body = { cx: cx - pull / 2, cy, hx: w / 2 - pull / 2, hy };
    const bridge = 0.34 * h * smooth(0, 0.15, t) * (1 - smooth(0.8, 1, t));
    const dip = Math.hypot(hy, pull / 2) - hy;
    this.drop =
      t > 0.001
        ? { cx: cx + w / 2 - h / 2, cy, hx: hy, hy, k: lerp(bridge, Math.min(bridge, 4 * dip), this.closing) }
        : null;
  }

  shapes(list: Prim[]): void {
    const body = this.body;
    if (!body) return;
    const h = body.hy * 2;
    const look = {
      group: this.group,
      bend: (44 * h) / 120,
      bevel: (50.4 * h) / 120,
      mag: 0,
      disp: 0.12,
      frost: 0,
      tint: this.stage.tint(0.6),
      shadow: 0.45,
    };
    list.push(this.stage.prim(body, { ...look, light: lightVec(this.light, body) }));
    if (this.drop) list.push(this.stage.prim(this.drop, { ...look, k: Math.max(this.drop.k, 1e-3), r: this.drop.hy }));
  }
}

function GlassInput({
  label,
  icon,
  clearLabel,
  invalidMessage,
  className,
  id,
  value,
  "aria-describedby": describedBy,
  ...props
}: Omit<ComponentProps<"input">, "children"> & {
  /** The field's name, shown above it. */
  readonly label?: ReactNode;
  /** An icon at the start of the field. */
  readonly icon?: ReactNode;
  /** The clear button's accessible name. */
  readonly clearLabel: string;
  /** The message shown when the browser finds the value invalid (on a form's submit): the field shakes and it rises under the field. */
  readonly invalidMessage?: (validity: ValidityState) => string;
}) {
  const stage = useGlassStage();
  const root = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const clear = useRef<HTMLButtonElement>(null);
  const pills = useRef<HTMLDivElement>(null);
  const message = useRef<HTMLSpanElement>(null);
  const part = useRef<InputPart | null>(null);
  const generated = useId();
  const inputId = id ?? generated;
  const messageId = `${inputId}-message`;

  useEffect(() => {
    if (!root.current || !field.current || !input.current || !clear.current || !pills.current || !message.current)
      return;
    const made = new InputPart(stage, {
      root: root.current,
      field: field.current,
      input: input.current,
      clear: clear.current,
      pills: pills.current,
      message: message.current,
    });
    part.current = made;
    const remove = stage.add(made);
    return () => {
      remove();
      made.dispose();
      part.current = null;
    };
  }, [stage]);

  useEffect(() => {
    if (part.current) part.current.invalidMessage = invalidMessage;
  }, [invalidMessage]);

  // A value the page sets (a controlled field) moves the droplet too.
  useEffect(() => {
    part.current?.sync();
  }, [value]);

  return (
    <div ref={root} data-slot="glass-input" data-glass-skip="" className={cn("relative z-2 min-w-0", className)}>
      {label === undefined ? null : (
        <label
          htmlFor={inputId}
          className="absolute bottom-[calc(100%+8px)] left-4 text-sm leading-none font-medium text-foreground"
        >
          {label}
        </label>
      )}
      <div
        ref={field}
        className="relative flex h-10 items-center gap-2 rounded-full px-4 text-foreground has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ring in-data-[glass=css]:bg-background/70 in-data-[glass=css]:ring-1 in-data-[glass=css]:ring-foreground/10 in-data-[glass=wait]:bg-background/70 [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-muted-foreground"
      >
        {icon}
        <input
          {...props}
          ref={input}
          id={inputId}
          value={value}
          aria-describedby={[describedBy, messageId].filter(Boolean).join(" ")}
          className="h-full min-w-0 flex-1 border-0 bg-transparent p-0 text-sm font-medium text-inherit outline-none placeholder:font-normal placeholder:text-muted-foreground"
        />
        <span
          aria-hidden="true"
          className="-ml-2 w-0 shrink-0 transition-[width] duration-300 ease-[cubic-bezier(.2,.8,.2,1)] in-data-out:w-[42px] motion-reduce:transition-none"
        />
        <button
          ref={clear}
          type="button"
          aria-label={clearLabel}
          aria-hidden="true"
          tabIndex={-1}
          className="pointer-events-none absolute top-0 right-0 grid size-10 scale-40 cursor-pointer place-items-center rounded-full border-0 bg-transparent p-0 text-inherit opacity-0 blur-[6px] transition-[opacity,scale,filter] duration-150 ease-[cubic-bezier(.2,.8,.2,1)] outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring in-data-out:pointer-events-auto in-data-out:scale-100 in-data-out:opacity-70 in-data-out:blur-none in-data-out:delay-150 in-data-out:duration-300 motion-reduce:transition-none [&_svg]:size-4"
        >
          <X aria-hidden="true" strokeWidth={2.25} />
        </button>
      </div>
      <div
        ref={pills}
        aria-hidden="true"
        className="absolute inset-x-0 top-[calc(100%+12px)] z-1 grid h-0 justify-items-center"
      />
      <span ref={message} id={messageId} className="sr-only" />
    </div>
  );
}

export { GlassInput };
