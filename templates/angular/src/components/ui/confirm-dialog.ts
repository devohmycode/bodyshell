// A dialog that asks before an action that changes things for good, and
// closes once the action succeeds.
import { booleanAttribute, Component, input, model } from "@angular/core";

import { Button } from "./button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./dialog";

/** Asks before an action that changes things for good; closes once the action succeeds. */
@Component({
  selector: "app-confirm-dialog",
  imports: [
    Button,
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
  ],
  host: {
    class: "contents",
    // The title is the dialog's, not a tooltip of the element around the trigger.
    "[attr.title]": "null",
  },
  template: `
    @if (trigger(); as label) {
      <button
        appButton
        [variant]="destructive() ? 'destructive' : 'outline'"
        [appDialogTrigger]="dialog"
      >
        {{ label }}
      </button>
    }
    <ng-template appDialog #dialog="appDialog" [(open)]="open">
      <app-dialog-content [labels]="{ close: labels().close }">
        <div appDialogHeader>
          <h2 appDialogTitle>{{ title() }}</h2>
          <p appDialogDescription>{{ description() }}</p>
        </div>
        <ng-content />
        @if (error(); as problem) {
          <p role="alert" class="text-xs text-destructive">{{ problem }}</p>
        }
        <div appDialogFooter>
          <button appButton variant="outline" appDialogClose>{{ labels().cancel }}</button>
          <button
            appButton
            [variant]="destructive() ? 'destructive' : 'default'"
            [attr.aria-disabled]="pending() || null"
            (click)="run()"
          >
            {{ confirm() }}
          </button>
        </div>
      </app-dialog-content>
    </ng-template>
  `,
})
class ConfirmDialog {
  /** What the button that opens the dialog says; without one, `open` says. */
  readonly trigger = input<string>();
  /** Whether the dialog is open: `[(open)]`. */
  readonly open = model(false);
  readonly title = input.required<string>();
  readonly description = input.required<string>();
  /** The label of the button that does it. */
  readonly confirm = input.required<string>();
  /** It cannot be undone: the buttons say so by their colour. */
  readonly destructive = input(false, { transform: booleanAttribute });
  /** Does it, and resolves to whether it worked. */
  readonly action = input.required<() => Promise<boolean>>();
  /**
   * The action runs: the button that does it waits. It stays focusable
   * (`aria-disabled`, not `disabled`, which would drop the focus out of the dialog).
   */
  readonly pending = input(false, { transform: booleanAttribute });
  /** Why the action failed, in the reader's language. */
  readonly error = input<string>();
  readonly labels = input.required<{ readonly cancel: string; readonly close: string }>();

  protected async run(): Promise<void> {
    if (this.pending()) return;
    if (await this.action()()) this.open.set(false);
  }
}

export { ConfirmDialog };
