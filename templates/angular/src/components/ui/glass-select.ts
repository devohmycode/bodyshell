// A select of liquid glass on a GlassStage: its list swells out of its button as one body of glass, held by a
// neck that stretches and snaps; closing plays the same motion backwards. From the keys it opens and closes
// at once: arrows, Home, End, a letter, Enter or Space to choose, Escape to close. Values from the
// liquid-glass kit (glass-select.tsx and glass-popup.tsx).
//
// `<app-glass-select [label]="…" [options]="options" [(value)]="speed" />`: without `value` bound, the select
// holds its choice itself, none at first unless `value` is set.
import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  model,
  viewChild,
} from "@angular/core";
import { cn } from "cn";
import { ChevronDown } from "lucide";

import { injectGlassStage } from "./glass-stage";
import { Icon } from "./icon";
import { uniqueId } from "./lib/id";
import type { Prim } from "./lib/glass/lens";
import { clamp, lerp, smooth, spring, step } from "./lib/glass/motion";
import { Popup, type SurfaceGeo } from "./lib/glass/popup";
import type { PressGeo } from "./lib/glass/press";

interface ListGeo extends SurfaceGeo {
  k: number;
  neck: readonly [number, number];
}

class SelectPart extends Popup {
  onChoose: (value: string) => void = () => {};
  protected override opensOnSelected = true;
  private readonly o = spring();
  private readonly b = spring();
  private snapped = false;
  private rec: { t: number; o: number; b: number }[] = [];
  private play = -1;
  private recDone = false;
  private tg: PressGeo | null = null;
  private lg: ListGeo | null = null;

  override onOpen(): void {
    this.rec = [];
    this.play = -1;
    this.snapped = false;
    this.recDone = false;
    delete this.panel.dataset["itemsIn"];
    if (this.instant) {
      Object.assign(this.o, { v: 1, vel: 0 });
      Object.assign(this.b, { v: 0, vel: 0 });
      this.snapped = true;
      this.panel.dataset["itemsIn"] = "";
    }
  }

  override onClose(): void {
    delete this.panel.dataset["itemsIn"];
    // Closing plays the recorded opening backwards, 2.36 times as fast; without one, a quick spring.
    if (this.instant) {
      this.o.v = 0;
      this.b.v = 0;
      this.play = -1;
      this.closed();
      return;
    }
    this.play = this.rec[this.rec.length - 1]?.t ?? -1;
  }

  override choose(item: HTMLElement, instant: boolean): void {
    const value = item.dataset["value"];
    if (value !== undefined) this.onChoose(value);
    this.close(instant);
  }

  override surfaceG(): ListGeo | null {
    return this.lg;
  }

  step(dt: number): boolean {
    let m = this.stepCommon(dt);
    if (this.isOpen && !this.instant) {
      if (step(this.o, 1, 11, 1, dt, 5e-4)) m = true;
      // The bridge holds on while the list starts out, lets go slowly, and goes fast once the neck has snapped.
      const target = this.o.v < 0.1 ? 1 : 0;
      const omega = this.o.v < 0.1 ? 28 : this.snapped ? 16 : 5.6;
      if (step(this.b, target, omega, 1, dt, 5e-4)) m = true;
      if (this.o.v > 0.85 && !("itemsIn" in this.panel.dataset)) this.panel.dataset["itemsIn"] = "";
      if (!this.recDone) {
        const t = (this.rec[this.rec.length - 1]?.t ?? 0) + dt;
        this.rec.push({ t, o: this.o.v, b: this.b.v });
        if (this.o.v >= 0.995 && this.b.v <= 0.02) this.recDone = true;
        m = true;
      }
    } else if (!this.isOpen && this.play >= 0) {
      this.play -= dt * 2.36;
      const r = this.rec;
      let i = r.length - 1;
      while (i > 0 && (r[i - 1]?.t ?? 0) > this.play) i--;
      const s = r[Math.max(0, i)];
      this.o.v = this.play <= 0 || !s ? 0 : s.o;
      this.b.v = this.play <= 0 || !s ? 0 : s.b;
      if (this.play <= 0) {
        this.play = -1;
        this.closed();
      }
      m = true;
    } else if (!this.isOpen && this.o.v > 0) {
      if (step(this.o, 0, 26, 0.7, dt, 0.01)) m = true;
      else {
        this.o.v = 0;
        this.closed();
      }
      if (this.o.v <= 0.012 && !this.panel.hidden) {
        this.o.v = 0;
        this.closed();
      }
    }
    return m;
  }

