// Rows and columns under a header that stays in sight while the rows
// scroll. A column's header sorts by it, and a row is chosen with the
// pointer or the arrow keys. On a native table, with the Angular CDK's focus
// key manager over the rows: they are one stop for the Tab key, the arrow
// keys move the choice, Home and End go to the first and the last row.
import { FocusKeyManager, type FocusableOption } from "@angular/cdk/a11y";
import { NgTemplateOutlet } from "@angular/common";
import {
  afterRenderEffect,
  Component,
  computed,
  contentChildren,
  Directive,
  ElementRef,
  inject,
  Injector,
  input,
  model,
} from "@angular/core";
import { cn } from "cn";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide";

import { Icon } from "./icon";

/** The column the rows are sorted by, and which way. */
export interface TableSort {
  readonly key: string;
  readonly direction: "ascending" | "descending";
}

/**
 * The rows sorted as `sort` says, each one's value in the column read by
 * `valueOf`: numbers by size, texts as the reader's language orders them.
 */
export function sortRows<T>(
  rows: ReadonlyArray<T>,
  sort: TableSort | undefined,
  valueOf: (row: T, key: string) => string | number,
): ReadonlyArray<T> {
  if (sort === undefined) return rows;
  const collator = new Intl.Collator(document.documentElement.lang || undefined, {
    numeric: true,
    sensitivity: "base",
  });
  const way = sort.direction === "ascending" ? 1 : -1;
  return [...rows].sort((a, b) => {
    const left = valueOf(a, sort.key);
    const right = valueOf(b, sort.key);
    const order =
      typeof left === "number" && typeof right === "number"
        ? left - right
        : collator.compare(String(left), String(right));
    return order * way;
  });
}

/**
 * The table in its scrolling box, its `<thead>` and `<tbody>` inside, named
 * with `aria-label`: `<app-table [(sort)]="sort" [(selected)]="chosen" class="h-60">`.
 */
@Component({
  selector: "app-table",
  host: {
    "data-slot": "table",
    "[class]": "classes()",
    // This names the table inside, not the box around it.
    "[attr.aria-label]": "null",
  },
  template: `
    <table
      role="grid"
      [attr.aria-label]="ariaLabel()"
      class="w-full border-separate border-spacing-0 text-sm"
      (keydown)="move($event)"
    >
      <ng-content />
    </table>
  `,
})
class Table {
  /** The column the rows are sorted by: `[(sort)]`. The page sorts its rows (`sortRows`). */
  readonly sort = model<TableSort>();
  /** The value of the chosen row: `[(selected)]`. */
  readonly selected = model<string>();
  /** What a screen reader calls the table. */
  readonly ariaLabel = input<string>(undefined, { alias: "aria-label" });
  readonly userClass = input("", { alias: "class" });

  private readonly rows = contentChildren(TableRow, { descendants: true });
  readonly keys = new FocusKeyManager(this.rows, inject(Injector))
    .withVerticalOrientation()
    .withHomeAndEnd()
    .withPageUpDown();

  /** The row the Tab key stops at: the chosen one, else the first. */
  readonly tabStop = computed((): TableRow | undefined => {
    const rows = this.rows();
    return rows.find((row) => row.value() === this.selected()) ?? rows[0];
  });

  protected readonly classes = computed(() =>
    cn("block overflow-auto rounded-lg border bg-card", this.userClass()),
  );

  constructor() {
    // The arrow keys start from the chosen row, wherever the rows have moved to.
    afterRenderEffect(() => {
      const chosen = this.rows().find((row) => row.value() === this.selected());
      if (chosen !== undefined) this.keys.updateActiveItem(chosen);
    });
  }

  /** A header was pressed: its column sorts the rows, the other way round when it already did. */
  sortBy(key: string): void {
    const now = this.sort();
    this.sort.set({
      key,
      direction: now?.key === key && now.direction === "ascending" ? "descending" : "ascending",
    });
  }

