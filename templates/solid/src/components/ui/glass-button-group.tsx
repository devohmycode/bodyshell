// A toolbar of glass buttons: related actions share one body of glass that swells as a whole under the
// pointer, and an icon opens into its word while pointed at or focused. Bodies are of inverse, surface or
// clear glass; clear glass turns its text light over a dark picture. Values from the liquid-glass kit.
import { cn } from "cn";
import {
  createContext,
  createEffect,
  createSignal,
  type JSX,
  onCleanup,
  onMount,
  Show,
  splitProps,
  useContext,
} from "solid-js";

import { useGlassStage } from "./glass-stage.tsx";
import type { Prim } from "./lib/glass/lens.ts";
import { clamp, COHESION, lerp, smooth } from "./lib/glass/motion.ts";
import { bindPress, Press } from "./lib/glass/press.ts";
import { ask, type Part, type Stage } from "./lib/glass/stage.ts";

/** Inverse glass takes the text colour, surface glass the card's, clear glass the stage's tint. */
type Material = "inverse" | "surface" | "clear";

interface Body {
  readonly element: HTMLElement;
  readonly pr: Press;
  readonly group: number;
  readonly unbind: () => void;
  w: number;
  h: number;
  x: number;
  y: number;
  applied: [number, number];
  toneKey: string;
  toneSource: HTMLCanvasElement | null;
}

/** Every body of one toolbar on its stage. */
class GroupPart implements Part {
  readonly stage: Stage;
  readonly toolbar: HTMLElement;
  /** Until when the glass follows the bodies' new sizes (an icon opening into its word). */
  followUntil = 0;
  onKeep: (keep: boolean) => void = () => {};
  private keep: boolean | null = null;
  private readonly bodies = new Map<HTMLElement, Body>();

  constructor(stage: Stage, toolbar: HTMLElement) {
    this.stage = stage;
    this.toolbar = toolbar;
  }

  dispose(): void {
    for (const body of this.bodies.values()) this.forget(body);
    this.bodies.clear();
  }

  private forget(body: Body): void {
    body.unbind();
    body.element.style.translate = "";
    body.element.style.scale = "";
  }

  /** The bodies in the toolbar now, each with its own press. */
  private sync(): Body[] {
    const found = Array.from(this.toolbar.querySelectorAll<HTMLElement>("[data-glass-body]"));
    for (const [element, body] of this.bodies) {
      if (!found.includes(element)) {
        this.forget(body);
        this.bodies.delete(element);
      }
    }
    return found.map((element) => {
      let body = this.bodies.get(element);
      if (!body) {
        const pr = new Press();
        // The whole body answers, wherever on it the pointer is; hover counts from a mouse only.
        const unbind = bindPress(element, pr, this.stage, { mouseOnly: true, geo: () => pr.g });
        body = {
          element,
          pr,
          group: this.stage.group(),
          unbind,
          w: 1,
          h: 1,
          x: 0,
          y: 0,
          applied: [0, 0],
          toneKey: "",
          toneSource: null,
        };
        this.bodies.set(element, body);
      }
      return body;
    });
  }

  resize(width: number): void {
    const keep = width >= 440;
    if (keep !== this.keep) {
      this.keep = keep;
      this.onKeep(keep);
    }
  }

  step(dt: number): boolean {
    let moving = performance.now() < this.followUntil;
    for (const b of this.sync()) {
      b.w = b.element.offsetWidth || 1;
      b.h = b.element.offsetHeight || 1;
      const rect = this.stage.rectOf(b.element);
      b.x = rect.x + rect.w / 2 - b.applied[0];
      b.y = rect.y + rect.h / 2 - b.applied[1];
      if (b.pr.step(dt, b.w, b.h, b.x, b.y, this.stage.pull)) moving = true;
    }
    return moving;
  }

