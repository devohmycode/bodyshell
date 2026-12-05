// A marker under the chosen option of a row of tabs or of a switch, an
// underline or a fill behind the label, which slides to the new option when
// the choice changes. It is drawn over the old box, then moves by
// `transform`. It is decoration: the options say which is chosen (`aria-selected`,
// `aria-current`). Its parent, which holds the options, must be positioned,
// and an option that should stand over a fill too. Rewritten for Decurion
// after the ModeSwitch of the user's Magic Patterns project, in CSS.
import { cn } from "cn";
import { useLayoutEffect, useRef } from "react";

import {
  type Box,
  fromTransform,
  type MarkerKind,
  markerBox,
  restTransform,
  sameBox,
} from "./lib/marker.ts";

function SlidingMarker({
  chosen,
  selector = "[aria-selected='true']",
  kind = "underline",
  className,
}: {
  /** The chosen option's key: the marker moves when it changes. */
  readonly chosen: string;
  /** Finds the chosen option in its parent. */
  readonly selector?: string;
  readonly kind?: MarkerKind;
  readonly className?: string;
}) {
  const marker = useRef<HTMLSpanElement>(null);
  const last = useRef<Box | null>(null);
  const shown = useRef<string | null>(null);

  useLayoutEffect(() => {
    // Its parent holds the options: read here, since a parent's ref is not
    // set yet when its child's first effect runs.
    const element = marker.current;
    const holder = element?.parentElement;
    if (element === null || holder === null || holder === undefined) return;
    const place = (slide: boolean) => {
      const option = holder.querySelector<HTMLElement>(selector);
      if (option === null) {
        element.style.opacity = "0";
        last.current = null;
        return;
      }
      const box = markerBox(
        {
          x: option.offsetLeft,
          y: option.offsetTop,
          width: option.offsetWidth,
          height: option.offsetHeight,
        },
        kind,
      );
      const before = last.current;
      last.current = box;
      if (before !== null && sameBox(before, box)) return;
      element.style.width = `${box.width}px`;
      element.style.height = `${box.height}px`;
      element.style.opacity = "1";
      if (slide && before !== null) {
        element.style.transition = "none";
        element.style.transform = fromTransform(before, box);
        // Read once, so that the start is drawn before the slide.
        element.getBoundingClientRect();
        element.style.transition = "";
      }
      element.style.transform = restTransform(box);
    };
    // It slides when the choice changed, and goes there at once otherwise.
    place(shown.current !== null && shown.current !== chosen);
    shown.current = chosen;
    if (typeof ResizeObserver === "undefined") return;
    // A width that changes (a font, a label shown) moves it without sliding.
    const resized = new ResizeObserver(() => {
      place(false);
    });
    resized.observe(holder);
    const option = holder.querySelector(selector);
    if (option !== null) resized.observe(option);
    return () => {
      resized.disconnect();
    };
  }, [chosen, selector, kind]);

  return (
    <span
      ref={marker}
      aria-hidden
      className={cn(
        "pointer-events-none absolute top-0 left-0 origin-top-left opacity-0 transition-transform duration-200 ease-out",
        kind === "underline" ? "bg-primary" : "rounded-md bg-accent",
        className,
      )}
    />
  );
}

export { SlidingMarker };
