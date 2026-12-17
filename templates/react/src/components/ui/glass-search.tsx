// A search field of liquid glass on a GlassStage. Left empty under the pointer or the focus for 2 s, it lets
// its layers out of its end as a chain of droplets (press one to search only there); typing melts them back
// and the field grows down into its results. Up and down move through the results, Enter opens one, Escape
// clears the text, then the layer. Values from the liquid-glass kit (glass-search.tsx, BUD in engine.ts).
import { cn } from "cn";
import { Search } from "lucide-react";
import { type ReactNode, useEffect, useId, useMemo, useRef, useState } from "react";

import { useGlassStage } from "./glass-stage.tsx";
import type { Geo, Prim } from "./lib/glass/lens.ts";
import {
  choiceFlash,
  choiceVec,
  clamp,
  landChoice,
  lerp,
  light,
  lightVec,
  reduced,
  smooth,
  spring,
  type Spring,
  step,
  stepChoice,
  stepLight,
} from "./lib/glass/motion.ts";
import { listen } from "./lib/glass/press.ts";
import { ask, type Part, type Stage } from "./lib/glass/stage.ts";
import type { SurfaceGeo } from "./lib/glass/popup.ts";

interface Parts {
  readonly root: HTMLElement;
  readonly host: HTMLElement;
  readonly row: HTMLElement;
  readonly body: HTMLElement;
  readonly drops: HTMLElement;
  readonly input: HTMLInputElement;
}

class SearchPart implements Part {
  readonly stage: Stage;
  readonly el: Parts;
  /** What the field holds: no text, a layer chosen, results shown. */
  empty = true;
  layered = false;
  open = false;
  private readonly group: number;
  private readonly b = spring();
  private clock = 0;
  private closing = 1;
  private readonly hgt = spring(48);
  private hover = false;
  private focus = false;
  private waitAt = 0;
  private apart = false;
  private readonly light = light();
  private held = false;
  private readonly fl = choiceFlash();
  private flH = 44;
  private n = 0;
  private drops: { el: HTMLElement; s: Spring }[] = [];
  private g: SurfaceGeo | null = null;
  private dg: ((Geo & { k: number }) | null)[] = [];
  private readonly off: () => void;

  constructor(stage: Stage, el: Parts) {
    this.stage = stage;
    this.el = el;
    this.group = stage.group();
    const root = listen(el.root);
    root.on("pointerenter", (e) => {
      if (e.pointerType !== "mouse") return;
      this.hover = true;
      this.arm();
    });
    root.on("pointerleave", () => {
      this.hover = false;
      this.arm();
    });
    const input = listen(el.input);
    input.on("focus", () => {
      this.focus = true;
      this.arm();
    });
    input.on("blur", () => {
      this.focus = false;
      this.arm();
    });
    const host = listen(el.host);
    // A press on the glass lights it there; on a result or a chip, also the light of a choice.
    host.on("pointerdown", (e) => {
      if (e.button !== 0 || !this.g) return;
      const p = stage.toBox(e);
      this.held = true;
      this.light.liAt = [p[0] - this.g.cx, p[1] - this.g.cy];
      const target = e.target instanceof Element ? e.target : null;
      const pick = target?.closest<HTMLElement>("[role=option],[data-glass-chip]");
      if (pick) {
        this.flH = pick.offsetHeight;
        landChoice(this.fl, this.light.liAt[0], this.light.liAt[1]);
      }
      if (!target?.closest("input,button,[role=option]")) {
        e.preventDefault();
        el.input.focus();
      }
      ask();
    });
    for (const type of ["pointerup", "pointercancel", "pointerleave"] as const) {
      host.on(type, () => {
        this.held = false;
        ask();
      });
    }
    this.off = () => {
      root.off();
      input.off();
      host.off();
    };
  }

  dispose(): void {
    this.off();
    this.el.host.style.height = "";
  }

  /** As many droplets as the field has room for (two at least, four at most), each at its place. */
  resize(): void {
    const buttons = Array.from(this.el.drops.children) as HTMLElement[];
    const room = Math.min(4, buttons.length, Math.floor((this.el.host.offsetWidth - 120) / 56));
    this.n = room >= 2 ? room : 0;
    this.drops = buttons.map((button, index) => ({ el: button, s: this.drops[index]?.s ?? spring() }));
    buttons.forEach((button, index) => {
      button.style.right = `${(this.n - 1 - index) * 56}px`;
      button.style.display = index < this.n ? "" : "none";
    });
    this.el.row.style.setProperty("--out", `${this.n * 56 + 8}px`);
    this.arm();
  }

  /** Bud out once the field has stayed empty under the pointer or the focus for 2 s; melt back as soon as that ends. */
  arm(): void {
    const want = (this.hover || this.focus) && this.empty && !this.layered && this.n >= 2;
    if (!want) {
      this.apart = false;
      this.waitAt = 0;
    } else if (!this.apart && !this.waitAt) this.waitAt = performance.now() + 2000;
    this.el.row.toggleAttribute("data-out", this.apart);
    ask();
  }

  step(dt: number): boolean {
    let m = false;
    const still = reduced();
    if (this.waitAt && (still || performance.now() >= this.waitAt)) {
      this.waitAt = 0;
      this.apart = true;
      this.el.row.toggleAttribute("data-out", true);
      m = true;
    }
    if (this.waitAt) m = true;
    // The body pulls back first, then the droplets come out one after the other; going back in is one quick motion.
    const [bo, bz] = this.apart ? [9, 0.6] : [31.46, 1];
    if (step(this.b, this.apart ? 1 : 0, bo, bz, dt, 5e-4)) m = true;
    this.clock = this.apart ? this.clock + dt : 0;
    this.drops.forEach((d, i) => {
      if (i >= this.n) return;
      const out = this.apart && (still || this.clock >= (i ? 0.117 + 0.05 + (i - 1) * 0.02 : 0.117));
      const [o, z] = out ? [10.8, 0.75] : [31.46, 1];
      if (step(d.s, out ? 1 : 0, o, z, dt, 5e-4) || (this.apart && !out)) m = true;
      d.el.tabIndex = d.s.v > 0.5 ? 0 : -1;
      d.el.setAttribute("aria-hidden", String(d.s.v <= 0.5));
    });
    const closing = still ? (this.apart ? 0 : 1) : clamp(this.closing + (this.apart ? -1 : 1) * dt * 12);
    if (closing !== this.closing) {
      this.closing = closing;
      m = true;
    }
    // The field grows down into its results.
    const goal = 48 + (this.open ? this.el.body.offsetHeight : 0);
    if (this.open && Math.abs(this.hgt.vel) <= 0.5 && this.hgt.v > 48.5) Object.assign(this.hgt, { v: goal, vel: 0 });
    else if (step(this.hgt, goal, goal > this.hgt.v ? 9.149 : 8.761, 1, dt, 0.05)) m = true;
    if (stepLight(this.light, this.held, dt)) m = true;
    if (stepChoice(this.fl, dt)) m = true;
    return m;
  }

  place(): void {
    const H = Math.max(40.8, this.hgt.v);
    const { host, root } = this.el;
    host.style.height = `${H.toFixed(2)}px`;
    root.toggleAttribute("data-open", H > 49);
    const r = this.stage.rectOf(host);
    const w = r.w;
    const cx = r.x + w / 2;
    const cy = r.y + 24;
    const t = clamp(this.b.v, 0, 1.2);
    const P = this.n * 56 * t;
    // While the droplets are out, the body's end recedes; once open, the body is the whole field.
    this.g = { cx: cx - P / 2, cy: r.y + H / 2, hx: w / 2 - P / 2, hy: H / 2, w, h: H, r: H > 49 ? 24 : H / 2 - 0.5 };
    const X = (i: number) => w / 2 - 24 - (this.n - 1 - i) * 56;
    this.dg = this.drops.map((d, i) => {
      const k = Math.min(d.s.v, 1.06);
      const icon =
        d.el.firstElementChild instanceof SVGElement || d.el.firstElementChild instanceof HTMLElement
          ? d.el.firstElementChild
          : null;
      if (i >= this.n || k <= 0.001) {
        d.el.style.opacity = "0";
        d.el.style.pointerEvents = "none";
        return null;
      }
      const size = lerp(0.35, 1, smooth(0, Math.min(1, 0.55 + 0.05 * i), k));
      const x = lerp(lerp(X(0), X(i), 0.5), X(i), k);
      const f = clamp((k - 0.7) / 0.29);
      d.el.style.opacity = "";
      d.el.style.pointerEvents = "";
      d.el.style.translate = `${(x - X(i)).toFixed(2)}px 0`;
      d.el.style.scale = size.toFixed(3);
      if (icon) {
        icon.style.opacity = f.toFixed(3);
        icon.style.scale = (0.4 + 0.6 * f).toFixed(3);
        icon.style.filter = `blur(${((1 - f) * 7).toFixed(2)}px)`;
      }
      return {
        cx: cx + x,
        cy,
        hx: 24 * size,
        hy: 24 * size,
        k: 48 * 0.26 * smooth(0, 0.15, k) * (1 - smooth(0.8, 1, k)) * (1 - 0.6 * this.closing),
      };
    });
  }

