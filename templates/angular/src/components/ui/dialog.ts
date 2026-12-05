// A window over the dimmed and blurred page: a title, a description, the
// content and a footer for the actions, with a close button in the corner.
// On the Angular CDK's dialog: the focus stays inside while it is open,
// Escape closes it and the focus goes back to its trigger. The close buttons
// take their words from `labels`.
import { type CdkDialogContainer, Dialog as CdkDialog, DialogRef } from "@angular/cdk/dialog";
import {
  booleanAttribute,
  Component,
  computed,
  DestroyRef,
  Directive,
  effect,
  inject,
  input,
  model,
  TemplateRef,
  untracked,
} from "@angular/core";
import { cn } from "cn";
import { X } from "lucide";

import { Button } from "./button";
import { Icon } from "./icon";
import { uniqueId } from "./lib/id";

/** The page behind the dialog, dimmed and blurred: the CDK draws it and fades it in and out. */
const BACKDROP = ["bg-black/10", "duration-100", "supports-backdrop-filter:backdrop-blur-xs"];

/**
 * The dialog, on the `<ng-template>` that holds its content:
 * `<ng-template appDialog #rename="appDialog">`. A trigger opens it
 * (`[appDialogTrigger]="rename"`), or `[(open)]` does.
 */
@Directive({
  selector: "ng-template[appDialog]",
  exportAs: "appDialog",
})
class Dialog {
  readonly open = model(false);

  private readonly content = inject<TemplateRef<unknown>>(TemplateRef);
  private readonly dialogs = inject(CdkDialog);
  private ref: DialogRef | undefined;

  constructor() {
    effect(() => {
      const open = this.open();
      untracked(() => (open ? this.show() : this.ref?.close()));
    });
    inject(DestroyRef).onDestroy(() => this.ref?.close());
  }

  private show(): void {
    if (this.ref !== undefined) return;
    const ref = this.dialogs.open(this.content, { backdropClass: BACKDROP });
    this.ref = ref;
    // Closed by Escape, by a click beside it or by one of its buttons.
    ref.closed.subscribe(() => {
      this.ref = undefined;
      this.open.set(false);
    });
  }
}

/** On the button that opens a dialog: `<button appButton [appDialogTrigger]="rename">`. */
@Directive({
  selector: "[appDialogTrigger]",
  host: {
    "aria-haspopup": "dialog",
    "[attr.aria-expanded]": "dialog().open()",
    "(click)": "dialog().open.set(true)",
  },
})
class DialogTrigger {
  readonly dialog = input.required<Dialog>({ alias: "appDialogTrigger" });
}

/** On a button inside the dialog, which a click then closes: `<button appButton appDialogClose>`. */
@Directive({
  selector: "[appDialogClose]",
  host: { "(click)": "ref.close()" },
})
class DialogClose {
  protected readonly ref = inject(DialogRef);
}

/** The dialog's box, inside its template: what it holds, and the close button in its corner. */
@Component({
  selector: "app-dialog-content",
  imports: [Button, Icon],
  host: {
    "data-slot": "dialog-content",
    "[class]": "classes()",
  },
  template: `
    <ng-content />
    @if (showCloseButton()) {
      <button
        appButton
        variant="ghost"
        size="icon-sm"
        class="absolute top-2 right-2"
        data-slot="dialog-close"
        (click)="ref.close()"
      >
        <svg [appIcon]="cross"></svg>
        <span class="sr-only">{{ labels().close }}</span>
      </button>
    }
  `,
})
class DialogContent {
  /** What the close button says to a screen reader. */
  readonly labels = input.required<{ readonly close: string }>();
  readonly showCloseButton = input(true, { transform: booleanAttribute });
  readonly userClass = input("", { alias: "class" });

  protected readonly ref = inject(DialogRef);
  protected readonly cross = X;
  protected readonly classes = computed(() =>
    cn(
      "relative grid w-[calc(100vw-2rem)] animate-in gap-4 rounded-xl bg-popover p-4 text-sm text-popover-foreground ring-1 ring-foreground/10 outline-none duration-100 fade-in-0 zoom-in-95 sm:w-96",
      this.userClass(),
    ),
  );
}

@Directive({
  selector: "[appDialogHeader]",
  host: {
    "data-slot": "dialog-header",
    "[class]": "classes()",
  },
})
class DialogHeader {
  readonly userClass = input("", { alias: "class" });

  protected readonly classes = computed(() => cn("flex flex-col gap-2", this.userClass()));
}

@Directive({
  selector: "[appDialogFooter]",
  host: {
    "data-slot": "dialog-footer",
    "[class]": "classes()",
  },
})
class DialogFooter {
  readonly userClass = input("", { alias: "class" });

  protected readonly classes = computed(() =>
    cn(
      "-mx-4 -mb-4 flex flex-col-reverse gap-2 rounded-b-xl border-t bg-muted/50 p-4 sm:flex-row sm:justify-end",
      this.userClass(),
    ),
  );
}

/** The dialog's name, on a heading: `<h2 appDialogTitle>`. A screen reader says it as the dialog opens. */
@Directive({
  selector: "[appDialogTitle]",
  host: {
    "data-slot": "dialog-title",
    "[id]": "id",
    "[class]": "classes()",
  },
})
class DialogTitle {
  readonly userClass = input("", { alias: "class" });

  protected readonly id = uniqueId("dialog-title");
  protected readonly classes = computed(() =>
    cn("text-base leading-none font-medium", this.userClass()),
  );

  constructor() {
    // The CDK's own box carries the dialog role: it is named by this title.
    const box = inject(DialogRef).containerInstance as CdkDialogContainer;
    box._addAriaLabelledBy(this.id);
    inject(DestroyRef).onDestroy(() => box._removeAriaLabelledBy(this.id));
  }
}

/** What the dialog is about, under its title: `<p appDialogDescription>`. */
@Directive({
  selector: "[appDialogDescription]",
  host: {
    "data-slot": "dialog-description",
    "[id]": "id",
    "[class]": "classes()",
  },
})
class DialogDescription {
  readonly userClass = input("", { alias: "class" });

  protected readonly id = uniqueId("dialog-description");
  protected readonly classes = computed(() =>
    cn(
      "text-sm text-muted-foreground *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground",
      this.userClass(),
    ),
  );

  constructor() {
    inject(DialogRef).config.ariaDescribedBy = this.id;
  }
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
};