  place(): void {
    const g = this.placeTrigger();
    const o = this.o.v;
    const b = clamp(this.b.v, 0, 1.1);
    const W = this.tw;
    const H = this.th;
    if (o <= 0 || this.panel.hidden) {
      this.tg = g;
      this.lg = null;
      this.shadowTo(null);
      return;
    }
    const L = this.stage.rectOf(this.panel);
    const dir = Math.sign(L.y - g.cy) || 1;
    const hold = b * smooth(0, 0.6, o);
    // The trigger sags towards the list while the bridge holds.
    this.tg = { ...g, cy: g.cy + dir * 6 * hold, hx: g.hx - 1.5 * hold, hy: g.hy + hold };
    const edge = g.cy + (dir * H) / 2;
    const t = clamp(o);
    const listNear = dir > 0 ? L.y : L.y + L.h;
    const listFar = dir > 0 ? L.y + L.h : L.y;
    const near = lerp(edge - 6 * dir, listNear - 11 * dir * b, smooth(0, 0.3, t));
    const far = lerp(edge - dir, listFar, o);
    const hx = lerp(0.3 * W, L.w / 2, o);
    const hy = Math.abs(far - near) / 2;
    const k = Math.max(50 * b * smooth(0, 90, dir * (far - edge)), 0.05);
    const gap = dir * (near - edge);
    if (!this.snapped && o > 0.3 && k <= 2 * gap) this.snapped = true;
    this.lg = {
      cx: lerp(g.cx, L.x + L.w / 2, t),
      cy: (near + far) / 2,
      hx,
      hy,
      w: L.w,
      h: L.h,
      r: Math.min(lerp(24, 43.2, b), hx, hy),
      k,
      neck: [g.cx, W * lerp(0.2, 0.6, b)],
    };
    this.shadowTo(this.lg, this.lg.r, smooth(0.6, 1, o));
  }

  shapes(list: Prim[]): void {
    const g = this.tg ?? this.pr.g;
    const l = this.lg;
    list.push(
      this.stage.prim(g, {
        group: this.group,
        ...this.buttonLook(),
        light: this.isOpen && l ? [0, 0, 1, 0] : this.pr.lightVec(g),
        flash: this.pr.flashVec(g),
      }),
    );
    if (!l) return;
    list.push(
      this.stage.prim(l, {
        group: this.group,
        k: l.k,
        r: l.r,
        neck: l.neck,
        ...this.surfaceLook(),
        light: this.lightOn(l),
        flash: this.choiceFlash(l, smooth(0.5, 1, this.o.v)),
      }),
    );
  }
}

/** One choice of a GlassSelect. */
export interface GlassSelectOption {
  readonly value: string;
  readonly label: string;
  readonly disabled?: boolean;
}

