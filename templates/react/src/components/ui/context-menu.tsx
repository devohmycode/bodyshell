// A menu opened by right click, long press, Menu or Shift+F10. It supports
// submenus, checkboxes, radio groups and explanations for disabled actions.
import { ContextMenu as ContextMenuPrimitive } from "@base-ui/react/context-menu";
import { cn } from "cn";
import { CheckIcon, ChevronRightIcon, CircleIcon } from "lucide-react";
import { type ComponentProps, createContext, type MutableRefObject, useContext, useId, useRef } from "react";

type FinalFocus = ContextMenuPrimitive.Popup.Props["finalFocus"];

// Where focus goes when the menu closes. Base UI moves it only once the closing animation ends, so a
// dialog opened meanwhile would lose it: the root moves it as soon as the menu closes instead.
interface Return {
  trigger: HTMLElement | null;
  popup: HTMLElement | null;
  finalFocus: FinalFocus;
}
const ReturnContext = createContext<MutableRefObject<Return> | null>(null);

function ContextMenu({ onOpenChange, ...props }: ContextMenuPrimitive.Root.Props) {
  const back = useRef<Return>({ trigger: null, popup: null, finalFocus: undefined });
  return (
    <ReturnContext.Provider value={back}>
      <ContextMenuPrimitive.Root
        data-slot="context-menu"
        onOpenChange={(open, details) => {
          onOpenChange?.(open, details);
          if (!open) returnFocus(back.current);
        }}
        {...props}
      />
    </ReturnContext.Provider>
  );
}

function returnFocus({ trigger, popup, finalFocus }: Return) {
  // Leave focus alone when it already went somewhere else, such as a field the user clicked.
  const active = document.activeElement;
  if (active !== null && active !== document.body && !popup?.contains(active)) return;
  const chosen = typeof finalFocus === "function" ? finalFocus("keyboard") : finalFocus;
  if (chosen === false) return;
  const target = chosen === true || chosen == null ? trigger : "current" in chosen ? chosen.current : chosen;
  if (target instanceof HTMLElement && target.isConnected) target.focus({ preventScroll: true });
}

/** Use tabIndex={-1} when the area already contains focusable targets. */
function ContextMenuTrigger({ className, onKeyDown, onTouchEnd, ...props }: ContextMenuPrimitive.Trigger.Props) {
  const back = useContext(ReturnContext);
  return (
    <ContextMenuPrimitive.Trigger
      ref={(element: HTMLElement | null) => {
        if (back) back.current.trigger = element;
      }}
      data-slot="context-menu-trigger"
      tabIndex={0}
      className={cn("select-none focus-visible:outline-2 focus-visible:outline-ring", className)}
      onTouchEnd={(event) => {
        onTouchEnd?.(event);
        // The finger lifts after a long press opened the menu: no click for what lies under it, which would
        // run that row or close the menu as a press outside.
        if (event.currentTarget.hasAttribute("data-popup-open")) event.preventDefault();
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.defaultPrevented || event.nativeEvent.isComposing || event.altKey || event.ctrlKey || event.metaKey)
          return;
        if (event.key !== "ContextMenu" && !(event.key === "F10" && event.shiftKey)) return;
        event.preventDefault();
        if (event.repeat) return;
        // Use the focused descendant as the target and share the pointer opening path.
        const target = event.target as HTMLElement;
        const rect = target.getBoundingClientRect();
        target.dispatchEvent(
          new MouseEvent("contextmenu", {
            bubbles: true,
            cancelable: true,
            clientX: rect.left + rect.width / 2,
            clientY: rect.top + rect.height / 2,
          }),
        );
      }}
      {...props}
    />
  );
}

// Base UI positions fixed menus in viewport pixels. Cancel inherited CSS zoom
// for that coordinate system and restore it for the menu's text and controls.
function positionInViewport(element: HTMLDivElement | null) {
  if (!element) return;
  const zoom = element.parentElement?.currentCSSZoom || 1;
  if (zoom === 1) return;
  element.style.zoom = String(1 / zoom);
  element.style.setProperty("--context-menu-zoom", String(zoom));
}

function ContextMenuContent({ className, finalFocus, ...props }: ContextMenuPrimitive.Popup.Props) {
  const back = useContext(ReturnContext);
  // The top menu hands its focus target to the root; a submenu keeps Base UI's own behaviour.
  if (back) back.current.finalFocus = finalFocus;
  return (
    <ContextMenuPrimitive.Portal>
      <ContextMenuPrimitive.Positioner ref={positionInViewport} className="isolate z-50 outline-none">
        <ContextMenuPrimitive.Popup
          ref={(element: HTMLElement | null) => {
            if (back && element) back.current.popup = element;
          }}
          finalFocus={back ? false : finalFocus}
          data-slot="context-menu-content"
          className={cn(
            "z-50 [zoom:var(--context-menu-zoom,1)] max-h-[calc(var(--available-height)/var(--context-menu-zoom,1))] max-w-[min(20rem,(100vw-12px)/var(--context-menu-zoom,1))] min-w-[min(10rem,(100vw-12px)/var(--context-menu-zoom,1))] origin-(--transform-origin) overflow-y-auto rounded-lg bg-popover p-1 wrap-anywhere text-popover-foreground shadow-md ring-1 ring-foreground/10 motion-reduce:animate-none data-open:duration-200 data-open:ease-[cubic-bezier(.16,1,.3,1)] data-closed:duration-150 data-closed:ease-in data-closed:pointer-events-none outline-none data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
            className,
          )}
          {...props}
        />
      </ContextMenuPrimitive.Positioner>
    </ContextMenuPrimitive.Portal>
  );
}

