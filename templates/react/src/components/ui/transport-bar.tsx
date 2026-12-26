// The bar that drives a player, video or sound. It plays and pauses, steps
// back and forward (a frame, or a tenth of a second), shows the position as a
// timecode to edit beside the length, and sets the speed and an A-B loop.
// Time controls stay disabled while the length is unknown. It drives any
// media clock (lib/media.ts), such as `useElementClock` gives for an element.
import { cn } from "cn";
import { ChevronDownIcon, PauseIcon, PlayIcon, RepeatIcon, StepBackIcon, StepForwardIcon, XIcon } from "lucide-react";
import { useState } from "react";

import { Button } from "./button.tsx";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "./dropdown-menu.tsx";
import { formatTimecode, type MediaClock, parseTimecode, PLAYBACK_RATES, stepTime } from "./lib/media.ts";
import { useClockState } from "./lib/use-media-clock.ts";

export interface TransportBarLabels {
  readonly play: string;
  readonly pause: string;
  readonly stepBack: string;
  readonly stepForward: string;
  /** Names the timecode field. */
  readonly position: string;
  /** Names the speed menu. */
  readonly rate: string;
  readonly rateValue: (rate: number) => string;
  readonly loopStart: string;
  readonly loopEnd: string;
  readonly clearLoop: string;
  /** Says the loop set, from its start to its end, as timecodes. */
  readonly loop: (start: string, end: string) => string;
}

function TransportBar({
  clock,
  labels,
  className,
}: {
  /** The clock of the player; null while there is none, when the bar is disabled. */
  readonly clock: MediaClock | null;
  readonly labels: TransportBarLabels;
  readonly className?: string;
}) {
  const state = useClockState(clock);
  const [typed, setTyped] = useState<string>();
  const [invalid, setInvalid] = useState(false);
  const known = clock !== null && state.durationMs !== null;
  const time = (ms: number) => formatTimecode(ms, state.fps);

  /** Moves to the timecode typed, or marks it wrong. */
  const take = (text: string) => {
    const ms = parseTimecode(text, state.fps);
    if (ms === null) {
      setInvalid(true);
      return;
    }
    clock?.seek(ms);
    setTyped(undefined);
    setInvalid(false);
  };

  return (
    <div data-slot="transport-bar" className={cn("flex flex-wrap items-center gap-1.5", className)}>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={labels.stepBack}
        disabled={!known}
        onClick={() => clock?.seek(stepTime(state.timeMs, state.fps, -1))}
      >
        <StepBackIcon />
      </Button>
      <Button
        size="icon"
        aria-label={state.playing ? labels.pause : labels.play}
        disabled={clock === null || state.status !== "ready"}
        onClick={() => {
          if (state.playing) clock?.pause();
          else void clock?.play().catch(() => undefined);
        }}
      >
        {state.playing ? <PauseIcon /> : <PlayIcon />}
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={labels.stepForward}
        disabled={!known}
        onClick={() => clock?.seek(stepTime(state.timeMs, state.fps, 1))}
      >
        <StepForwardIcon />
      </Button>
      <span className="flex items-center gap-1.5 text-xs">
        <input
          aria-label={labels.position}
          aria-invalid={invalid ? true : undefined}
          disabled={!known}
          spellCheck={false}
          autoComplete="off"
          value={typed ?? time(state.timeMs)}
          onFocus={() => setTyped(time(state.timeMs))}
          onChange={(event) => {
            setTyped(event.target.value);
            setInvalid(false);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              take(event.currentTarget.value);
            } else if (event.key === "Escape") {
              setTyped(undefined);
              setInvalid(false);
            }
          }}
          onBlur={() => {
            setTyped(undefined);
            setInvalid(false);
          }}
          className="h-7 w-[calc(12ch+1.25rem)] rounded-md border border-input bg-transparent px-1.5 text-center font-mono text-xs tabular-nums outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50 aria-invalid:border-destructive dark:bg-foreground/4"
        />
        <span className="font-mono text-muted-foreground tabular-nums">
          / {state.durationMs === null ? "--:--:--" : time(state.durationMs)}
        </span>
      </span>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant="ghost" size="sm" />}
          aria-label={labels.rate}
          disabled={clock === null}
        >
          <span className="tabular-nums">{labels.rateValue(state.rate)}</span>
          <ChevronDownIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuRadioGroup value={state.rate} onValueChange={(rate) => clock?.setRate(Number(rate))}>
            {PLAYBACK_RATES.map((rate) => (
              <DropdownMenuRadioItem key={rate} value={rate} closeOnClick>
                {labels.rateValue(rate)}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <span className="flex items-center gap-0.5">
        <Button
          variant="ghost"
          size="sm"
          aria-label={labels.loopStart}
          disabled={!known}
          onClick={() =>
            clock?.setLoop({ startMs: state.timeMs, endMs: state.loop?.endMs ?? state.durationMs ?? state.timeMs })
          }
        >
          A
        </Button>
        <Button
          variant="ghost"
          size="sm"
          aria-label={labels.loopEnd}
          disabled={!known}
          onClick={() => clock?.setLoop({ startMs: state.loop?.startMs ?? 0, endMs: state.timeMs })}
        >
          B
        </Button>
        {state.loop === null ? null : (
          <>
            <span className="flex items-center gap-1 px-1 font-mono text-xs text-muted-foreground tabular-nums">
              <RepeatIcon aria-hidden className="size-3.5" />
              <span className="sr-only">{labels.loop(time(state.loop.startMs), time(state.loop.endMs))}</span>
              <span aria-hidden>
                {time(state.loop.startMs)} – {time(state.loop.endMs)}
              </span>
            </span>
            <Button variant="ghost" size="icon-xs" aria-label={labels.clearLoop} onClick={() => clock?.setLoop(null)}>
              <XIcon />
            </Button>
          </>
        )}
      </span>
    </div>
  );
}

export { TransportBar };
