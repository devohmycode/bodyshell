// The React side of the media clocks (lib/media-clock.ts): a component reads
// a clock's state, which renders it again on every change, or makes a clock
// for an <audio> or <video> element it holds.
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";

import { EMPTY_CLOCK_STATE, type ElementClock, type ElementClockOptions, elementClock } from "./media-clock.ts";
import type { MediaClock, MediaClockState } from "./media.ts";

/** The state of a clock, or of no media while there is no clock. */
export function useClockState(clock: MediaClock | null): MediaClockState {
  const subscribe = useCallback(
    (change: () => void) => (clock === null ? () => undefined : clock.subscribe(change)),
    [clock],
  );
  const snapshot = () => clock?.getState() ?? EMPTY_CLOCK_STATE;
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}

/**
 * A clock over the element given (from a callback ref kept in state), made
 * when the element appears and let go when it goes.
 */
export function useElementClock(
  element: HTMLMediaElement | null,
  options: ElementClockOptions = {},
): ElementClock | null {
  const fps = options.fps ?? null;
  const [clock, setClock] = useState<ElementClock | null>(null);
  useEffect(() => {
    if (element === null) return undefined;
    const made = elementClock(element, { fps });
    setClock(made);
    return () => {
      made.dispose();
      setClock(null);
    };
  }, [element, fps]);
  return clock;
}
