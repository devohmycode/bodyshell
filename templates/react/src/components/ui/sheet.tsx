// A panel that slides over the page from the right, the left, the top or the
// bottom: a title, a close button, a line of description, the content and a
// footer. It shuts on Escape or a click outside. After the AppSheet of the
// Bodyshell Vue template, on Base UI.
import { Dialog as SheetPrimitive } from "@base-ui/react/dialog";
import { cn } from "cn";
import { XIcon } from "lucide-react";
import type { ComponentProps, CSSProperties } from "react";

function Sheet({ ...props }: SheetPrimitive.Root.Props) {
  return <SheetPrimitive.Root data-slot="sheet" {...props} />;
}

function SheetTrigger({ ...props }: SheetPrimitive.Trigger.Props) {
  return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />;
}

function SheetClose({ ...props }: SheetPrimitive.Close.Props) {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />;
}

const SIDES = {
  right:
    "inset-y-0 right-0 h-full w-(--sheet-size) max-w-[calc(100%-2rem)] border-l data-open:slide-in-from-right data-closed:slide-out-to-right",
  left: "inset-y-0 left-0 h-full w-(--sheet-size) max-w-[calc(100%-2rem)] border-r data-open:slide-in-from-left data-closed:slide-out-to-left",
  top: "inset-x-0 top-0 h-(--sheet-size) max-h-[calc(100%-2rem)] border-b data-open:slide-in-from-top data-closed:slide-out-to-top",
  bottom:
    "inset-x-0 bottom-0 h-(--sheet-size) max-h-[calc(100%-2rem)] border-t data-open:slide-in-from-bottom data-closed:slide-out-to-bottom",
} as const;

function SheetContent({
  side = "right",
  size = "380px",
  labels,
  className,
  children,
  ...props
}: SheetPrimitive.Popup.Props & {
  /** The edge of the window the panel slides from. */
  readonly side?: keyof typeof SIDES;
  /** Any CSS length: the width of a side panel, the height of a top or bottom one. */
  readonly size?: string;
  /** What the close button says to a screen reader. */
  readonly labels: { readonly close: string };
}) {
  return (
    <SheetPrimitive.Portal>
      <SheetPrimitive.Backdrop className="fixed inset-0 isolate z-50 bg-black/10 motion-reduce:animate-none data-open:duration-200 data-open:ease-[cubic-bezier(.16,1,.3,1)] data-closed:duration-150 data-closed:ease-in data-closed:pointer-events-none supports-backdrop-filter:backdrop-blur-xs data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0" />
      <SheetPrimitive.Popup
        data-slot="sheet-content"
        data-side={side}
        style={{ "--sheet-size": size } as CSSProperties}
        className={cn(
          "fixed z-50 flex flex-col gap-4 overflow-y-auto bg-popover p-4 text-sm text-popover-foreground shadow-lg outline-none motion-reduce:animate-none data-open:duration-200 data-open:ease-[cubic-bezier(.16,1,.3,1)] data-closed:duration-150 data-closed:ease-in data-closed:pointer-events-none data-open:animate-in data-closed:animate-out",
          SIDES[side],
          className,
        )}
        {...props}
      >
        {children}
        <SheetPrimitive.Close className="absolute top-3 right-3 grid size-7 place-items-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
          <XIcon className="size-4" />
          <span className="sr-only">{labels.close}</span>
        </SheetPrimitive.Close>
      </SheetPrimitive.Popup>
    </SheetPrimitive.Portal>
  );
}

function SheetHeader({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="sheet-header" className={cn("grid gap-1 pr-8", className)} {...props} />;
}

function SheetTitle({ className, ...props }: SheetPrimitive.Title.Props) {
  return <SheetPrimitive.Title data-slot="sheet-title" className={cn("text-base font-medium", className)} {...props} />;
}

function SheetDescription({ className, ...props }: SheetPrimitive.Description.Props) {
  return (
    <SheetPrimitive.Description
      data-slot="sheet-description"
      className={cn("text-muted-foreground", className)}
      {...props}
    />
  );
}

function SheetFooter({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-footer"
      className={cn("mt-auto flex flex-col-reverse gap-2 sm:flex-row sm:justify-end", className)}
      {...props}
    />
  );
}

export { Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger };
