// A colour chosen from a swatch button that opens a card: an area for
// saturation and brightness, sliders for the hue and (with `alpha`) the
// opacity, a field for hex or `rgb()`, and named presets. The area and the
// sliders follow the pointer, dragged past the card's edge too, or the keys;
// the presets are a radio group. The value is a lowercase hex string. The
// pure part is `lib/color.ts`. Rewritten for Decurion after affectUI's Color
// Picker.
import { cn } from "cn";
import { type KeyboardEvent, type PointerEvent, type ReactNode, useRef, useState } from "react";

import {
  type Hsva,
  hsvOf,
  hsvToHex,
  type HueName,
  hueName,
  moveArea,
  moveSlider,
  readColor,
  rgbToHsv,
} from "./lib/color.ts";
import { Popover, PopoverContent, PopoverTrigger } from "./popover.tsx";

/** What the picker says, in the reader's language. */
export interface ColorPickerLabels {
  /** The name of each family of hues, said after a hue's degrees. */
  readonly hues: Readonly<Record<HueName, string>>;
  readonly area: string;
  /** The area's value, said as it moves. */
  readonly areaValue: (saturation: number, brightness: number) => string;
  readonly hue: string;
  readonly opacity: string;
  readonly field: string;
  readonly presets: string;
}

/** A preset: its colour, and the name a screen reader says. */
export interface ColorPreset {
  readonly value: string;
  readonly label: string;
}

/** Where a pointer is in a box, from 0 to 1 across and down, held to the box. */
const placeIn = (event: PointerEvent<HTMLElement>, box: HTMLElement) => {
  const rect = box.getBoundingClientRect();
  return {
    x: Math.min(1, Math.max(0, (event.clientX - rect.left) / Math.max(1, rect.width))),
    y: Math.min(1, Math.max(0, (event.clientY - rect.top) / Math.max(1, rect.height))),
  };
};

/** Follows a pointer from its press until it is let go, wherever it goes. */
function usePointerDrag(onMove: (event: PointerEvent<HTMLDivElement>) => void) {
  return {
    onPointerDown: (event: PointerEvent<HTMLDivElement>) => {
      if (event.button !== 0) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      event.currentTarget.focus({ preventScroll: true });
      onMove(event);
    },
    onPointerMove: (event: PointerEvent<HTMLDivElement>) => {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) onMove(event);
    },
  };
}

const THUMB =
  "pointer-events-none absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgb(0_0_0/0.4)] pointer-coarse:size-5";

/** A horizontal slider of the card: the hue or the opacity. */
function Strip({
  label,
  value,
  max,
  text,
  background,
  onChange,
}: {
  readonly label: string;
  readonly value: number;
  readonly max: number;
  readonly text: string;
  readonly background: string;
  readonly onChange: (value: number) => void;
}) {
  const drag = usePointerDrag((event) =>
    onChange(Math.round(placeIn(event, event.currentTarget).x * max)),
  );
  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-orientation="horizontal"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.round(value)}
      aria-valuetext={text}
      {...drag}
      onKeyDown={(event) => {
        const next = moveSlider(Math.round(value), event.key, event.shiftKey, 0, max);
        if (next === undefined) return;
        event.preventDefault();
        onChange(next);
      }}
      className="relative h-3 cursor-pointer touch-none rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring/50 pointer-coarse:h-5"
      style={{ background }}
    >
      <span className={THUMB} style={{ left: `${(value / max) * 100}%`, top: "50%" }} />
    </div>
  );
}

