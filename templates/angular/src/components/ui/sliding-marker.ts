// A marker under the chosen option of a row of tabs or of a switch, an
// underline or a fill behind the label, which slides to the new option when
// the choice changes. It is drawn over the old box, then moves by
// `transform`. It is decoration: the options say which is chosen
// (`aria-selected`, `aria-checked`). Its parent, which holds the options,
// must be positioned, and an option that should stand over a fill too.
import {
  afterNextRender,
  afterRenderEffect,
  computed,
  DestroyRef,
  Directive,
  ElementRef,
  inject,
  input,
  untracked,
} from "@angular/core";
import { cn } from "cn";

import {
  type Box,
  fromTransform,
  type MarkerKind,
  markerBox,
  restTransform,
  sameBox,
} from "./lib/marker";

/** On an empty `<span>` beside the options: `<span appSlidingMarker [chosen]="view()">`. */
@Directive({
  selector: "[appSlidingMarker]",
  host: {
    "aria-hidden": "true",
    "[class]": "classes()",
  },
})
class SlidingMarker {
  /** The chosen option's key: the marker moves when it changes. */
  readonly chosen = input.required<string>();
  /** Finds the chosen option in its parent. */
  readonly selector = input("[aria-selected='true']");
  readonly kind = input<MarkerKind>("underline");
  readonly userClass = input("", { alias: "class" });

  private readonly marker = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private last: Box | null = null;
  private shown: string | null = null;

  protected readonly classes = computed(() =>
    cn(
      "pointer-events-none absolute top-0 left-0 origin-top-left opacity-0 transition-transform duration-200 ease-out",
      this.kind() === "underline" ? "bg-primary" : "rounded-md bg-accent",
      this.userClass(),
    ),
  );

  constructor() {
    // Once the page is drawn: it slides when the choice changed, and goes there at once otherwise.
    afterRenderEffect(() => {
      const chosen = this.chosen();
      this.kind();
      this.selector();
      untracked(() => this.place(this.shown !== null && this.shown !== chosen));
      this.shown = chosen;
    });
    // A width that changes (a font, a label shown) moves it without sliding.
    const destroyed = inject(DestroyRef);
    afterNextRender(() => {
      const holder = this.marker.parentElement;
      if (holder === null || typeof ResizeObserver === "undefined") return;
      const resized = new ResizeObserver(() => this.place(false));
      resized.observe(holder);
      destroyed.onDestroy(() => resized.disconnect());
    });
  }

  private place(slide: boolean): void {
    const element = this.marker;
    const holder = element.parentElement;
    if (holder === null) return;
    const option = holder.querySelector<HTMLElement>(this.selector());
    if (option === null) {
      element.style.opacity = "0";
      this.last = null;
      return;
    }
    const box = markerBox(
      {
        x: option.offsetLeft,
        y: option.offsetTop,
        width: option.offsetWidth,
        height: option.offsetHeight,
      },
      this.kind(),
    );
    const before = this.last;
    this.last = box;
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
  }
}

export { SlidingMarker };