  /** Clear glass takes the colour of what lies under it: its text turns light over a dark picture (data-glass-tone). */
  private tone(b: Body): void {
    const s = this.stage;
    const source = s.backdrop;
    if (b.element.dataset["material"] !== "clear" || !source || s.state !== "ready") return;
    const key = `${Math.round(b.x / 4)},${Math.round(b.y / 4)},${b.w},${s.lens.tint},${s.dark},${s.texSize.join("x")}`;
    if (key === b.toneKey && source === b.toneSource) return;
    b.toneKey = key;
    b.toneSource = source;
    try {
      const k = source.width / s.texSize[0];
      const pixels = source
        .getContext("2d", { willReadFrequently: true })
        ?.getImageData(
          Math.max(0, Math.round((b.x - b.w / 2) * k)),
          Math.round(b.y * k),
          Math.max(1, Math.round(b.w * k)),
          1,
        ).data;
      if (!pixels) return;
      let sum = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        sum +=
          (0.2126 * (pixels[i] ?? 0) +
            0.7152 * (pixels[i + 1] ?? 0) +
            0.0722 * (pixels[i + 2] ?? 0)) /
          255;
      }
      const under = sum / (pixels.length / 4);
      const seen = lerp(under, s.dark ? 0 : 1, s.lens.tint * 0.85);
      b.element.dataset["tone"] = seen < 0.45 ? "light" : "dark";
    } catch (error) {
      console.warn(error);
    }
  }

  place(): void {
    for (const b of this.bodies.values()) {
      this.tone(b);
      const g = b.pr.geo(b.w, b.h, b.x, b.y);
      b.applied = [b.pr.px.v, b.pr.py.v];
      b.element.style.translate = `${b.pr.px.v.toFixed(2)}px ${b.pr.py.v.toFixed(2)}px`;
      b.element.style.scale = `${(b.pr.scale.v * g.sx).toFixed(4)} ${(b.pr.scale.v * g.sy).toFixed(4)}`;
    }
  }

  shapes(list: Prim[]): void {
    const k = clamp(COHESION.reach * 40, COHESION.reachMin, COHESION.reachMax);
    const bodies = [...this.bodies.values()];
    for (const b of bodies) {
      const g = b.pr.g;
      let join = 0;
      for (const o of bodies) {
        if (o === b) continue;
        const gap = Math.max(
          Math.abs(o.pr.g.cx - g.cx) - o.pr.g.hx - g.hx,
          Math.abs(o.pr.g.cy - g.cy) - o.pr.g.hy - g.hy,
        );
        join = Math.max(join, smooth(k / 2, 0, gap));
      }
      const material = b.element.dataset["material"];
      const tint =
        material === "inverse"
          ? ([...this.stage.color("var(--foreground)").rgb, 1.1] as const)
          : material === "surface"
            ? ([...this.stage.color("var(--card)").rgb, 1.1] as const)
            : this.stage.tint(this.stage.lens.tint);
      list.push(
        this.stage.prim(g, {
          group: b.group,
          k,
          tint,
          light: b.pr.lightVec(g),
          flash: b.pr.flashVec(g),
          cross: COHESION.light * join,
        }),
      );
    }
  }
}

interface GroupContext {
  /** Whether the items marked `keep` stay open: when the stage is wide enough. */
  readonly keep: boolean;
  /** Tells the glass to follow the bodies' sizes for a moment. */
  readonly follow: () => void;
}
const GroupContext = createContext<GroupContext>({ keep: false, follow: () => {} });

type GlassButtonGroupProps = Omit<JSX.HTMLAttributes<HTMLDivElement>, "role"> & {
  /** What the toolbar is called for a screen reader. */
  readonly label: string;
};

function GlassButtonGroup(props: GlassButtonGroupProps) {
  const [local, others] = splitProps(props, ["label", "class", "children"]);
  const stage = useGlassStage();
  let toolbar!: HTMLDivElement;
  let part: GroupPart | null = null;
  const [keep, setKeep] = createSignal(false);
  const follow = () => {
    if (part) part.followUntil = performance.now() + 570;
    ask();
  };

  const items = () => Array.from(toolbar.querySelectorAll<HTMLElement>("[data-glass-item]"));
  const onKeyDown = (event: KeyboardEvent) => {
    const list = items();
    const index = list.indexOf(document.activeElement as HTMLElement);
    if (index < 0) return;
    const to = (
      { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: list.length - 1 } as Record<
        string,
        number
      >
    )[event.key];
    if (to === undefined) return;
    event.preventDefault();
    list[(to + list.length) % list.length]?.focus();
  };
  const onFocusIn = (event: FocusEvent) => {
    const list = items();
    if (!list.includes(event.target as HTMLElement)) return;
    list.forEach((item) => {
      item.tabIndex = item === event.target ? 0 : -1;
      item.setAttribute("data-roved", "");
    });
  };

  onMount(() => {
    const made = new GroupPart(stage, toolbar);
    made.onKeep = setKeep;
    part = made;
    const remove = stage.add(made);
    // One tab stop: the first item, then the one last focused.
    items().forEach((item, index) => {
      if (!item.hasAttribute("data-roved")) item.tabIndex = index === 0 ? 0 : -1;
    });
    toolbar.addEventListener("keydown", onKeyDown);
    toolbar.addEventListener("focusin", onFocusIn);
    onCleanup(() => {
      toolbar.removeEventListener("keydown", onKeyDown);
      toolbar.removeEventListener("focusin", onFocusIn);
      remove();
      made.dispose();
      part = null;
    });
  });

  const context: GroupContext = {
    get keep() {
      return keep();
    },
    follow,
  };

  return (
    <GroupContext.Provider value={context}>
      <div
        {...others}
        ref={toolbar}
        role="toolbar"
        aria-label={local.label}
        data-slot="glass-button-group"
        data-glass-skip=""
        class={cn("relative z-2 flex gap-2", local.class)}
      >
        {local.children}
      </div>
    </GroupContext.Provider>
  );
}

