// An icon of Lucide, drawn inside an `<svg>` that takes the colour of the
// text around it and the size its classes give it. The icon is its data from
// the `lucide` package: `import { House } from "lucide"`, then
// `<svg [appIcon]="house" class="size-4">`. It is decoration, hidden from a
// screen reader, unless it is given a `label`.
import { Directive, effect, ElementRef, inject, input } from "@angular/core";
import type { IconNode } from "lucide";

const SVG = "http://www.w3.org/2000/svg";

@Directive({
  selector: "svg[appIcon]",
  host: {
    viewBox: "0 0 24 24",
    width: "24",
    height: "24",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": "2",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    "[attr.aria-hidden]": "label() === undefined ? 'true' : null",
    "[attr.role]": "label() === undefined ? null : 'img'",
    "[attr.aria-label]": "label()",
  },
})
class Icon {
  /** The icon's shapes, as `lucide` exports them. */
  readonly icon = input.required<IconNode>({ alias: "appIcon" });
  /** What a screen reader says for it; without one, the icon is decoration. */
  readonly label = input<string>();

  constructor() {
    const svg = inject<ElementRef<SVGSVGElement>>(ElementRef).nativeElement;
    // The shapes are elements of any SVG kind (path, circle, rect…): built here, not in a template.
    effect(() => {
      svg.replaceChildren(
        ...this.icon().map(([tag, attributes]) => {
          const shape = document.createElementNS(SVG, tag);
          for (const [name, value] of Object.entries(attributes)) {
            if (value !== undefined) shape.setAttribute(name, String(value));
          }
          return shape;
        }),
      );
    });
  }
}

export { Icon, type IconNode };
