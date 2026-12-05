// What a list, a search or a page says while it has nothing to show: a sign,
// a title, a line and what to do next. After the Empty State of affectUI
// (MIT). Directives on the elements of the page: `<div appEmpty>`,
// `<h3 appEmptyTitle>`…
import { computed, Directive, input } from "@angular/core";
import { cn } from "cn";

@Directive({
  selector: "[appEmpty]",
  host: {
    "data-slot": "empty",
    "[class]": "classes()",
  },
})
class Empty {
  readonly userClass = input("", { alias: "class" });

  protected readonly classes = computed(() =>
    cn(
      "flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed px-6 py-10 text-center text-balance",
      this.userClass(),
    ),
  );
}

/** The sign over the title: an icon, drawn for the eye. */
@Directive({
  selector: "[appEmptyIcon]",
  host: {
    "data-slot": "empty-icon",
    "aria-hidden": "true",
    "[class]": "classes()",
  },
})
class EmptyIcon {
  readonly userClass = input("", { alias: "class" });

  protected readonly classes = computed(() =>
    cn(
      "grid size-10 place-items-center rounded-lg bg-muted text-muted-foreground [&_svg:not([class*='size-'])]:size-5",
      this.userClass(),
    ),
  );
}

@Directive({
  selector: "[appEmptyTitle]",
  host: {
    "data-slot": "empty-title",
    "[class]": "classes()",
  },
})
class EmptyTitle {
  readonly userClass = input("", { alias: "class" });

  protected readonly classes = computed(() => cn("text-sm font-medium", this.userClass()));
}

@Directive({
  selector: "[appEmptyDescription]",
  host: {
    "data-slot": "empty-description",
    "[class]": "classes()",
  },
})
class EmptyDescription {
  readonly userClass = input("", { alias: "class" });

  protected readonly classes = computed(() =>
    cn("max-w-sm text-sm text-muted-foreground", this.userClass()),
  );
}

@Directive({
  selector: "[appEmptyActions]",
  host: {
    "data-slot": "empty-actions",
    "[class]": "classes()",
  },
})
class EmptyActions {
  readonly userClass = input("", { alias: "class" });

  protected readonly classes = computed(() =>
    cn("mt-1 flex flex-wrap items-center justify-center gap-2", this.userClass()),
  );
}

export { Empty, EmptyActions, EmptyDescription, EmptyIcon, EmptyTitle };
