// A label that changes as the liquid-glass kit's GlassSwap does: text comes in letter by letter, an icon
// rises in as one piece. Each letter comes out of a blur and the dark, an icon out of a soft blur. Nothing
// plays for what is there from the start; under reduced motion the new label fades in.
//
// Text through `text` (`<app-glass-swap [text]="label" />`); anything else as content, with a `swapKey`
// that tells one label from the next (`<app-glass-swap [swapKey]="icon">…</app-glass-swap>`).
import {
  afterRenderEffect,
  booleanAttribute,
  Component,
  computed,
  ElementRef,
  inject,
  input,
} from "@angular/core";
import { cn } from "cn";

import { injectGlassConfig } from "./glass-stage";
import { enterLabel, type SwapTempo } from "./lib/glass/motion";

@Component({
  selector: "app-glass-swap",
  host: {
    "data-slot": "glass-swap",
    "[class]": "classes()",
  },
  template: `
    @if (letters(); as list) {
      <span aria-hidden="true">
        @for (letter of list; track $index) {
          <span data-glass-letter="" class="inline-block whitespace-pre">{{ letter }}</span>
        }
      </span>
      <span class="sr-only">{{ text() }}</span>
    } @else if (text() !== undefined) {
      {{ text() }}
    } @else {
      <ng-content />
    }
  `,
})
class GlassSwap {
  /** The label as text: it comes in letter by letter. Leave it out to put anything else in the content. */
  readonly text = input<string>();
  /** What tells one label from the next when it is not text (an icon's name). */
  readonly swapKey = input<string>();
  /** The tempo of the change: the GlassConfig's around, else default; quick plays it in 250 ms. */
  readonly tempo = input<SwapTempo>();
  /** Text rises in as one piece too, as an icon does. */
  readonly whole = input(false, { transform: booleanAttribute });
  readonly userClass = input("", { alias: "class" });

  private readonly config = injectGlassConfig();
  private readonly key = computed(() => this.swapKey() ?? this.text() ?? "");
  private readonly pace = computed<SwapTempo>(() => this.tempo() ?? this.config?.tempo() ?? "default");
  protected readonly letters = computed(() => {
    const text = this.text();
    return this.whole() || text === undefined ? null : Array.from(text);
  });
  protected readonly classes = computed(() => cn("inline-flex items-center", this.userClass()));

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    let shown: string | null = null;
    // Once the new label is on the page, before it is painted, it plays its entrance.
    afterRenderEffect(() => {
      const key = this.key();
      const pace = this.pace();
      const before = shown;
      shown = key;
      if (before !== null && before !== key) enterLabel(element, pace);
    });
  }
}

export { GlassSwap };