  protected move(event: KeyboardEvent): void {
    const row = this.rows().find((each) => each.contains(event.target));
    if (row === undefined) return;
    this.keys.updateActiveItem(row);
    // The key manager moves the focus, and the row that takes it is chosen.
    this.keys.onKeydown(event);
  }
}

/** A row of the body, with the value that identifies it: `<tr [appTableRow]="file.id">`. */
@Directive({
  selector: "tr[appTableRow]",
  host: {
    "data-slot": "table-row",
    "[attr.aria-selected]": "selected()",
    "[attr.tabindex]": "tabStop() ? 0 : -1",
    "[class]": "classes()",
    "(click)": "choose()",
    "(focus)": "choose()",
  },
})
class TableRow implements FocusableOption {
  /** Not required: the table reads every row's value as soon as the rows are there, before their inputs. */
  readonly value = input("", { alias: "appTableRow" });
  readonly userClass = input("", { alias: "class" });

  protected readonly table = inject(Table);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected readonly selected = computed(() => this.table.selected() === this.value());
  protected readonly tabStop = computed((): boolean => this.table.tabStop() === this);
  protected readonly classes = computed(() =>
    cn(
      "scroll-mt-9 cursor-default outline-none select-none hover:bg-muted/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring aria-selected:bg-primary aria-selected:text-primary-foreground aria-selected:hover:bg-primary/90 dark:aria-selected:hover:bg-[color-mix(in_oklch,var(--primary),var(--foreground)_10%)]",
      this.userClass(),
    ),
  );

  focus(): void {
    this.element.focus();
  }

  contains(target: EventTarget | null): boolean {
    return target instanceof Node && this.element.contains(target);
  }

  protected choose(): void {
    this.table.selected.set(this.value());
  }
}

/**
 * A column's header, sticky at the top: `<th appTableHead>`, or
 * `<th appTableHead="size">` for a column the rows can be sorted by.
 */
@Component({
  selector: "th[appTableHead]",
  imports: [Icon, NgTemplateOutlet],
  host: {
    "data-slot": "table-head",
    scope: "col",
    "[attr.aria-sort]": "ariaSort()",
    "[class]": "classes()",
  },
  template: `
    <ng-template #label><ng-content /></ng-template>
    @if (key()) {
      <button
        type="button"
        class="-mx-2 inline-flex h-7 items-center gap-1 rounded-md px-2 font-medium outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        (click)="table.sortBy(key())"
      >
        <ng-container [ngTemplateOutlet]="label" />
        <svg [appIcon]="arrow()" class="size-3.5" [class.opacity-40]="ariaSort() === 'none'"></svg>
      </button>
    } @else {
      <ng-container [ngTemplateOutlet]="label" />
    }
  `,
})
class TableHead {
  /** The column's key, when the rows can be sorted by it. */
  readonly key = input("", { alias: "appTableHead" });
  readonly userClass = input("", { alias: "class" });

  protected readonly table = inject(Table);

  protected readonly ariaSort = computed(() => {
    const sort = this.table.sort();
    if (this.key() === "") return null;
    return sort?.key === this.key() ? sort.direction : "none";
  });
  protected readonly arrow = computed(() => {
    const sort = this.ariaSort();
    return sort === "ascending" ? ArrowUp : sort === "descending" ? ArrowDown : ChevronsUpDown;
  });
  protected readonly classes = computed(() =>
    cn(
      "sticky top-0 z-10 h-9 bg-card px-3 text-left align-middle font-medium whitespace-nowrap text-muted-foreground shadow-[inset_0_-1px_0_var(--border)]",
      this.userClass(),
    ),
  );
}

/** A cell of the body: `<td appTableCell>`; `class="text-right"` for figures. */
@Directive({
  selector: "td[appTableCell]",
  host: {
    "data-slot": "table-cell",
    "[class]": "classes()",
  },
})
class TableCell {
  readonly userClass = input("", { alias: "class" });

  protected readonly classes = computed(() =>
    cn(
      "border-b px-3 py-2 align-middle whitespace-nowrap tabular-nums [tr:last-child>&]:border-b-0",
      this.userClass(),
    ),
  );
}

export { Table, TableCell, TableHead, TableRow };