type GlassButtonGroupBodyProps = JSX.HTMLAttributes<HTMLDivElement> & {
  /** The body's glass: inverse (the text colour), surface (the card's, default) or clear. */
  readonly material?: Material | undefined;
};

function GlassButtonGroupBody(props: GlassButtonGroupBodyProps) {
  const [local, others] = splitProps(props, ["material", "class"]);
  const material = () => local.material ?? "surface";
  return (
    <div
      data-glass-body=""
      data-material={material()}
      class={cn(
        "inline-flex h-10 origin-center touch-none items-center rounded-full p-1 select-none",
        material() === "inverse" &&
          "text-card in-data-[glass=css]:bg-foreground in-data-[glass=wait]:bg-foreground",
        material() === "surface" &&
          "text-card-foreground in-data-[glass=css]:bg-card in-data-[glass=wait]:bg-card",
        material() === "clear" &&
          "text-foreground data-[tone=dark]:text-foreground data-[tone=light]:text-background dark:data-[tone=dark]:text-background dark:data-[tone=light]:text-foreground in-data-[glass=css]:bg-background/60 in-data-[glass=css]:backdrop-blur-[6px] in-data-[glass=wait]:bg-background/60 in-data-[glass=wait]:backdrop-blur-[6px]",
        local.class,
      )}
      {...others}
    />
  );
}

type GlassButtonGroupItemProps = Omit<JSX.ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  /** The item's icon. */
  readonly icon: JSX.Element;
  /** Its name, and the word it opens into when `reveal` is set. */
  readonly label: string;
  /** Opens into its word while pointed at or focused from the keyboard. */
  readonly reveal?: boolean | undefined;
  /** Stays open while the stage is wide enough. */
  readonly keep?: boolean | undefined;
};

function GlassButtonGroupItem(props: GlassButtonGroupItemProps) {
  const [local, others] = splitProps(props, ["icon", "label", "reveal", "keep", "class"]);
  const group = useContext(GroupContext);
  const [pointed, setPointed] = createSignal(false);
  let element!: HTMLButtonElement;
  let word: HTMLSpanElement | undefined;
  let later = 0;
  const open = () =>
    (local.reveal ?? false) && (pointed() || ((local.keep ?? false) && group.keep));

  // An icon opens into its word and back in 320 ms; the body's glass follows its new size.
  createEffect(() => {
    const opened = open();
    void local.label;
    if (!word) return;
    word.style.width = opened
      ? `${(word.firstElementChild as HTMLElement | null)?.offsetWidth ?? 0}px`
      : "0px";
    group.follow();
  });

  onMount(() => {
    const enter = () => {
      clearTimeout(later);
      setPointed(true);
    };
    const leave = (event: PointerEvent) => {
      clearTimeout(later);
      if (event.pointerType === "touch") later = window.setTimeout(() => setPointed(false), 1200);
      else setPointed(false);
    };
    const focus = () => {
      if (element.matches(":focus-visible")) setPointed(true);
    };
    const blur = () => setPointed(false);
    element.addEventListener("pointerenter", enter);
    element.addEventListener("pointerleave", leave);
    element.addEventListener("focus", focus);
    element.addEventListener("blur", blur);
    onCleanup(() => {
      clearTimeout(later);
      element.removeEventListener("pointerenter", enter);
      element.removeEventListener("pointerleave", leave);
      element.removeEventListener("focus", focus);
      element.removeEventListener("blur", blur);
    });
  });

  return (
    <button
      ref={element}
      type="button"
      aria-label={local.label}
      data-glass-item=""
      data-open={open() ? "" : undefined}
      class={cn(
        "inline-flex h-8 min-w-8 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-0 text-sm leading-none font-semibold whitespace-nowrap text-inherit outline-none transition-[padding] duration-[320ms] ease-[cubic-bezier(.4,0,.6,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-open:px-3.5 motion-reduce:transition-none [&_svg]:size-4 [&_svg]:shrink-0",
        local.class,
      )}
      {...others}
    >
      {local.icon}
      <Show when={local.reveal}>
        <span
          ref={word}
          aria-hidden={!open()}
          class={cn(
            "inline-block w-0 overflow-hidden opacity-0 transition-[width,opacity] duration-[320ms] ease-[cubic-bezier(.4,0,.6,1)] motion-reduce:transition-none",
            open() && "opacity-100",
          )}
        >
          <span class="inline-block pl-2">{local.label}</span>
        </span>
      </Show>
    </button>
  );
}

export { GlassButtonGroup, GlassButtonGroupBody, GlassButtonGroupItem };