const ITEM =
  "relative flex cursor-default items-center gap-1.5 rounded-md px-1.5 py-1 text-sm outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 data-highlighted:bg-accent data-highlighted:text-accent-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4";

/** An entry; `destructive` gives the red tone of those that destroy. */
function ContextMenuItem({
  className,
  variant = "default",
  disabledReason,
  ...props
}: ContextMenuPrimitive.Item.Props & {
  readonly variant?: "default" | "destructive";
  /** Visible explanation when the item is disabled. */
  readonly disabledReason?: string;
}) {
  const reasonId = useId();
  const reason = props.disabled && disabledReason;
  return (
    <>
      <ContextMenuPrimitive.Item
        data-slot="context-menu-item"
        data-variant={variant}
        aria-describedby={reason ? reasonId : undefined}
        className={cn(
          ITEM,
          reason && "text-muted-foreground data-disabled:opacity-100",
          variant === "destructive" &&
            "text-destructive data-highlighted:bg-destructive/10 data-highlighted:text-destructive",
          className,
        )}
        {...props}
      />
      {reason && (
        <span id={reasonId} data-slot="context-menu-reason" className="block px-1.5 pb-1 text-xs text-muted-foreground">
          {reason}
        </span>
      )}
    </>
  );
}

/** Place a trigger and another ContextMenuContent inside this submenu. */
function ContextMenuSubmenu(props: ContextMenuPrimitive.SubmenuRoot.Props) {
  return (
    <ReturnContext.Provider value={null}>
      <ContextMenuPrimitive.SubmenuRoot {...props} />
    </ReturnContext.Provider>
  );
}

function ContextMenuSubmenuTrigger({ className, children, ...props }: ContextMenuPrimitive.SubmenuTrigger.Props) {
  return (
    <ContextMenuPrimitive.SubmenuTrigger
      data-slot="context-menu-submenu-trigger"
      className={cn(ITEM, "data-popup-open:bg-accent data-popup-open:text-accent-foreground", className)}
      {...props}
    >
      {children}
      <ChevronRightIcon className="ms-auto rtl:rotate-180" />
    </ContextMenuPrimitive.SubmenuTrigger>
  );
}

function ContextMenuCheckboxItem({ className, children, ...props }: ContextMenuPrimitive.CheckboxItem.Props) {
  return (
    <ContextMenuPrimitive.CheckboxItem
      data-slot="context-menu-checkbox-item"
      className={cn(ITEM, className)}
      {...props}
    >
      {children}
      <ContextMenuPrimitive.CheckboxItemIndicator className="ms-auto">
        <CheckIcon />
      </ContextMenuPrimitive.CheckboxItemIndicator>
    </ContextMenuPrimitive.CheckboxItem>
  );
}

function ContextMenuRadioGroup(props: ContextMenuPrimitive.RadioGroup.Props) {
  return <ContextMenuPrimitive.RadioGroup data-slot="context-menu-radio-group" {...props} />;
}

function ContextMenuRadioItem({ className, children, ...props }: ContextMenuPrimitive.RadioItem.Props) {
  return (
    <ContextMenuPrimitive.RadioItem data-slot="context-menu-radio-item" className={cn(ITEM, className)} {...props}>
      {children}
      <ContextMenuPrimitive.RadioItemIndicator className="ms-auto">
        <CircleIcon className="size-2 fill-current" />
      </ContextMenuPrimitive.RadioItemIndicator>
    </ContextMenuPrimitive.RadioItem>
  );
}

function ContextMenuGroup({ ...props }: ContextMenuPrimitive.Group.Props) {
  return <ContextMenuPrimitive.Group data-slot="context-menu-group" {...props} />;
}

/** The label of a group; it goes inside its `ContextMenuGroup`. */
function ContextMenuLabel({ className, ...props }: ContextMenuPrimitive.GroupLabel.Props) {
  return (
    <ContextMenuPrimitive.GroupLabel
      data-slot="context-menu-label"
      className={cn("px-1.5 py-1 text-xs font-medium text-muted-foreground", className)}
      {...props}
    />
  );
}

function ContextMenuSeparator({ className, ...props }: ContextMenuPrimitive.Separator.Props) {
  return (
    <ContextMenuPrimitive.Separator
      data-slot="context-menu-separator"
      className={cn("-mx-1 my-1 h-px bg-border", className)}
      {...props}
    />
  );
}

/** The keys of an entry's shortcut, at the end of its row. */
function ContextMenuShortcut({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      data-slot="context-menu-shortcut"
      className={cn("ml-auto pl-4 text-xs tracking-widest text-muted-foreground", className)}
      {...props}
    />
  );
}

export {
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuSubmenu,
  ContextMenuSubmenuTrigger,
  ContextMenuTrigger,
};
