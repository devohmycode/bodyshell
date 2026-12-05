// What the gallery's sections are laid out with.
import { Component, Directive, input } from "@angular/core";

/**
 * A section of the gallery: a title over a box. One column that may shrink
 * under its content's width: in a narrow window a wide example scrolls inside
 * its own box, not the page.
 */
@Component({
  selector: "app-gallery-section",
  host: { class: "grid grid-cols-[minmax(0,1fr)] gap-3" },
  template: `
    <h2 class="text-base font-semibold">{{ heading() }}</h2>
    <div class="grid grid-cols-[minmax(0,1fr)] gap-4 rounded-xl border bg-card p-4">
      <ng-content />
    </div>
  `,
})
export class Section {
  readonly heading = input.required<string>();
}

/** Examples side by side, which wrap. */
@Directive({
  selector: "[appGalleryRow]",
  host: { class: "flex flex-wrap items-center gap-2" },
})
export class Row {}

/** A small caption over one example of a section. */
@Directive({
  selector: "[appGalleryCaption]",
  host: { class: "text-xs font-medium text-muted-foreground" },
})
export class Caption {}
