// A block that folds: a trigger and a panel whose height opens and shuts.
// After the Collapsible of beUI (MIT). The trigger is a native button that
// says whether the panel is open (`aria-expanded`): Enter and Space fold it.
import {
  booleanAttribute,
  Component,
  computed,
  Directive,
  inject,
  input,
  model,
} from "@angular/core";
import { cn } from "cn";

import { uniqueId } from "./lib/id";

/** Around the trigger and the panel: `<div appCollapsible>`, with `[(open)]` to follow or set it. */
@Directive({
  selector: "[appCollapsible]",
  exportAs: "appCollapsible",
  host: {
    "data-slot": "collapsible",
    "[attr.data-expanded]": "open() ? '' : null",
    "[attr.data-closed]": "open() ? null : ''",
    "[attr.data-disabled]": "disabled() ? '' : null",
  },
})
class Collapsible {
  readonly open = model(false);
  readonly disabled = input(false, { transform: booleanAttribute });

  /** The panel's id, which the trigger names. */
  readonly panelId = uniqueId("collapsible");

  toggle(): void {
    if (!this.disabled()) this.open.update((open) => !open);
  }
}

/** Its `data-expanded` turns a chevron inside it (`group-data-expanded:rotate-180`). */
@Directive({
  selector: "button[appCollapsibleTrigger]",
  host: {
    "data-slot": "collapsible-trigger",
    type: "button",
    "[attr.aria-expanded]": "collapsible.open()",
    "[attr.aria-controls]": "collapsible.panelId",
    "[attr.data-expanded]": "collapsible.open() ? '' : null",
    "[attr.data-closed]": "collapsible.open() ? null : ''",
    "[disabled]": "collapsible.disabled()",
    "(click)": "collapsible.toggle()",
  },
})
class CollapsibleTrigger {
  protected readonly collapsible = inject(Collapsible);
}

/**
 * The panel. Its height opens and shuts with its grid row, and what it holds
 * leaves the page (the Tab key, a screen reader) once it is shut.
 */
@Component({
  selector: "[appCollapsibleContent]",
  host: {
    "data-slot": "collapsible-content",
    "[id]": "collapsible.panelId",
    "[attr.data-expanded]": "collapsible.open() ? '' : null",
    "[attr.data-closed]": "collapsible.open() ? null : ''",
    "[class]": "classes()",
  },
  template: `<div class="min-h-0 overflow-hidden"><ng-content /></div>`,
})
class CollapsibleContent {
  readonly userClass = input("", { alias: "class" });

  protected readonly collapsible = inject(Collapsible);
  protected readonly classes = computed(() =>
    cn(
      "grid transition-[grid-template-rows,visibility] duration-200 ease-out data-closed:invisible data-closed:grid-rows-[0fr] data-expanded:grid-rows-[1fr]",
      this.userClass(),
    ),
  );
}

export { Collapsible, CollapsibleContent, CollapsibleTrigger };