  shapes(list: Prim[]): void {
    const g = this.g;
    if (!g) return;
    const look = {
      tint: this.stage.tint(0.74),
      frost: 3.5,
      sat: 2,
      shine: 0.41,
      bend: 17.6,
      bevel: 20.16,
      disp: 0.12,
      mag: 0,
      shadow: 0.7,
    };
    list.push(
      this.stage.prim(g, {
        group: this.group,
        r: g.r,
        ...look,
        light: lightVec(this.light, g),
        flash: choiceVec(this.fl, g, this.flH),
      }),
    );
    for (const d of this.dg)
      if (d) list.push(this.stage.prim(d, { group: this.group, k: Math.max(d.k, 1e-3), r: d.hy, ...look }));
  }
}

/** A place to search in: its name and icon (its droplet), and what it holds. */
export interface GlassSearchLayer {
  readonly value: string;
  readonly label: string;
  readonly icon: ReactNode;
  readonly items: readonly { readonly label: string; readonly description?: string }[];
}

interface Row {
  readonly label: string;
  readonly description: string | undefined;
  readonly layer: GlassSearchLayer;
  readonly rank: number;
}

/** Text without its accents and case, to compare. */
const fold = (text: string) => text.normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/ı/g, "i").toLowerCase();

function GlassSearch({
  layers,
  label,
  placeholder,
  resultsLabel,
  emptyText,
  onRun,
  className,
}: {
  readonly layers: readonly GlassSearchLayer[];
  /** The field's accessible name. */
  readonly label: string;
  readonly placeholder?: string;
  /** The results' accessible name. */
  readonly resultsLabel: string;
  /** What shows when nothing matches. */
  readonly emptyText: ReactNode;
  /** A result was opened (Enter, or a press on it). */
  readonly onRun?: (item: { readonly label: string; readonly description?: string }, layer: GlassSearchLayer) => void;
  readonly className?: string;
}) {
  const stage = useGlassStage();
  const root = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const drops = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const part = useRef<SearchPart | null>(null);
  const [query, setQuery] = useState("");
  const [layerValue, setLayerValue] = useState<string | null>(null);
  const [hi, setHi] = useState(0);
  const id = useId();
  const layer = layers.find((entry) => entry.value === layerValue) ?? null;
  const q = fold(query.trim());
  const open = q !== "" || layer !== null;

  const found = useMemo(() => {
    const rows: Row[] = [];
    for (const place of layer ? [layer] : layers) {
      for (const item of place.items) {
        const f = fold(item.label);
        const rank = !q
          ? layer
            ? 1
            : 0
          : f.startsWith(q)
            ? 5
            : f.split(/\s+/).some((word) => word.startsWith(q))
              ? 4
              : f.includes(q)
                ? 3
                : 0;
        if (rank) rows.push({ label: item.label, description: item.description, layer: place, rank });
      }
    }
    rows.sort((a, b) => b.rank - a.rank);
    const answered = [...new Set(rows.map((entry) => entry.layer))];
    return { rows: rows.slice(0, layer ? 6 : 3), chips: !layer && answered.length >= 2 ? answered : [] };
  }, [layers, layer, q]);
  // Closing, the field keeps showing what it showed while it shrinks.
  const shown = useRef(found);
  if (open) shown.current = found;
  const { rows, chips } = open ? found : shown.current;

  useEffect(() => {
    if (!root.current || !host.current || !row.current || !body.current || !drops.current || !input.current) return;
    const made = new SearchPart(stage, {
      root: root.current,
      host: host.current,
      row: row.current,
      body: body.current,
      drops: drops.current,
      input: input.current,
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
    const made = part.current;
    if (!made) return;
    made.empty = query === "";
    made.layered = layer !== null;
    made.open = open;
    made.arm();
  }, [query, layer, open]);

  // The droplets follow the layers.
  useEffect(() => {
    part.current?.resize();
  }, [layers.length]);

  const pick = (next: GlassSearchLayer | null) => {
    setLayerValue(next?.value ?? null);
    setQuery("");
    setHi(0);
    input.current?.focus();
  };
  const run = (index: number) => {
    const chosen = rows[index];
    if (!chosen) return;
    setQuery("");
    setLayerValue(null);
    setHi(0);
    onRun?.(
      { label: chosen.label, ...(chosen.description === undefined ? {} : { description: chosen.description }) },
      chosen.layer,
    );
  };

  return (
    <div
      ref={root}
      data-slot="glass-search"
      data-glass-skip=""
      className={cn("relative z-2 h-12 w-[min(400px,100%-32px)]", className)}
    >
      <div
        ref={host}
        className="absolute inset-x-0 top-0 h-12 overflow-hidden rounded-3xl text-foreground has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ring in-data-[glass=css]:bg-background/75 in-data-[glass=css]:ring-1 in-data-[glass=css]:ring-foreground/15 in-data-[glass=wait]:bg-background/75"
      >
        <div
          ref={row}
          className="flex h-12 items-center gap-2.5 pr-3.5 pl-4 transition-[padding] duration-[248ms] ease-[cubic-bezier(.2,.8,.2,1)] data-out:pr-(--out) data-out:duration-500 motion-reduce:transition-none [&>svg]:size-[18px] [&>svg]:shrink-0 [&>svg]:text-muted-foreground"
        >
          <Search aria-hidden="true" />
          {layer ? (
            <span className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full bg-foreground/10 pr-2.5 pl-2 text-[13px] leading-none font-medium whitespace-nowrap [&_svg]:size-3.5">
              {layer.icon}
              {layer.label}
            </span>
          ) : null}
          <input
            ref={input}
            type="text"
            value={query}
            placeholder={placeholder}
            aria-label={label}
            role="combobox"
            aria-expanded={open}
            aria-controls={`${id}-list`}
            aria-autocomplete="list"
            aria-activedescendant={open && rows.length ? `${id}-o${hi}` : undefined}
            autoComplete="off"
            enterKeyHint="search"
            onChange={(e) => {
              setQuery(e.target.value);
              setHi(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                if (!rows.length) return;
                e.preventDefault();
                setHi((hi + (e.key === "ArrowDown" ? 1 : -1) + rows.length) % rows.length);
              } else if (e.key === "Enter") {
                e.preventDefault();
                run(hi);
              } else if (e.key === "Escape") {
                e.preventDefault();
                if (query) setQuery("");
                else if (layer) pick(null);
              } else if (e.key === "Backspace" && !query && layer) pick(null);
            }}
            className="h-full min-w-0 flex-1 border-0 bg-transparent p-0 text-base font-medium text-inherit outline-none placeholder:text-muted-foreground"
          />
        </div>
        <div aria-hidden={!open} inert={!open}>
          <div ref={body}>
            <div className="mx-4 h-px bg-foreground/10" />
            {chips.length ? (
              <div className="flex gap-1.5 overflow-x-auto px-3 pt-2.5">
                {chips.map((chip) => (
                  <button
                    key={chip.value}
                    type="button"
                    data-glass-chip=""
                    onClick={() => pick(chip)}
                    className="inline-flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border-0 bg-foreground/10 pr-2.5 pl-2 text-[13px] leading-none font-medium whitespace-nowrap text-inherit outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&_svg]:size-3.5"
                  >
                    {chip.icon}
                    {chip.label}
                  </button>
                ))}
              </div>
            ) : null}
            <div
              role="listbox"
              id={`${id}-list`}
              aria-label={resultsLabel}
              hidden={!rows.length}
              className="flex flex-col p-1.5"
            >
              {rows.map((entry, index) => (
                <div
                  key={`${entry.layer.value}-${entry.label}`}
                  id={`${id}-o${index}`}
                  role="option"
                  aria-selected={index === hi}
                  onClick={() => run(index)}
                  className="flex min-h-11 cursor-pointer items-center gap-3 rounded-2xl px-2.5 py-1.5 aria-selected:bg-foreground/10"
                >
                  <span className="grid w-7 shrink-0 place-items-center [&_svg]:size-5">{entry.layer.icon}</span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="text-[15px] leading-5 font-medium">{entry.label}</span>
                    {entry.description ? (
                      <span className="text-xs leading-4 text-muted-foreground">{entry.description}</span>
                    ) : null}
                  </span>
                  {layer ? null : <span className="text-[13px] text-muted-foreground">{entry.layer.label}</span>}
                </div>
              ))}
            </div>
            {rows.length ? null : <p className="py-6 text-center text-sm text-muted-foreground">{emptyText}</p>}
          </div>
        </div>
      </div>
      <div ref={drops} className="absolute top-0 right-0 h-12 w-0">
        {layers.slice(0, 4).map((entry) => (
          <button
            key={entry.value}
            type="button"
            aria-label={entry.label}
            title={entry.label}
            aria-hidden="true"
            tabIndex={-1}
            onClick={() => pick(entry)}
            style={{ opacity: 0 }}
            className="absolute top-0 grid size-12 cursor-pointer place-items-center rounded-full border-0 bg-transparent p-0 text-foreground outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&_svg]:size-5"
          >
            {entry.icon}
          </button>
        ))}
      </div>
    </div>
  );
}

export { GlassSearch };
