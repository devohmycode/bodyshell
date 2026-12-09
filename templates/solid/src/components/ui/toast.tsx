// Notifications that go away by themselves after a few seconds: information,
// success, a warning or an error, with an icon, a title, a text and an
// action if need be. They stay while the pointer or the focus is on them,
// never take the focus, are announced by a screen reader (an error at once)
// and are reached from the keyboard with Alt+T; closing the one in focus
// gives the focus back.
// `notify` shows one from anywhere in the app; `Toaster`, placed once, draws
// them at the bottom right of the window. On Kobalte's Toast.
import * as ToastPrimitive from "@kobalte/core/toast";
import CircleCheckIcon from "lucide-solid/icons/circle-check";
import CircleAlertIcon from "lucide-solid/icons/circle-exclamation-point";
import InfoIcon from "lucide-solid/icons/info";
import TriangleAlertIcon from "lucide-solid/icons/triangle-exclamation-point";
import XIcon from "lucide-solid/icons/x";
import { cn } from "cn";
import { createRenderEffect, createSignal, Show } from "solid-js";
import { Dynamic, Portal } from "solid-js/web";

import { buttonVariants } from "./button.tsx";

export type ToastTone = "info" | "success" | "warning" | "error";

export interface ToastLabels {
  /** Names the button that closes a notification. */
  readonly close: string;
  /** Names the notifications' region, with the keys that reach it ("alt+T"). */
  readonly region: (hotkey: string) => string;
}

export interface Notice {
  readonly title: string;
  readonly description?: string | undefined;
  readonly tone?: ToastTone | undefined;
  /** A button in the notification, such as "Undo"; using it closes the notification. */
  readonly action?: { readonly label: string; readonly run: () => void } | undefined;
  /** How long it stays, in milliseconds; the `Toaster`'s duration otherwise. */
  readonly duration?: number | undefined;
  /** Stays until it is closed. */
  readonly persistent?: boolean | undefined;
}

const ICONS = {
  info: InfoIcon,
  success: CircleCheckIcon,
  warning: TriangleAlertIcon,
  error: CircleAlertIcon,
} as const;
const TONES = {
  info: "text-primary",
  success: "text-success",
  warning: "text-warning",
  error: "text-destructive",
} as const;

// What the notifications say, given by the Toaster in the language in use.
const [labels, setLabels] = createSignal<ToastLabels>();

// Where the focus was before it came to the notifications, to give it back
// when the notification that holds it closes.
let returnTo: HTMLElement | undefined;

/** Shows a notification; returns its id, for `dismiss`. */
export function notify(notice: Notice): number {
  return ToastPrimitive.toaster.show((props) => (
    <Notification id={props.toastId} notice={notice} />
  ));
}

/** Closes a notification before its time. */
export function dismiss(id: number): void {
  ToastPrimitive.toaster.dismiss(id);
}

function Notification(props: { readonly id: number; readonly notice: Notice }) {
  const tone = () => props.notice.tone ?? "info";
  let root: HTMLLIElement | undefined;
  const giveBack = () => {
    if (root?.contains(document.activeElement) === true) returnTo?.focus();
  };
  return (
    <ToastPrimitive.Root
      ref={(element: HTMLLIElement) => {
        root = element;
      }}
      toastId={props.id}
      onEscapeKeyDown={giveBack}
      priority={tone() === "error" ? "high" : "low"}
      {...(props.notice.duration === undefined ? {} : { duration: props.notice.duration })}
      persistent={props.notice.persistent === true}
      data-slot="toast"
      data-tone={tone()}
      class="relative flex w-full items-start gap-2.5 rounded-lg bg-popover p-3 text-popover-foreground shadow-lg ring-1 ring-foreground/10 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 data-closed:animate-out data-closed:fade-out-0 data-closed:slide-out-to-right-4 data-opened:animate-in data-opened:fade-in-0 data-opened:slide-in-from-bottom-2 data-[swipe=cancel]:translate-x-0 data-[swipe=cancel]:transition-transform data-[swipe=end]:animate-out data-[swipe=end]:fade-out-0 data-[swipe=move]:translate-x-(--kb-toast-swipe-move-x)"
    >
      <Dynamic
        component={ICONS[tone()]}
        aria-hidden="true"
        class={cn("mt-0.5 size-4 shrink-0", TONES[tone()])}
      />
      <div class="grid min-w-0 flex-1 gap-0.5">
        <ToastPrimitive.Title class="text-sm font-medium wrap-anywhere">
          {props.notice.title}
        </ToastPrimitive.Title>
        <Show when={props.notice.description}>
          {(description) => (
            <ToastPrimitive.Description class="text-xs wrap-anywhere text-muted-foreground">
              {description()}
            </ToastPrimitive.Description>
          )}
        </Show>
        <Show when={props.notice.action}>
          {(action) => (
            <button
              type="button"
              class={cn(buttonVariants({ variant: "outline", size: "xs" }), "mt-1.5 w-fit")}
              onClick={() => {
                action().run();
                giveBack();
                dismiss(props.id);
              }}
            >
              {action().label}
            </button>
          )}
        </Show>
      </div>
      <ToastPrimitive.CloseButton
        onClick={giveBack}
        aria-label={labels()?.close ?? ""}
        class="grid size-5 shrink-0 place-items-center rounded text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <XIcon aria-hidden="true" class="size-3.5" />
      </ToastPrimitive.CloseButton>
    </ToastPrimitive.Root>
  );
}

/** Draws the notifications; place it once, at the root of the app. */
function Toaster(props: {
  readonly labels: ToastLabels;
  /** How long a notification stays, in milliseconds. */
  readonly duration?: number;
}) {
  createRenderEffect(() => setLabels(props.labels));
  return (
    <Portal>
      <ToastPrimitive.Region
        onFocusIn={(event: FocusEvent & { currentTarget: HTMLElement }) => {
          const from = event.relatedTarget;
          if (from instanceof HTMLElement && !event.currentTarget.contains(from)) returnTo = from;
        }}
        duration={props.duration ?? 5000}
        limit={4}
        translations={{ notifications: (hotkey) => props.labels.region(hotkey) }}
      >
        <ToastPrimitive.List
          data-slot="toaster"
          class="fixed right-4 bottom-4 z-60 flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-2 outline-none"
        />
      </ToastPrimitive.Region>
    </Portal>
  );
}

export { Toaster };
