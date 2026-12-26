// Page buttons for a long list: previous and next, the first and last page,
// the numbers around the current one, and an ellipsis for each gap. After the
// AppPagination of the Bodyshell Vue template.
import { cn } from "cn";
import { ChevronLeftIcon, ChevronRightIcon, EllipsisIcon } from "lucide-react";

export interface PaginationLabels {
  /** Names the pagination for a screen reader. */
  readonly label: string;
  readonly previous: string;
  readonly next: string;
  /** Names the button of a page. */
  readonly page: (page: number) => string;
}

const range = (from: number, to: number) =>
  to < from ? [] : Array.from({ length: to - from + 1 }, (_, index) => from + index);

/**
 * The pages shown: the first and the last, the current one and `siblings` on
 * each side, and null for a gap. A gap of one page shows that page instead,
 * so the number of buttons stays the same wherever the current page is.
 */
function pageItems(count: number, current: number, siblings: number): Array<number | null> {
  if (count < 1) return [];
  const start = Math.max(Math.min(current - siblings, count - siblings * 2 - 2), 3);
  const end = Math.min(Math.max(current + siblings, siblings * 2 + 3), count - 2);
  return [
    1,
    ...(start > 3 ? [null] : count > 2 ? [2] : []),
    ...range(start, end),
    ...(end < count - 2 ? [null] : count - 1 > 2 ? [count - 1] : []),
    ...(count > 1 ? [count] : []),
  ];
}

const BUTTON =
  "inline-flex h-8 min-w-8 items-center justify-center rounded-lg border border-transparent px-2 text-sm tabular-nums transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50";

function Pagination({
  total,
  pageSize = 10,
  page,
  onPageChange,
  siblingCount = 1,
  labels,
  className,
}: {
  /** How many entries there are in all. */
  readonly total: number;
  readonly pageSize?: number;
  /** The page on screen, counted from 1. */
  readonly page: number;
  readonly onPageChange: (page: number) => void;
  /** How many pages show on each side of the current one. */
  readonly siblingCount?: number;
  readonly labels: PaginationLabels;
  readonly className?: string;
}) {
  const count = Math.max(1, Math.ceil(total / pageSize));
  return (
    <nav data-slot="pagination" aria-label={labels.label} className={className}>
      <ul className="flex flex-wrap items-center gap-1">
        <li>
          <button
            type="button"
            className={BUTTON}
            disabled={page <= 1}
            aria-label={labels.previous}
            onClick={() => onPageChange(page - 1)}
          >
            <ChevronLeftIcon className="size-4" />
          </button>
        </li>
        {pageItems(count, page, siblingCount).map((item, index) => (
          <li key={item === null ? `gap-${index}` : item}>
            {item === null ? (
              <span aria-hidden className="inline-flex size-8 items-center justify-center text-muted-foreground">
                <EllipsisIcon className="size-4" />
              </span>
            ) : (
              <button
                type="button"
                className={cn(BUTTON, item === page && "border-border bg-background shadow-xs dark:bg-foreground/4")}
                aria-label={labels.page(item)}
                aria-current={item === page ? "page" : undefined}
                onClick={() => onPageChange(item)}
              >
                {item}
              </button>
            )}
          </li>
        ))}
        <li>
          <button
            type="button"
            className={BUTTON}
            disabled={page >= count}
            aria-label={labels.next}
            onClick={() => onPageChange(page + 1)}
          >
            <ChevronRightIcon className="size-4" />
          </button>
        </li>
      </ul>
    </nav>
  );
}

export { Pagination };
