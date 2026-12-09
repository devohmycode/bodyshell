// A dialog that asks before an action that changes things for good, and
// closes once the action succeeds.
import { createSignal, type JSX, Show } from "solid-js";

import { Button, buttonVariants } from "./button.tsx";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./dialog.tsx";

/** Asks before an action that changes things for good; closes once the action succeeds. */
function ConfirmDialog(props: {
  /** What the button that opens the dialog says; without one, `open` says. */
  readonly trigger?: JSX.Element;
  readonly open?: boolean;
  readonly onOpenChange?: (open: boolean) => void;
  readonly title: JSX.Element;
  readonly description: JSX.Element;
  readonly children?: JSX.Element;
  /** The label of the button that does it. */
  readonly confirm: JSX.Element;
  /** It cannot be undone: the buttons say so by their colour. */
  readonly destructive?: boolean;
  /** Resolves to whether it worked. */
  readonly onConfirm: () => Promise<boolean>;
  readonly pending: boolean;
  /** Why the action failed, in the reader's language. */
  readonly error: string | undefined;
  readonly labels: { readonly cancel: string; readonly close: string };
}) {
  const [own, setOwn] = createSignal(false);
  const open = () => props.open ?? own();
  const setOpen = (next: boolean) => {
    setOwn(next);
    props.onOpenChange?.(next);
  };
  return (
    <Dialog open={open()} onOpenChange={setOpen}>
      <Show when={props.trigger !== undefined}>
        <DialogTrigger
          class={buttonVariants({
            variant: props.destructive === true ? "destructive" : "outline",
          })}
        >
          {props.trigger}
        </DialogTrigger>
      </Show>
      <DialogContent labels={{ close: props.labels.close }}>
        <DialogHeader>
          <DialogTitle>{props.title}</DialogTitle>
          <DialogDescription>{props.description}</DialogDescription>
        </DialogHeader>
        {props.children}
        <Show when={props.error !== undefined}>
          <p role="alert" class="text-xs text-destructive">
            {props.error}
          </p>
        </Show>
        <DialogFooter>
          <DialogClose class={buttonVariants({ variant: "outline" })}>
            {props.labels.cancel}
          </DialogClose>
          <Button
            variant={props.destructive === true ? "destructive" : "default"}
            disabled={props.pending}
            onClick={async () => {
              if (await props.onConfirm()) setOpen(false);
            }}
          >
            {props.confirm}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export { ConfirmDialog };