/** The card's content: the area, the sliders, the field and the presets. */
function ColorCard({
  color,
  alpha,
  presets,
  value,
  areaRef,
  onChange,
  labels,
}: {
  readonly labels: ColorPickerLabels;
  readonly color: Hsva;
  readonly alpha: boolean;
  readonly presets: ReadonlyArray<ColorPreset>;
  readonly value: string;
  readonly areaRef: React.RefObject<HTMLDivElement | null>;
  readonly onChange: (color: Hsva) => void;
}) {
  const hues = labels.hues;
  const [typed, setTyped] = useState<string>();
  const [invalid, setInvalid] = useState(false);
  const presetRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const drag = usePointerDrag((event) => {
    const { x, y } = placeIn(event, event.currentTarget);
    onChange({ ...color, s: x, v: 1 - y });
  });
  const saturation = Math.round(color.s * 100);
  const brightness = Math.round(color.v * 100);
  const hue = Math.round(color.h);
  const hueText = `${hue}°, ${hues[hueName(hue)]}`;
  const opacity = Math.round(color.a * 100);
  const take = (text: string, onEnter: boolean) => {
    const read = readColor(text);
    // Six or eight digits and rgb() go as they are typed; a short hex waits for Enter.
    const whole =
      /^#?(?:[0-9a-f]{6}|[0-9a-f]{8})$/i.test(text.trim()) || /^rgba?\(/i.test(text.trim());
    if (read !== undefined && (onEnter || whole)) {
      setInvalid(false);
      onChange(rgbToHsv(read, alpha ? read.a : 1, color.h));
      if (onEnter) setTyped(undefined);
    } else if (onEnter) setInvalid(true);
  };
  const chosen = presets.findIndex((preset) => preset.value.toLowerCase() === value);
  return (
    <>
      <div
        ref={areaRef}
        role="slider"
        tabIndex={0}
        aria-label={labels.area}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={saturation}
        aria-valuetext={labels.areaValue(saturation, brightness)}
        {...drag}
        onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
          const next = moveArea(color, event.key, event.shiftKey);
          if (next === undefined) return;
          event.preventDefault();
          onChange(next);
        }}
        className="relative h-36 cursor-crosshair touch-none rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring/50 pointer-coarse:h-44"
        style={{
          background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent), hsl(${color.h} 100% 50%)`,
        }}
      >
        <span
          className={THUMB}
          style={{
            left: `${color.s * 100}%`,
            top: `${(1 - color.v) * 100}%`,
            background: hsvToHex({ ...color, a: 1 }, false),
          }}
        />
      </div>
      <Strip
        label={labels.hue}
        value={color.h}
        max={360}
        text={hueText}
        background="linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)"
        onChange={(h) => onChange({ ...color, h })}
      />
      {alpha ? (
        <Strip
          label={labels.opacity}
          value={opacity}
          max={100}
          text={`${opacity}%`}
          background={`linear-gradient(to right, transparent, ${hsvToHex({ ...color, a: 1 }, false)}), repeating-conic-gradient(#ccc 0 25%, #fff 0 50%) 0 0 / 8px 8px`}
          onChange={(a) => onChange({ ...color, a: a / 100 })}
        />
      ) : null}
      <input
        aria-label={labels.field}
        aria-invalid={invalid ? true : undefined}
        spellCheck={false}
        autoComplete="off"
        value={typed ?? value}
        onChange={(event) => {
          setTyped(event.target.value);
          setInvalid(false);
          take(event.target.value, false);
        }}
        onKeyDown={(event) => {
          if (event.key !== "Enter") return;
          event.preventDefault();
          take(event.currentTarget.value, true);
        }}
        onBlur={() => {
          setTyped(undefined);
          setInvalid(false);
        }}
        className={cn(
          "h-8 rounded-md border bg-background px-2 font-mono text-xs outline-none focus:border-foreground/40 pointer-coarse:text-base",
          invalid && "border-destructive",
        )}
      />
      {presets.length === 0 ? null : (
        <div role="radiogroup" aria-label={labels.presets} className="flex flex-wrap gap-1.5">
          {presets.map((preset, index) => {
            const checked = index === chosen;
            const focusable = chosen === -1 ? index === 0 : checked;
            return (
              <button
                key={preset.value}
                ref={(element) => {
                  presetRefs.current[index] = element;
                }}
                type="button"
                role="radio"
                aria-checked={checked}
                aria-label={preset.label}
                title={preset.label}
                tabIndex={focusable ? 0 : -1}
                onClick={() => {
                  const read = readColor(preset.value);
                  if (read !== undefined) onChange(rgbToHsv(read, alpha ? read.a : 1, color.h));
                }}
                onKeyDown={(event) => {
                  const step =
                    event.key === "ArrowRight" || event.key === "ArrowDown"
                      ? 1
                      : event.key === "ArrowLeft" || event.key === "ArrowUp"
                        ? -1
                        : 0;
                  if (step === 0) return;
                  event.preventDefault();
                  const next = (index + step + presets.length) % presets.length;
                  presetRefs.current[next]?.focus();
                  presetRefs.current[next]?.click();
                }}
                className={cn(
                  "size-6 rounded-md ring-1 ring-foreground/15 outline-none focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:size-8",
                  checked && "ring-2 ring-foreground",
                )}
                style={{ background: preset.value }}
              />
            );
          })}
        </div>
      )}
    </>
  );
}