@Component({
  selector: "app-glass-select",
  imports: [Icon],
  host: {
    "data-slot": "glass-select",
    "data-glass-skip": "",
    "[class]": "classes()",
  },
  template: `
    <span [id]="ids.name" class="px-1 text-sm leading-tight font-medium text-foreground">{{ label() }}</span>
    <span #wrap class="block">
      <button
        #trigger
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded="false"
        [attr.aria-controls]="ids.list"
        [attr.aria-labelledby]="ids.name + ' ' + ids.value"
        class="flex h-12 w-full origin-center cursor-pointer touch-none items-center justify-between gap-2 rounded-full border-0 bg-transparent pr-4 pl-5 text-[15px] leading-none font-medium whitespace-nowrap text-foreground outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring in-data-[glass=css]:bg-background/60 in-data-[glass=css]:ring-1 in-data-[glass=css]:ring-foreground/10 in-data-[glass=wait]:bg-background/60 [&_svg]:size-4 [&_svg]:shrink-0"
      >
        <span [id]="ids.value" [class.text-muted-foreground]="!selected()">{{
          selected()?.label ?? placeholder()
        }}</span>
        <svg [appIcon]="chevron" class="text-muted-foreground"></svg>
      </button>
    </span>
    <span
      #shadow
      aria-hidden="true"
      class="pointer-events-none absolute top-0 left-0 opacity-0 shadow-[0_20px_48px_rgb(0_0_0/0.105),0_3px_10px_rgb(0_0_0/0.045)]"
    ></span>
    <div
      #panel
      [id]="ids.list"
      hidden
      class="absolute inset-x-0 top-[calc(100%+12px)] z-2 text-[15px] leading-tight font-medium text-foreground in-data-[glass=css]:rounded-3xl in-data-[glass=css]:border in-data-[glass=css]:bg-background/85 in-data-[glass=css]:backdrop-blur-lg"
    >
      <div #list role="listbox" [attr.aria-labelledby]="ids.name" class="flex flex-col p-1.5">
        @for (option of options(); track option.value; let index = $index) {
          <div
            role="option"
            tabindex="-1"
            [attr.data-value]="option.value"
            [attr.aria-selected]="option.value === value()"
            [attr.aria-disabled]="option.disabled ? 'true' : null"
            [style.--i]="index"
            class="flex h-10 translate-y-1.5 cursor-pointer items-center rounded-2xl px-3.5 whitespace-nowrap opacity-0 transition-[opacity,translate] duration-70 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-disabled:cursor-default aria-selected:font-semibold data-highlighted:bg-foreground/8 in-data-items-in:translate-y-0 in-data-items-in:opacity-100 in-data-items-in:delay-[calc(var(--i)*60ms)] in-data-items-in:duration-220 in-data-items-in:ease-out in-data-items-in:aria-disabled:opacity-40 motion-reduce:transition-none in-data-[glass=css]:translate-y-0 in-data-[glass=css]:opacity-100 in-data-[glass=css]:aria-disabled:opacity-40"
          >
            {{ option.label }}
          </div>
        }
      </div>
    </div>
  `,
})
class GlassSelect {
  /** The value chosen: `[(value)]`, or `[value]` and `(valueChange)`; none at first by default. */
  readonly value = model<string>();
  /** The select's name, shown above it. */
  readonly label = input.required<string>();
  /** What the button says while nothing is chosen. */
  readonly placeholder = input<string>();
  readonly options = input.required<readonly GlassSelectOption[]>();
  readonly userClass = input("", { alias: "class" });

  protected readonly chevron = ChevronDown;
  private readonly id = uniqueId("glass-select");
  protected readonly ids = { name: `${this.id}-label`, value: `${this.id}-value`, list: `${this.id}-list` };
  protected readonly selected = computed(() => this.options().find((option) => option.value === this.value()));
  protected readonly classes = computed(() =>
    cn("relative z-2 flex w-[min(256px,100%-32px)] flex-col items-stretch gap-2", this.userClass()),
  );
  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>("trigger");
  private readonly wrap = viewChild.required<ElementRef<HTMLElement>>("wrap");
  private readonly shadow = viewChild.required<ElementRef<HTMLElement>>("shadow");
  private readonly panel = viewChild.required<ElementRef<HTMLElement>>("panel");
  private readonly list = viewChild.required<ElementRef<HTMLElement>>("list");

  constructor() {
    const stage = injectGlassStage();
    const root = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    let part: SelectPart | null = null;
    let remove: (() => void) | null = null;
    afterNextRender(() => {
      part = new SelectPart(stage, {
        root,
        trigger: this.trigger().nativeElement,
        wrap: this.wrap().nativeElement,
        panel: this.panel().nativeElement,
        list: this.list().nativeElement,
        shadow: this.shadow().nativeElement,
      });
      part.onChoose = (next) => this.value.set(next);
      remove = stage.add(part);
    });
    inject(DestroyRef).onDestroy(() => {
      remove?.();
      part?.dispose();
      part = null;
    });
  }
}

export { GlassSelect };
