// Presets of a generation: camera moves, and styles that each carry a weight.
// The camera tiles play their move under the pointer and have an intensity;
// the style chips can be reordered by the keyboard or the pointer, or removed.
// The choices come from lib/generation.ts; what the model does not take is
// greyed.
import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { cn } from "cn";
import { GripVerticalIcon, PlusIcon, XIcon } from "lucide-react";
import { type KeyboardEvent, type PointerEvent, useEffect, useId, useLayoutEffect, useRef, useState } from "react";

import { Button } from "./button.tsx";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "./dropdown-menu.tsx";
import {
  addStyle,
  CAMERA_MOVES,
  type CameraChoice,
  type CameraMove,
  moveStyle,
  removeStyle,
  type StyleChoice,
  weighStyle,
} from "./lib/generation.ts";
import { Popover, PopoverContent, PopoverTrigger } from "./popover.tsx";
import { Slider } from "./slider.tsx";
import type { SortableLabels } from "./sortable-list.tsx";

export interface CameraPresetsLabels {
  /** Names the tiles. */
  readonly camera: string;
  readonly none: string;
  readonly moves: Readonly<Record<CameraMove, string>>;
  readonly intensity: string;
}

// How each move shows in its tile: the scene behind, and the subject in front.
type Frames = { readonly scene: Keyframe[]; readonly subject: Keyframe[] };
const STILL: Keyframe[] = [];
const FRAMES: Readonly<Record<CameraMove, Frames>> = {
  static: { scene: STILL, subject: STILL },
  pan: {
    scene: [{ transform: "translateX(14%)" }, { transform: "translateX(-14%)" }],
    subject: [{ transform: "translateX(40%)" }, { transform: "translateX(-40%)" }],
  },
  tracking: { scene: [{ transform: "translateX(16%)" }, { transform: "translateX(-16%)" }], subject: STILL },
  "dolly-in": {
    scene: [{ transform: "scale(1)" }, { transform: "scale(1.15)" }],
    subject: [{ transform: "scale(1)" }, { transform: "scale(1.6)" }],
  },
  "dolly-out": {
    scene: [{ transform: "scale(1.15)" }, { transform: "scale(1)" }],
    subject: [{ transform: "scale(1.6)" }, { transform: "scale(1)" }],
  },
  crane: {
    scene: [{ transform: "translateY(-12%)" }, { transform: "translateY(14%)" }],
    subject: [{ transform: "translateY(-20%)" }, { transform: "translateY(30%)" }],
  },
  orbit: {
    scene: [{ transform: "translateX(-18%)" }, { transform: "translateX(18%)" }],
    subject: [{ transform: "scaleX(1)" }, { transform: "scaleX(0.55)" }, { transform: "scaleX(1)" }],
  },
  pov: {
    scene: [
      { transform: "translate(0, 0)" },
      { transform: "translate(2%, 4%)" },
      { transform: "translate(-2%, 0)" },
      { transform: "translate(0, 4%)" },
    ],
    subject: [
      { transform: "translate(0, 0)" },
      { transform: "translate(4%, 6%)" },
      { transform: "translate(-4%, 0)" },
      { transform: "translate(0, 6%)" },
    ],
  },
};

/** A small scene that plays a camera move while the pointer or the focus is on its tile. */
function Shot({ move, playing }: { readonly move: CameraMove; readonly playing: boolean }) {
  const scene = useRef<HTMLSpanElement>(null);
  const subject = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const mode = document.documentElement.dataset["motion"];
    if (
      !playing ||
      mode === "reduced" ||
      mode === "off" ||
      (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches)
    )
      return;
    const timing: KeyframeAnimationOptions = {
      id: "ui-motion",
      duration: move === "pov" ? 1400 : 1800,
      iterations: Infinity,
      direction: "alternate",
      easing: "ease-in-out",
    };
    const running = [
      FRAMES[move].scene.length > 0 ? scene.current?.animate(FRAMES[move].scene, timing) : undefined,
      FRAMES[move].subject.length > 0 ? subject.current?.animate(FRAMES[move].subject, timing) : undefined,
    ];
    return () => running.forEach((animation) => animation?.cancel());
  }, [move, playing]);
  return (
    <span aria-hidden className="relative block aspect-video w-full overflow-hidden rounded-md bg-muted">
      <span ref={scene} className="absolute -inset-[20%] block">
        <span className="absolute inset-x-0 top-[58%] bottom-0 bg-muted-foreground/20" />
        <span className="absolute top-[28%] left-[62%] aspect-square w-[9%] rounded-full bg-warning/70" />
        <span className="absolute top-[48%] left-[18%] h-[12%] w-[10%] bg-muted-foreground/30" />
      </span>
      <span ref={subject} className="absolute top-[40%] left-[44%] block h-[34%] w-[12%] rounded-sm bg-primary" />
    </span>
  );
}

function CameraPresets({
  value,
  onValueChange,
  labels,
  disabled = false,
  className,
}: {
  readonly value: CameraChoice | null;
  readonly onValueChange: (value: CameraChoice | null) => void;
  readonly labels: CameraPresetsLabels;
  /** When the model takes no camera move: the tiles are greyed. */
  readonly disabled?: boolean;
  readonly className?: string;
}) {
  const [playing, setPlaying] = useState<CameraMove | null>(null);
  return (
    <div data-slot="camera-presets" className={cn("grid gap-2", disabled && "opacity-50", className)}>
      <RadioGroup
        aria-label={labels.camera}
        value={value?.move ?? "none"}
        disabled={disabled}
        onValueChange={(next) => {
          const move = CAMERA_MOVES.find((candidate) => candidate === next);
          onValueChange(move === undefined ? null : { move, intensity: value?.intensity ?? 0.5 });
        }}
        className="grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-2"
      >
        <Radio.Root
          value="none"
          className="grid place-items-center rounded-lg border p-1.5 text-xs text-muted-foreground outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 data-checked:border-primary data-checked:bg-primary/10 data-checked:text-foreground"
        >
          {labels.none}
        </Radio.Root>
        {CAMERA_MOVES.map((move) => (
          <Radio.Root
            key={move}
            value={move}
            onPointerEnter={() => setPlaying(move)}
            onPointerLeave={() => setPlaying((current) => (current === move ? null : current))}
            onFocus={() => setPlaying(move)}
            onBlur={() => setPlaying((current) => (current === move ? null : current))}
            className="grid gap-1 rounded-lg border p-1.5 text-left text-xs outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 data-checked:border-primary data-checked:bg-primary/10"
          >
            <Shot move={move} playing={playing === move} />
            {labels.moves[move]}
          </Radio.Root>
        ))}
      </RadioGroup>
      {value !== null && value.move !== "static" && (
        <div className="flex items-center gap-3 text-xs">
          <span className="text-muted-foreground">{labels.intensity}</span>
          <Slider
            label={labels.intensity}
            value={Math.round(value.intensity * 100)}
            onValueChange={(intensity) => onValueChange({ ...value, intensity: intensity / 100 })}
            min={0}
            max={100}
            step={5}
            disabled={disabled}
          />
          <span className="w-10 tabular-nums">{Math.round(value.intensity * 100)} %</span>
        </div>
      )}
    </div>
  );
}

/** A style the app offers. */
export interface StyleOption {
  readonly id: string;
  readonly label: string;
}

export interface StylePresetsLabels {
  /** Names the chips. */
  readonly styles: string;
  readonly add: string;
  readonly empty: string;
  /** Names the weight of a style. */
  readonly weight: (style: string) => string;
  readonly remove: (style: string) => string;
}

function StylePresets({
  options,
  value,
  onValueChange,
  labels,
  sortLabels,
  disabled = false,
  className,
}: {
  readonly options: ReadonlyArray<StyleOption>;
  readonly value: ReadonlyArray<StyleChoice>;
  readonly onValueChange: (value: ReadonlyArray<StyleChoice>) => void;
  readonly labels: StylePresetsLabels;
  /** What the handles say as a style moves: the texts of the sortable lists. */
  readonly sortLabels: SortableLabels;
  /** When the model takes no style: the chips are greyed. */
  readonly disabled?: boolean;
  readonly className?: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const instructions = useId();
  const [lifted, setLifted] = useState<{
    readonly id: string;
    readonly origin: ReadonlyArray<StyleChoice>;
    readonly pointer: boolean;
  } | null>(null);
  const [message, setMessage] = useState("");
  const nameOf = (id: string) => options.find((option) => option.id === id)?.label ?? id;
  const placeOf = (list: ReadonlyArray<StyleChoice>, id: string) => list.findIndex((style) => style.id === id) + 1;
  const free = options.filter((option) => !value.some((style) => style.id === option.id));

  // A chip that moves in the page loses the focus: its handle takes it back.
  const held = lifted?.id ?? null;
  useLayoutEffect(() => {
    if (held !== null) root.current?.querySelector<HTMLElement>(`[data-style-handle="${CSS.escape(held)}"]`)?.focus();
  }, [value, held]);

  const go = (id: string, index: number, aloud: boolean) => {
    const next = moveStyle(value, id, index);
    if (next === value) return;
    onValueChange(next);
    if (aloud) setMessage(sortLabels.moved(nameOf(id), placeOf(next, id), next.length));
  };
  const drop = (id: string) => {
    setLifted(null);
    setMessage(sortLabels.dropped(nameOf(id), placeOf(value, id), value.length));
  };

  const onKeyDown = (event: KeyboardEvent, id: string) => {
    const index = placeOf(value, id) - 1;
    if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      if (lifted === null) {
        setLifted({ id, origin: value, pointer: false });
        setMessage(sortLabels.lifted(nameOf(id), index + 1, value.length));
      } else drop(id);
    } else if (lifted?.id === id && event.key === "Escape") {
      event.preventDefault();
      onValueChange(lifted.origin);
      setLifted(null);
      setMessage(sortLabels.canceled(nameOf(id)));
    } else if (lifted?.id === id) {
      const to =
        event.key === "ArrowLeft" || event.key === "ArrowUp"
          ? index - 1
          : event.key === "ArrowRight" || event.key === "ArrowDown"
            ? index + 1
            : event.key === "Home"
              ? 0
              : event.key === "End"
                ? value.length - 1
                : null;
      if (to === null) return;
      event.preventDefault();
      go(id, to, true);
    }
  };

  // A chip that moves in the page loses the focus for a moment: it is dropped only if the focus does
  // not come back to its handle.
  const current = useRef(lifted);
  current.current = lifted;
  const onBlur = (id: string) => {
    setTimeout(() => {
      const back =
        document.activeElement instanceof HTMLElement && document.activeElement.dataset["styleHandle"] === id;
      const held = current.current;
      if (!back && held?.id === id && !held.pointer) drop(id);
    }, 0);
  };

  // The pointer takes the place of the chip whose middle it has passed.
  const onPointerDown = (event: PointerEvent<HTMLElement>, id: string) => {
    if (event.button !== 0 || disabled) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setLifted({ id, origin: value, pointer: true });
    setMessage(sortLabels.lifted(nameOf(id), placeOf(value, id), value.length));
  };
  const onPointerMove = (event: PointerEvent<HTMLElement>, id: string) => {
    if (lifted?.id !== id || !lifted.pointer) return;
    const chips = [...(root.current?.querySelectorAll<HTMLElement>("[data-style-chip]") ?? [])];
    const index = chips.filter((chip) => {
      const box = chip.getBoundingClientRect();
      return (
        chip.dataset["styleChip"] !== id &&
        box.top <= event.clientY &&
        (box.left + box.width / 2 < event.clientX || box.bottom < event.clientY)
      );
    }).length;
    go(id, index, false);
  };

  return (
    <div ref={root} data-slot="style-presets" className={cn("grid gap-2", disabled && "opacity-50", className)}>
      <ul aria-label={labels.styles} className="flex flex-wrap items-center gap-1.5">
        {value.length === 0 && <li className="text-xs text-muted-foreground">{labels.empty}</li>}
        {value.map((style) => {
          const name = nameOf(style.id);
          return (
            <li
              key={style.id}
              data-style-chip={style.id}
              className={cn(
                "inline-flex h-7 items-center gap-0.5 rounded-full border bg-background pr-0.5 text-[0.8rem]",
                lifted?.id === style.id && "border-primary shadow-md ring-2 ring-primary/30",
              )}
            >
              <button
                type="button"
                data-style-handle={style.id}
                disabled={disabled}
                aria-label={sortLabels.handle(name)}
                aria-describedby={instructions}
                aria-pressed={lifted?.id === style.id}
                onKeyDown={(event) => onKeyDown(event, style.id)}
                onPointerDown={(event) => onPointerDown(event, style.id)}
                onPointerMove={(event) => onPointerMove(event, style.id)}
                onPointerUp={() => lifted?.pointer === true && drop(style.id)}
                onBlur={() => onBlur(style.id)}
                className="grid h-full cursor-grab touch-none place-items-center rounded-l-full pl-1.5 text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <GripVerticalIcon aria-hidden className="size-3.5" />
              </button>
              <Popover>
                <PopoverTrigger
                  disabled={disabled}
                  aria-label={`${labels.weight(name)}: ${Math.round(style.weight * 100)} %`}
                  className="inline-flex h-6 items-center gap-1.5 rounded-full px-1.5 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 data-popup-open:bg-muted"
                >
                  {name}
                  <span className="text-xs text-muted-foreground tabular-nums">{Math.round(style.weight * 100)} %</span>
                </PopoverTrigger>
                <PopoverContent align="start" className="w-60">
                  <p className="text-xs font-medium text-muted-foreground">{labels.weight(name)}</p>
                  <Slider
                    label={labels.weight(name)}
                    value={Math.round(style.weight * 100)}
                    onValueChange={(weight) => onValueChange(weighStyle(value, style.id, weight / 100))}
                    min={0}
                    max={100}
                    step={5}
                    className="w-full"
                  />
                </PopoverContent>
              </Popover>
              <Button
                variant="ghost"
                size="icon-xs"
                disabled={disabled}
                aria-label={labels.remove(name)}
                onClick={() => onValueChange(removeStyle(value, style.id))}
                className="rounded-full"
              >
                <XIcon />
              </Button>
            </li>
          );
        })}
        {free.length > 0 && (
          <li>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={<Button variant="outline" size="xs" className="rounded-full" />}
                disabled={disabled}
              >
                <PlusIcon data-icon="inline-start" />
                {labels.add}
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                {free.map((option) => (
                  <DropdownMenuItem key={option.id} onClick={() => onValueChange(addStyle(value, option.id))}>
                    {option.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </li>
        )}
      </ul>
      <p id={instructions} className="sr-only">
        {sortLabels.instructions}
      </p>
      <div aria-live="assertive" className="sr-only">
        {message}
      </div>
    </div>
  );
}

export { CameraPresets, StylePresets };
