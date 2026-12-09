// A window over the dimmed and blurred page: a title, a description, the
// content and a footer for the actions, with a close button in the corner.
// On Kobalte's Dialog: the focus stays inside while it is open, Escape
// closes it and the focus goes back to its trigger. The close buttons take
// their words from `labels`.
import * as DialogPrimitive from "@kobalte/core/dialog";
import type { PolymorphicProps } from "@kobalte/core/polymorphic";
import { cn } from "cn";
import XIcon from "lucide-solid/icons/x";
import { type JSX, Show, splitProps, type ValidComponent } from "solid-js";

import { buttonVariants } from "./button.tsx";

const Dialog = DialogPrimitive.Root;

/** Takes a button's look from `buttonVariants`: `class={buttonVariants({ variant: "outline" })}`. */
const DialogTrigger = DialogPrimitive.Trigger;

/**
 * Closes the dialog, named by what it shows; takes a button's look from
 * `buttonVariants`. Kobalte's own close button would be named "Dismiss",
 * in English, whatever its text.
 */
function DialogClose(props: Omit<JSX.ButtonHTMLAttributes<HTMLButtonElement>, "onClick">) {
  const dialog = DialogPrimitive.useDialogContext();
  return <button type="button" {...props} onClick={() => dialog.close()} />;
}

type OverlayProps<T extends ValidComponent = "div"> = DialogPrimitive.DialogOverlayProps<T> & {
  readonly class?: string | undefined;
};

function DialogOverlay<T extends ValidComponent = "div">(
  props: PolymorphicProps<T, OverlayProps<T>>,
) {
  const [local, others] = splitProps(props as OverlayProps, ["class"]);
  return (
    <DialogPrimitive.Overlay
      data-slot="dialog-overlay"
      class={cn(
        "fixed inset-0 isolate z-50 bg-black/10 duration-100 supports-backdrop-filter:backdrop-blur-xs data-expanded:animate-in data-expanded:fade-in-0 data-closed:animate-out data-closed:fade-out-0",
        local.class,
      )}
      {...others}
    />
  );
}

type ContentProps<T extends ValidComponent = "div"> = DialogPrimitive.DialogContentProps<T> & {
  readonly class?: string | undefined;
  readonly children?: JSX.Element;
  readonly showCloseButton?: boolean;
  /** What the close button says to a screen reader. */
  readonly labels: { readonly close: string };
};

function DialogContent<T extends ValidComponent = "div">(
  props: PolymorphicProps<T, ContentProps<T>>,
) {
  const [local, others] = splitProps(props as ContentProps, [
    "class",
    "children",
    "showCloseButton",
    "labels",
  ]);
  return (
    <DialogPrimitive.Portal>
      <DialogOverlay />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        class={cn(
          "fixed top-1/2 left-1/2 z-50 grid w-full max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 gap-4 rounded-xl bg-popover p-4 text-sm text-popover-foreground ring-1 ring-foreground/10 duration-100 outline-none sm:max-w-sm data-expanded:animate-in data-expanded:fade-in-0 data-expanded:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
          local.class,
        )}
        {...others}
      >
        {local.children}
        <Show when={local.showCloseButton !== false}>
          <DialogPrimitive.CloseButton
            data-slot="dialog-close"
            aria-label={local.labels.close}
            class={buttonVariants({
              variant: "ghost",
              size: "icon-sm",
              class: "absolute top-2 right-2",
            })}
          >
            <XIcon aria-hidden="true" />
          </DialogPrimitive.CloseButton>
        </Show>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

function DialogHeader(props: JSX.HTMLAttributes<HTMLDivElement>) {
  const [local, others] = splitProps(props, ["class"]);
  return (
    <div data-slot="dialog-header" class={cn("flex flex-col gap-2", local.class)} {...others} />
  );
}

function DialogFooter(props: JSX.HTMLAttributes<HTMLDivElement>) {
  const [local, others] = splitProps(props, ["class"]);
  return (
    <div
      data-slot="dialog-footer"
      class={cn(
        "-mx-4 -mb-4 flex flex-col-reverse gap-2 rounded-b-xl border-t bg-muted/50 p-4 sm:flex-row sm:justify-end",
        local.class,
      )}
      {...others}
    />
  );
}

type TitleProps<T extends ValidComponent = "h2"> = DialogPrimitive.DialogTitleProps<T> & {
  readonly class?: string | undefined;
};

function DialogTitle<T extends ValidComponent = "h2">(props: PolymorphicProps<T, TitleProps<T>>) {
  const [local, others] = splitProps(props as TitleProps, ["class"]);
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      class={cn("text-base leading-none font-medium", local.class)}
      {...others}
    />
  );
}

type DescriptionProps<T extends ValidComponent = "p"> =
  DialogPrimitive.DialogDescriptionProps<T> & {
    readonly class?: string | undefined;
  };

function DialogDescription<T extends ValidComponent = "p">(
  props: PolymorphicProps<T, DescriptionProps<T>>,
) {
  const [local, others] = splitProps(props as DescriptionProps, ["class"]);
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      class={cn(
        "text-sm text-muted-foreground *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground",
        local.class,
      )}
      {...others}
    />
  );
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogTitle,
  DialogTrigger,
};
