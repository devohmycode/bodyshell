// Where the page sits in the site: the path from the root as links separated
// by arrows, the last one being the page on screen. With `max`, the middle
// levels fold into a menu behind an ellipsis. After the AppBreadcrumb of the
// Bodyshell Vue template.
import { cn } from "cn";
import { ChevronRightIcon, EllipsisIcon } from "lucide-react";
import { Fragment } from "react";

import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "./dropdown-menu.tsx";

export interface Crumb {
  readonly label: string;
  /** A link to follow; without one, choosing the level calls `onSelect`. */
  readonly href?: string;
}

export interface BreadcrumbLabels {
  /** Names the trail for a screen reader. */
  readonly label: string;
  /** Names the button that shows the folded levels. */
  readonly showHidden: string;
}

type Part =
  | { readonly kind: "item"; readonly index: number }
  | { readonly kind: "fold"; readonly indexes: ReadonlyArray<number> };

/** The levels in view: all of them, or the root, a fold and the last ones, `max` in all. */
function partsOf(count: number, max: number | undefined): Part[] {
  const all = Array.from({ length: count }, (_, index): Part => ({ kind: "item", index }));
  if (max === undefined || max < 2 || count <= max) return all;
  const tail = count - (max - 1);
  return [
    { kind: "item", index: 0 },
    { kind: "fold", indexes: Array.from({ length: tail - 1 }, (_, index) => index + 1) },
    ...all.slice(tail),
  ];
}

const LINK =
  "rounded-sm text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50";

function Breadcrumb({
  items,
  max,
  onSelect,
  labels,
  className,
}: {
  /** From the root to the page on screen, which is the last one. */
  readonly items: ReadonlyArray<Crumb>;
  /** How many levels stay in view; the ones in the middle fold into a menu. */
  readonly max?: number;
  /** A level was chosen; it receives its place in `items`. */
  readonly onSelect?: (index: number) => void;
  readonly labels: BreadcrumbLabels;
  readonly className?: string;
}) {
  const last = items.length - 1;

  const crumb = (index: number) => {
    const item = items[index];
    if (item === undefined) return null;
    if (index === last) {
      return (
        <span aria-current="page" className="font-medium text-foreground">
          {item.label}
        </span>
      );
    }
    return item.href === undefined ? (
      <button type="button" className={LINK} onClick={() => onSelect?.(index)}>
        {item.label}
      </button>
    ) : (
      <a href={item.href} className={LINK} onClick={() => onSelect?.(index)}>
        {item.label}
      </a>
    );
  };

  return (
    <nav data-slot="breadcrumb" aria-label={labels.label} className={className}>
      <ol className="flex flex-wrap items-center gap-1.5 text-sm wrap-anywhere">
        {partsOf(items.length, max).map((part, position) => (
          <Fragment key={part.kind === "item" ? part.index : "fold"}>
            {position > 0 ? (
              <li aria-hidden className="text-muted-foreground/70">
                <ChevronRightIcon className="size-3.5" />
              </li>
            ) : null}
            {part.kind === "item" ? (
              <li className="inline-flex items-center">{crumb(part.index)}</li>
            ) : (
              <li className="inline-flex items-center">
                <DropdownMenu>
                  <DropdownMenuTrigger
                    aria-label={labels.showHidden}
                    className={cn(LINK, "grid size-6 place-items-center")}
                  >
                    <EllipsisIcon className="size-4" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    {part.indexes.map((index) => {
                      const item = items[index];
                      if (item === undefined) return null;
                      return (
                        <DropdownMenuItem
                          key={index}
                          {...(item.href === undefined ? {} : { render: <a href={item.href} /> })}
                          onClick={() => onSelect?.(index)}
                        >
                          {item.label}
                        </DropdownMenuItem>
                      );
                    })}
                  </DropdownMenuContent>
                </DropdownMenu>
              </li>
            )}
          </Fragment>
        ))}
      </ol>
    </nav>
  );
}

export { Breadcrumb };