const NO_PRESETS: ReadonlyArray<ColorPreset> = [];

function ColorPicker({
  value,
  onValueChange,
  alpha = false,
  presets = NO_PRESETS,
  label,
  showValue = true,
  align = "start",
  side = "bottom",
  disabled = false,
  className,
  children,
  labels,
}: {
  readonly labels: ColorPickerLabels;
  /** Lowercase hex; `#rgb` and `rgb()` are read too. */
  readonly value: string;
  /** Every change, while dragging too. */
  readonly onValueChange: (value: string) => void;
  /** The opacity slider; without it, a value's opacity is dropped. */
  readonly alpha?: boolean;
  readonly presets?: ReadonlyArray<ColorPreset>;
  /** What the colour is for: names the button ("Accent: #0190fe") and the card. */
  readonly label: string;
  /** The hex beside the swatch; off, a square swatch button. */
  readonly showValue?: boolean;
  readonly align?: "start" | "center" | "end";
  readonly side?: "top" | "bottom";
  readonly disabled?: boolean;
  readonly className?: string;
  /** Text after the swatch in place of the hex. */
  readonly children?: ReactNode;
}) {
  const hex = hsvToHex(hsvOf(value), alpha);
  // The colour as the card holds it: its hue survives a grey, which hex forgets.
  const [held, setHeld] = useState<{ readonly hex: string; readonly color: Hsva }>(() => ({
    hex,
    color: hsvOf(value),
  }));
  const color = held.hex === hex ? held.color : hsvOf(value, held.color.h);
  const areaRef = useRef<HTMLDivElement>(null);
  const change = (next: Hsva) => {
    const nextHex = hsvToHex(next, alpha);
    setHeld({ hex: nextHex, color: next });
    if (nextHex !== hex) onValueChange(nextHex);
  };
  return (
    <Popover>
      <PopoverTrigger
        disabled={disabled}
        aria-label={`${label}: ${hex.toUpperCase()}`}
        className={cn(
          "inline-flex h-8 items-center gap-2 rounded-md border bg-background px-1.5 text-xs outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50 disabled:opacity-50 pointer-coarse:h-10",
          !showValue && children === undefined && "w-8 justify-center px-0 pointer-coarse:w-10",
          className,
        )}
      >
        <span
          aria-hidden
          className="size-5 shrink-0 rounded-sm ring-1 ring-foreground/15"
          style={{
            background: `linear-gradient(${hex}, ${hex}), repeating-conic-gradient(#ccc 0 25%, #fff 0 50%) 0 0 / 6px 6px`,
          }}
        />
        {children ?? (showValue ? <span className="font-mono tabular-nums">{hex}</span> : null)}
      </PopoverTrigger>
      <PopoverContent
        align={align}
        side={side}
        initialFocus={areaRef}
        aria-label={label}
        className="w-66 max-w-[calc(100vw-1rem)]"
      >
        <ColorCard
          color={color}
          alpha={alpha}
          presets={presets}
          value={hex}
          areaRef={areaRef}
          onChange={change}
          labels={labels}
        />
      </PopoverContent>
    </Popover>
  );
}

export { ColorPicker };
