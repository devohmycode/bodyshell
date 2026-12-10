// The short notices that appear over the page to say something happened:
// information, success, a warning or an error, each with an icon, an optional
// action and a close button. They stack, slide in and vanish after a few
// seconds, unless the pointer rests on them. `notify` shows one from
// anywhere in the app; `ToastHost`, placed once, draws them. After the
// ToastHost of the Bodyshell Vue template, on Base UI.
import { Toast } from "@base-ui/react/toast";
import { cn } from "cn";
import { CircleAlertIcon, CircleCheckIcon, InfoIcon, TriangleAlertIcon, XIcon } from "lucide-react";

export type ToastTone = "info" | "success" | "warning" | "danger";

/** A button in a notice, such as "Undo". */
export interface ToastAction {
  readonly label: string;
  readonly onClick: () => void;
}

export interface ToastLabels {
  /** Names the button that closes a notice. */
  readonly close: string;
}

// One manager for the whole app, so that any module can show a notice.
const manager = Toast.createToastManager();

/** Shows a notice, which closes by itself after `durationMs` (0 keeps it); returns its id. */
export function notify(text: string, tone: ToastTone = "info", durationMs = 4000, action?: ToastAction): string {
  return manager.add({
    title: text,
    type: tone,
    timeout: durationMs,
    ...(action === undefined ? {} : { actionProps: { children: action.label, onClick: action.onClick } }),
  });
}

/** Closes a notice, or every notice without an id. */
export function dismiss(id?: string): void {
  manager.close(id);
}

const ICONS = {
  info: InfoIcon,
  success: CircleCheckIcon,
  warning: TriangleAlertIcon,
  danger: CircleAlertIcon,
} as const;
const TONES = {
  info: "text-primary",
  success: "text-success",
  warning: "text-warning",
  danger: "text-destructive",
} as const;
const isTone = (type: string | undefined): type is ToastTone => type !== undefined && Object.hasOwn(ICONS, type);

function Toasts({ labels }: { readonly labels: ToastLabels }) {
  const { toasts } = Toast.useToastManager();
  return toasts.map((toast) => {
    const tone: ToastTone = isTone(toast.type) ? toast.type : "info";
    const Icon = ICONS[tone];
    return (
      <Toast.Root
        key={toast.id}
        toast={toast}
        className="rounded-lg bg-popover p-3 text-popover-foreground shadow-lg ring-1 ring-foreground/10 transition-[opacity,translate] duration-200 ease-out data-ending-style:translate-x-4 data-ending-style:opacity-0 data-starting-style:translate-y-2 data-starting-style:opacity-0"
      >
        <Toast.Content className="flex items-start gap-2.5">
          <Icon aria-hidden className={cn("mt-0.5 size-4 shrink-0", TONES[tone])} />
          <Toast.Title className="flex-1 text-sm wrap-anywhere" />
          <Toast.Action className="-my-0.5 shrink-0 rounded-md px-1.5 py-0.5 text-sm font-medium text-primary outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50" />
          <Toast.Close
            aria-label={labels.close}
            className="grid size-5 shrink-0 place-items-center rounded text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <XIcon className="size-3.5" />
          </Toast.Close>
        </Toast.Content>
      </Toast.Root>
    );
  });
}

/** Draws the notices; place it once, at the root of the app. */
function ToastHost({ labels }: { readonly labels: ToastLabels }) {
  return (
    <Toast.Provider toastManager={manager}>
      <Toast.Portal>
        <Toast.Viewport
          data-slot="toast-host"
          className="fixed right-4 bottom-4 z-60 flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-2 outline-none"
        >
          <Toasts labels={labels} />
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  );
}

export { ToastHost };
