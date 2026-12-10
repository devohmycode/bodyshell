// A popover of liquid glass on a GlassStage: its button lets go of its label and its glass grows up into the
// popover, then folds back. A button marked `data-glass-close` inside it closes it (its own click does the
// rest); so do Escape, Tab out of it and a press outside. Values from the liquid-glass kit (glass-popup.tsx,
// its MORPH).
//
// `<app-glass-popover [title]="…">`: what the button shows as content marked `trigger` (an icon, and a
// GlassSwap that comes back letter by letter), the popover's content as the rest.
import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  viewChild,
} from "@angular/core";
import { cn } from "cn";

import { injectGlassStage } from "./glass-stage";
import { uniqueId } from "./lib/id";
import { MorphPopup } from "./lib/glass/popup";

@Component({
  selector: "app-glass-popover",
  host: {
    "data-slot": "glass-popover",
    "data-glass-skip": "",
    "[class]": "classes()",
    // The title is the popover's, not a tooltip of the element around it.
    "[attr.title]": "null",
  },
  template: `
    <span #wrap class="block">
      <button
        #trigger
        type="button"
        aria-haspopup="dialog"
        aria-expanded="false"
        [attr.aria-controls]="ids.panel"
        [attr.aria-label]="triggerLabel() ?? null"
        class="inline-flex h-12 origin-center cursor-pointer touch-none items-center justify-center gap-2 rounded-full border-0 bg-transparent px-5 text-[15px] leading-none font-medium whitespace-nowrap text-foreground outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-away:*:opacity-0 in-data-[glass=css]:bg-background/60 in-data-[glass=css]:ring-1 in-data-[glass=css]:ring-foreground/10 in-data-[glass=wait]:bg-background/60 [&_svg]:size-4 [&_svg]:shrink-0"
      >
        <ng-content select="[trigger]" />
      </button>
    </span>
    <span
      #shadow
      aria-hidden="true"
      class="pointer-events-none absolute top-0 left-0 opacity-0 shadow-[0_20px_48px_rgb(0_0_0/0.105),0_3px_10px_rgb(0_0_0/0.045)]"
    ></span>
    <div
      #panel
      [id]="ids.panel"
      role="dialog"
      [attr.aria-labelledby]="ids.heading"
      [attr.aria-describedby]="description() === undefined ? null : ids.note"
      hidden
      class="absolute top-1/2 left-1/2 z-2 w-72 max-w-[calc(100vw-16px)] -translate-x-1/2 -translate-y-1/2 text-foreground in-data-[glass=css]:rounded-3xl in-data-[glass=css]:border in-data-[glass=css]:bg-background/85 in-data-[glass=css]:backdrop-blur-lg"
    >
      <div #list class="flex origin-center flex-col gap-3 p-4">
        <h2 [id]="ids.heading" class="px-1 text-base leading-[1.3] font-semibold tracking-[-.01em]">{{ title() }}</h2>
        @if (description() !== undefined) {
          <p [id]="ids.note" class="-mt-2 px-1 text-sm leading-relaxed text-muted-foreground">
            {{ description() }}
          </p>
        }
        <ng-content />
      </div>
    </div>
  `,
})
class GlassPopover {
  readonly title = input.required<string>();
  readonly description = input<string>();
  /** The button's accessible name, when what it shows is not text. */
  readonly triggerLabel = input<string>();
  readonly userClass = input("", { alias: "class" });
  /** It opened (true) or closed (false). */
  readonly openChange = output<boolean>();

  private readonly id = uniqueId("glass-popover");
  protected readonly ids = {
    panel: `${this.id}-panel`,
    heading: `${this.id}-title`,
    note: `${this.id}-description`,
  };
  protected readonly classes = computed(() => cn("relative z-2 flex flex-col items-center", this.userClass()));
  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>("trigger");
  private readonly wrap = viewChild.required<ElementRef<HTMLElement>>("wrap");
  private readonly shadow = viewChild.required<ElementRef<HTMLElement>>("shadow");
  private readonly panel = viewChild.required<ElementRef<HTMLElement>>("panel");
  private readonly list = viewChild.required<ElementRef<HTMLElement>>("list");

  constructor() {
    const stage = injectGlassStage();
    const root = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    let part: MorphPopup | null = null;
    let remove: (() => void) | null = null;
    afterNextRender(() => {
      part = new MorphPopup(
        stage,
        {
          root,
          trigger: this.trigger().nativeElement,
          wrap: this.wrap().nativeElement,
          panel: this.panel().nativeElement,
          list: this.list().nativeElement,
          shadow: this.shadow().nativeElement,
        },
        -1,
        26,
      );
      part.onOpenChange = (open) => this.openChange.emit(open);
      remove = stage.add(part);
    });
    inject(DestroyRef).onDestroy(() => {
      remove?.();
      part?.dispose();
      part = null;
    });
  }
}

export { GlassPopover };
