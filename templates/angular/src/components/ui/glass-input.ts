// A text field of liquid glass on a GlassStage. Type and its clear button pinches off its end as a droplet;
// clear it and the droplet melts back. When the browser finds the value invalid (a form's submit), the field
// shakes and the message rises under it, then floats away. Values from the liquid-glass kit (glass-input.tsx,
// DROPLET_GAP and the droplet springs of engine.ts).
//
// `<app-glass-input name="email" type="email" [label]="…" [clearLabel]="…" [(value)]="email">`, an icon at
// the start of the field as content. Without `value` bound, the field holds its text itself. Its `input` events
// reach the element around it, as a native field's do.
import {
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  model,
  viewChild,
} from "@angular/core";
import { cn } from "cn";
import { X } from "lucide";

import { injectGlassStage } from "./glass-stage";
import { Icon } from "./icon";
import { uniqueId } from "./lib/id";
import type { Prim } from "./lib/glass/lens";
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
} from "./lib/glass/motion";
import { listen } from "./lib/glass/press";
import { ask, type Part, type Stage } from "./lib/glass/stage";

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
      still ? [{ opacity: 1 }, { opacity: 0 }] : [{}, { opacity: 0, transform: "translateY(-20px) scale(1.4)", filter: "blur(12px)" }],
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
    this.drop = t > 0.001 ? { cx: cx + w / 2 - h / 2, cy, hx: hy, hy, k: lerp(bridge, Math.min(bridge, 4 * dip), this.closing) } : null;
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

@Component({
  selector: "app-glass-input",
  imports: [Icon],
  host: {
    "data-slot": "glass-input",
    "data-glass-skip": "",
    "[class]": "classes()",
    // These belong to the field inside, not to the element around it.
    "[attr.id]": "null",
    "[attr.name]": "null",
    "[attr.type]": "null",
    "[attr.autocomplete]": "null",
    "[attr.required]": "null",
    "[attr.disabled]": "null",
    "[attr.aria-describedby]": "null",
  },
  template: `
    @if (label() !== undefined) {
      <label
        [attr.for]="inputId()"
        class="absolute bottom-[calc(100%+8px)] left-4 text-sm leading-none font-medium text-foreground"
        >{{ label() }}</label
      >
    }
    <div
      #field
      class="relative flex h-10 items-center gap-2 rounded-full px-4 text-foreground has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ring in-data-[glass=css]:bg-background/70 in-data-[glass=css]:ring-1 in-data-[glass=css]:ring-foreground/10 in-data-[glass=wait]:bg-background/70 [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-muted-foreground"
    >
      <ng-content />
      <input
        #control
        [id]="inputId()"
        [type]="type()"
        [attr.name]="name() ?? null"
        [attr.placeholder]="placeholder() ?? null"
        [attr.autocomplete]="autocomplete() ?? null"
        [required]="required()"
        [disabled]="disabled()"
        [value]="value()"
        [attr.aria-describedby]="describedBy()"
        (input)="typed($event)"
        class="h-full min-w-0 flex-1 border-0 bg-transparent p-0 text-sm font-medium text-inherit outline-none placeholder:font-normal placeholder:text-muted-foreground"
      />
      <span
        aria-hidden="true"
        class="-ml-2 w-0 shrink-0 transition-[width] duration-300 ease-[cubic-bezier(.2,.8,.2,1)] in-data-out:w-[42px] motion-reduce:transition-none"
      ></span>
      <button
        #clear
        type="button"
        [attr.aria-label]="clearLabel()"
        aria-hidden="true"
        tabindex="-1"
        class="pointer-events-none absolute top-0 right-0 grid size-10 scale-40 cursor-pointer place-items-center rounded-full border-0 bg-transparent p-0 text-inherit opacity-0 blur-[6px] transition-[opacity,scale,filter] duration-150 ease-[cubic-bezier(.2,.8,.2,1)] outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring in-data-out:pointer-events-auto in-data-out:scale-100 in-data-out:opacity-70 in-data-out:blur-none in-data-out:delay-150 in-data-out:duration-300 motion-reduce:transition-none [&_svg]:size-4"
      >
        <svg [appIcon]="cross" stroke-width="2.25"></svg>
      </button>
    </div>
    <div
      #pills
      aria-hidden="true"
      class="absolute inset-x-0 top-[calc(100%+12px)] z-1 grid h-0 justify-items-center"
    ></div>
    <span #message [id]="messageId()" class="sr-only"></span>
  `,
})
class GlassInput {
  /** The text in the field: `[(value)]`, or `[value]` and `(valueChange)`; empty at first by default. */
  readonly value = model("");
  /** The field's name, shown above it. */
  readonly label = input<string>();
  /** The clear button's accessible name. */
  readonly clearLabel = input.required<string>();
  /** The message shown when the browser finds the value invalid (on a form's submit): the field shakes and it rises under the field. */
  readonly invalidMessage = input<(validity: ValidityState) => string>();
  /** The field's type: text by default (email, search, url…). */
  readonly type = input("text");
  /** The field's name in its form. */
  readonly name = input<string>();
  readonly placeholder = input<string>();
  readonly autocomplete = input<string>();
  readonly required = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  /** The field's id; one is made up otherwise. */
  readonly id = input<string>();
  /** More notes that describe the field, by id; its message is one of them. */
  readonly ariaDescribedby = input<string>(undefined, { alias: "aria-describedby" });
  readonly userClass = input("", { alias: "class" });

  protected readonly cross = X;
  private readonly generated = uniqueId("glass-input");
  protected readonly inputId = computed(() => this.id() ?? this.generated);
  protected readonly messageId = computed(() => `${this.inputId()}-message`);
  protected readonly describedBy = computed(() =>
    [this.ariaDescribedby(), this.messageId()].filter(Boolean).join(" "),
  );
  protected readonly classes = computed(() => cn("relative z-2 min-w-0", this.userClass()));
  private readonly field = viewChild.required<ElementRef<HTMLElement>>("field");
  private readonly control = viewChild.required<ElementRef<HTMLInputElement>>("control");
  private readonly clear = viewChild.required<ElementRef<HTMLButtonElement>>("clear");
  private readonly pills = viewChild.required<ElementRef<HTMLElement>>("pills");
  private readonly message = viewChild.required<ElementRef<HTMLElement>>("message");

  constructor() {
    const stage = injectGlassStage();
    const root = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    let part: InputPart | null = null;
    let remove: (() => void) | null = null;
    afterNextRender(() => {
      part = new InputPart(stage, {
        root,
        field: this.field().nativeElement,
        input: this.control().nativeElement,
        clear: this.clear().nativeElement,
        pills: this.pills().nativeElement,
        message: this.message().nativeElement,
      });
      part.invalidMessage = this.invalidMessage();
      remove = stage.add(part);
    });
    effect(() => {
      const message = this.invalidMessage();
      if (part) part.invalidMessage = message;
    });
    // A value the page sets moves the droplet too, once it is in the field.
    afterRenderEffect(() => {
      this.value();
      part?.sync();
    });
    inject(DestroyRef).onDestroy(() => {
      remove?.();
      part?.dispose();
      part = null;
    });
  }

  protected typed(event: Event): void {
    if (event.target instanceof HTMLInputElement) this.value.set(event.target.value);
  }
}

export { GlassInput };
