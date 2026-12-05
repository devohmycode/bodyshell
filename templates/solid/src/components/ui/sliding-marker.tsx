// A marker under the chosen option of a row of tabs or of a switch, an
// underline or a fill behind the label, which slides to the new option when
// the choice changes. It is drawn over the old box, then moves by
// `transform`. It is decoration: the options say which is chosen
// (`aria-selected`, `aria-checked`). Its parent, which holds the options,
// must be positioned, and an option that should stand over a fill too.
import { cn } from "cn";
import { createEffect, onCleanup, onMount } from "solid-js";

import {
  type Box,
  fromTransform,
  type MarkerKind,
  markerBox,
  restTransform,
  sameBox,
} from "./lib/marker.ts";

function SlidingMarker(props: {
  /** The chosen option's key: the marker moves when it changes. */
  readonly chosen: string;
  /** Finds the chosen option in its parent. */
  readonly selector?: string;
  readonly kind?: MarkerKind;
  readonly class?: string;
}) {
  let marker: HTMLSpanElement | undefined;
  let last: Box | null = null;
  let shown: string | null = null;
  const kind = () => props.kind ?? "underline";

  const place = (slide: boolean) => {
    const element = marker;
    const holder = element?.parentElement;
    if (element === undefined || holder === null || holder === undefined) return;
    const option = holder.querySelector<HTMLElement>(props.selector ?? "[aria-selected='true']");
    if (option === null) {
      element.style.opacity = "0";
      last = null;
      return;
    }
    const box = markerBox(
      {
        x: option.offsetLeft,
        y: option.offsetTop,
        width: option.offsetWidth,
        height: option.offsetHeight,
      },
      kind(),
    );
    const before = last;
    last = box;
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
  createEffect(() => {
    const chosen = props.chosen;
    kind();
    place(shown !== null && shown !== chosen);
    shown = chosen;
  });

  // A width that changes (a font, a label shown) moves it without sliding.
  onMount(() => {
    const holder = marker?.parentElement;
    if (holder === null || holder === undefined || typeof ResizeObserver === "undefined") return;
    const resized = new ResizeObserver(() => place(false));
    resized.observe(holder);
    onCleanup(() => resized.disconnect());
  });

  return (
    <span
      ref={marker}
      aria-hidden="true"
      class={cn(
        "pointer-events-none absolute top-0 left-0 origin-top-left opacity-0 transition-transform duration-200 ease-out",
        kind() === "underline" ? "bg-primary" : "rounded-md bg-accent",
        props.class,
      )}
    />
  );
}

export { SlidingMarker };
