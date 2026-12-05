// The card a screen is built from: a header with a title, a quiet line and
// an action, the content and a footer. After the Card of affectUI (MIT) and
// of shadcn/ui. Directives on the elements of the page: `<div appCard>`,
// `<h3 appCardTitle>`…
import { computed, Directive, input } from "@angular/core";
import { cn } from "cn";

@Directive({
  selector: "[appCard]",
  host: {
    "data-slot": "card",
    "[class]": "classes()",
  },
})
class Card {
  readonly userClass = input("", { alias: "class" });

  protected readonly classes = computed(() =>
    cn(
      "group/card flex flex-col gap-4 overflow-hidden rounded-xl bg-card py-4 text-sm text-card-foreground ring-1 ring-foreground/10",
      this.userClass(),
    ),
  );
}

@Directive({
  selector: "[appCardHeader]",
  host: {
    "data-slot": "card-header",
    "[class]": "classes()",
  },
})
class CardHeader {
  readonly userClass = input("", { alias: "class" });

  protected readonly classes = computed(() =>
    cn(
      "grid auto-rows-min items-start gap-1 px-4 has-data-[slot=card-action]:grid-cols-[1fr_auto]",
      this.userClass(),
    ),
  );
}

/** On a heading of the page's own level: `<h3 appCardTitle>`. */
@Directive({
  selector: "[appCardTitle]",
  host: {
    "data-slot": "card-title",
    "[class]": "classes()",
  },
})
class CardTitle {
  readonly userClass = input("", { alias: "class" });

  protected readonly classes = computed(() =>
    cn("text-base leading-snug font-medium", this.userClass()),
  );
}

@Directive({
  selector: "[appCardDescription]",
  host: {
    "data-slot": "card-description",
    "[class]": "classes()",
  },
})
class CardDescription {
  readonly userClass = input("", { alias: "class" });

  protected readonly classes = computed(() =>
    cn("text-sm text-muted-foreground", this.userClass()),
  );
}

/** Stands at the header's end, beside the title and its line. */
@Directive({
  selector: "[appCardAction]",
  host: {
    "data-slot": "card-action",
    "[class]": "classes()",
  },
})
class CardAction {
  readonly userClass = input("", { alias: "class" });

  protected readonly classes = computed(() =>
    cn("col-start-2 row-span-2 row-start-1 self-start justify-self-end", this.userClass()),
  );
}

@Directive({
  selector: "[appCardContent]",
  host: {
    "data-slot": "card-content",
    "[class]": "classes()",
  },
})
class CardContent {
  readonly userClass = input("", { alias: "class" });

  protected readonly classes = computed(() => cn("px-4", this.userClass()));
}

@Directive({
  selector: "[appCardFooter]",
  host: {
    "data-slot": "card-footer",
    "[class]": "classes()",
  },
})
class CardFooter {
  readonly userClass = input("", { alias: "class" });

  protected readonly classes = computed(() =>
    cn("-mb-4 flex items-center gap-2 border-t bg-muted/40 px-4 pt-4 pb-4", this.userClass()),
  );
}

export { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle };
