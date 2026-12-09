// A select of liquid glass on a GlassStage: its list swells out of its button as one body of glass, held by a
// neck that stretches and snaps; closing plays the same motion backwards. From the keys it opens and closes
// at once: arrows, Home, End, a letter, Enter or Space to choose, Escape to close. Values from the
// liquid-glass kit (glass-select.tsx and glass-popup.tsx).
import { cn } from "cn";
import ChevronDownIcon from "lucide-solid/icons/chevron-down";
import {
  createMemo,
  createSignal,
  createUniqueId,
  Index,
  onCleanup,
  onMount,
  untrack,
} from "solid-js";

import { useGlassStage } from "./glass-stage.tsx";
import type { Prim } from "./lib/glass/lens.ts";
import { clamp, lerp, smooth, spring, step } from "./lib/glass/motion.ts";
import { Popup, type SurfaceGeo } from "./lib/glass/popup.ts";
import type { PressGeo } from "./lib/glass/press.ts";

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

/** One choice of a GlassSelect (its label shows in the list and, once chosen, on the button). */
export interface GlassSelectOption {
  readonly value: string;
  readonly label: string;
  readonly disabled?: boolean | undefined;
}

function GlassSelect(props: {
  /** The select's name, shown above it. */
  readonly label: string;
  /** What the button says while nothing is chosen. */
  readonly placeholder?: string | undefined;
  readonly options: readonly GlassSelectOption[];
  /** The value chosen, when the page holds it. */
  readonly value?: string | undefined;
  /** The value chosen at first, when the select holds it. */
  readonly defaultValue?: string | undefined;
  readonly onValueChange?: ((value: string) => void) | undefined;
  readonly class?: string | undefined;
}) {
  const stage = useGlassStage();
  let root!: HTMLDivElement;
  let trigger!: HTMLButtonElement;
  let wrap!: HTMLSpanElement;
  let shadow!: HTMLSpanElement;
  let panel!: HTMLDivElement;
  let list!: HTMLDivElement;
  const [own, setOwn] = createSignal(untrack(() => props.defaultValue));
  const chosen = () => props.value ?? own();
  const selected = createMemo(() => props.options.find((option) => option.value === chosen()));
  const id = createUniqueId();

  onMount(() => {
    const made = new SelectPart(stage, { root, trigger, wrap, panel, list, shadow });
    made.onChoose = (next) => {
      if (props.value === undefined) setOwn(next);
      props.onValueChange?.(next);
    };
    const remove = stage.add(made);
    onCleanup(() => {
      remove();
      made.dispose();
    });
  });

  return (
    <div
      ref={root}
      data-slot="glass-select"
      data-glass-skip=""
      class={cn(
        "relative z-2 flex w-[min(256px,100%-32px)] flex-col items-stretch gap-2",
        props.class,
      )}
    >
      <span id={`${id}-label`} class="px-1 text-sm leading-tight font-medium text-foreground">
        {props.label}
      </span>
      <span ref={wrap} class="block">
        <button
          ref={trigger}
          type="button"
          role="combobox"
          aria-haspopup="listbox"
          aria-expanded="false"
          aria-controls={`${id}-list`}
          aria-labelledby={`${id}-label ${id}-value`}
          class="flex h-12 w-full origin-center cursor-pointer touch-none items-center justify-between gap-2 rounded-full border-0 bg-transparent pr-4 pl-5 text-[15px] leading-none font-medium whitespace-nowrap text-foreground outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring in-data-[glass=css]:bg-background/60 in-data-[glass=css]:ring-1 in-data-[glass=css]:ring-foreground/10 in-data-[glass=wait]:bg-background/60 [&_svg]:size-4 [&_svg]:shrink-0"
        >
          <span id={`${id}-value`} class={selected() ? undefined : "text-muted-foreground"}>
            {selected()?.label ?? props.placeholder}
          </span>
          <ChevronDownIcon aria-hidden="true" class="text-muted-foreground" />
        </button>
      </span>
      <span
        ref={shadow}
        aria-hidden="true"
        class="pointer-events-none absolute top-0 left-0 opacity-0 shadow-[0_20px_48px_rgb(0_0_0/0.105),0_3px_10px_rgb(0_0_0/0.045)]"
      />
      <div
        ref={panel}
        id={`${id}-list`}
        hidden
        class="absolute inset-x-0 top-[calc(100%+12px)] z-2 text-[15px] leading-tight font-medium text-foreground in-data-[glass=css]:rounded-3xl in-data-[glass=css]:border in-data-[glass=css]:bg-background/85 in-data-[glass=css]:backdrop-blur-lg"
      >
        <div ref={list} role="listbox" aria-labelledby={`${id}-label`} class="flex flex-col p-1.5">
          <Index each={props.options}>
            {(option, index) => (
              <div
                role="option"
                tabIndex={-1}
                data-value={option().value}
                aria-selected={option().value === chosen()}
                aria-disabled={option().disabled ? true : undefined}
                style={{ "--i": String(index) }}
                class="flex h-10 translate-y-1.5 cursor-pointer items-center rounded-2xl px-3.5 whitespace-nowrap opacity-0 transition-[opacity,translate] duration-70 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-disabled:cursor-default aria-selected:font-semibold data-highlighted:bg-foreground/8 in-data-items-in:translate-y-0 in-data-items-in:opacity-100 in-data-items-in:delay-[calc(var(--i)*60ms)] in-data-items-in:duration-220 in-data-items-in:ease-out in-data-items-in:aria-disabled:opacity-40 motion-reduce:transition-none in-data-[glass=css]:translate-y-0 in-data-[glass=css]:opacity-100 in-data-[glass=css]:aria-disabled:opacity-40"
              >
                {option().label}
              </div>
            )}
          </Index>
        </div>
      </div>
    </div>
  );
}

export { GlassSelect };
