// A dialog that asks before an action that changes things for good, and
// closes once the action succeeds.
import { type ReactElement, type ReactNode, useState } from "react";

import { Button } from "./button.tsx";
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
function ConfirmDialog({
  trigger,
  open: controlled,
  onOpenChange,
  title,
  description,
  children,
  confirm,
  destructive = false,
  onConfirm,
  pending,
  error,
  labels,
}: {
  /** The element that opens the dialog, such as a button; without one, `open` says. */
  readonly trigger?: ReactElement;
  readonly open?: boolean;
  readonly onOpenChange?: (open: boolean) => void;
  readonly title: ReactNode;
  readonly description: ReactNode;
  readonly children?: ReactNode;
  /** The label of the button that does it. */
  readonly confirm: ReactNode;
  /** It cannot be undone: the button says so by its colour. */
  readonly destructive?: boolean;
  /** Resolves to whether it worked. */
  readonly onConfirm: () => Promise<boolean>;
  readonly pending: boolean;
  /** Why the action failed, in the reader's language. */
  readonly error: string | undefined;
  readonly labels: { readonly cancel: string; readonly close: string };
}) {
  const [own, setOwn] = useState(false);
  const open = controlled ?? own;
  const setOpen = onOpenChange ?? setOwn;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger === undefined ? null : <DialogTrigger render={trigger} />}
      <DialogContent labels={{ close: labels.close }}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {children}
        {error === undefined ? null : (
          <p role="alert" className="text-xs text-destructive">
            {error}
          </p>
        )}
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>{labels.cancel}</DialogClose>
          <Button
            variant={destructive ? "destructive" : "default"}
            disabled={pending}
            onClick={async () => {
              if (await onConfirm()) setOpen(false);
            }}
          >
            {confirm}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export { ConfirmDialog };
