// A dropdown menu of liquid glass on a GlassStage: the menu grows over its button from the button's own glass.
// The press throws the button down; the menu comes down from above and settles, and folds back into the button
// when it closes. From the keys it opens and closes at once: arrows, Home, End, a letter, Enter or Space to choose,
// Escape to close. Values from the liquid-glass kit (glass-popup.tsx, its MORPH).
//
// `<app-glass-dropdown-menu [label]="…" [items]="items">`: what the button shows as content (a GlassSwap
// comes back letter by letter, and an icon).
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
import { Icon, type IconNode } from "./icon";
import { uniqueId } from "./lib/id";
import { MorphPopup } from "./lib/glass/popup";

/** One entry of a glass menu: an item, or a line between items. */
export type GlassMenuItem =
  | {
      readonly label: string;
      /** An icon of Lucide before the label. */
      readonly icon?: IconNode;
      /** Shown in the destructive colour. */
      readonly danger?: boolean;
      readonly disabled?: boolean;
      readonly onSelect?: () => void;
    }
  | "separator";

const ITEM =
  "flex h-10 cursor-pointer items-center gap-2.5 rounded-2xl px-3.5 whitespace-nowrap outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-disabled:cursor-default aria-disabled:opacity-40 data-highlighted:bg-foreground/10 [&_svg]:size-4 [&_svg]:shrink-0";

@Component({
  selector: "app-glass-dropdown-menu",
  imports: [Icon],
  host: {
    "data-slot": "glass-dropdown-menu",
    "data-glass-skip": "",
    "[class]": "classes()",
  },
  template: `
    <span #wrap class="block">
      <button
        #trigger
        type="button"
        aria-haspopup="menu"
        aria-expanded="false"
        [attr.aria-controls]="menuId"
        [attr.aria-label]="triggerLabel() ?? null"
        class="inline-flex h-12 origin-center cursor-pointer touch-none items-center justify-center gap-2 rounded-full border-0 bg-transparent px-6 text-[15px] leading-none font-medium whitespace-nowrap text-foreground outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-away:*:opacity-0 in-data-[glass=css]:bg-background/60 in-data-[glass=css]:ring-1 in-data-[glass=css]:ring-foreground/10 in-data-[glass=wait]:bg-background/60 [&_svg]:size-4 [&_svg]:shrink-0"
      >
        <ng-content />
      </button>
    </span>
    <span
      #shadow
      aria-hidden="true"
      class="pointer-events-none absolute top-0 left-0 opacity-0 shadow-[0_20px_48px_rgb(0_0_0/0.105),0_3px_10px_rgb(0_0_0/0.045)]"
    ></span>
    <div
      #panel
      [id]="menuId"
      hidden
      class="absolute top-1/2 left-1/2 z-2 min-w-44 -translate-x-1/2 -translate-y-1/2 text-[15px] leading-tight font-medium text-foreground in-data-[glass=css]:rounded-3xl in-data-[glass=css]:border in-data-[glass=css]:bg-background/85 in-data-[glass=css]:backdrop-blur-lg"
    >
      <div #list role="menu" [attr.aria-label]="label()" class="flex origin-center flex-col p-1.5">
        @for (item of items(); track $index) {
          @if (item === "separator") {
            <div role="separator" class="mx-3.5 my-1 h-px bg-foreground/15"></div>
          } @else {
            <div
              role="menuitem"
              tabindex="-1"
              [attr.aria-disabled]="item.disabled ? 'true' : null"
              (click)="select(item)"
              [class]="item.danger ? dangerItem : itemLook"
            >
              @if (item.icon) {
                <svg [appIcon]="item.icon"></svg>
              }
              {{ item.label }}
            </div>
          }
        }
      </div>
    </div>
  `,
})
class GlassDropdownMenu {
  /** The menu's accessible name. */
  readonly label = input.required<string>();
  readonly items = input.required<readonly GlassMenuItem[]>();
  /** The button's accessible name, when what it shows is not text. */
  readonly triggerLabel = input<string>();
  readonly userClass = input("", { alias: "class" });
  /** It opened (true) or closed (false). */
  readonly openChange = output<boolean>();

  protected readonly menuId = `${uniqueId("glass-dropdown-menu")}-menu`;
  protected readonly itemLook = ITEM;
  protected readonly dangerItem = cn(ITEM, "text-destructive");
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
        1,
        24,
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

  protected select(item: Exclude<GlassMenuItem, "separator">): void {
    if (!item.disabled) item.onSelect?.();
  }
}

export { GlassDropdownMenu };
