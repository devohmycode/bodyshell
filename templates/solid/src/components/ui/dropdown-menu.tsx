// A menu that drops from a button: items, check boxes and radio choices,
// groups under a label, separators and shortcuts. The highlight glides from
// item to item as the pointer or the arrow keys move. On Kobalte's
// DropdownMenu: arrows, Home, End, typing a letter and Escape work as in a
// system menu.
import * as DropdownMenuPrimitive from "@kobalte/core/dropdown-menu";
import type { PolymorphicProps } from "@kobalte/core/polymorphic";
import { cn } from "cn";
import CheckIcon from "lucide-solid/icons/check";
import CircleIcon from "lucide-solid/icons/circle";
import {
  createSignal,
  type JSX,
  onCleanup,
  onMount,
  splitProps,
  type ValidComponent,
} from "solid-js";

function DropdownMenu(props: DropdownMenuPrimitive.DropdownMenuRootProps) {
  return <DropdownMenuPrimitive.Root gutter={4} {...props} />;
}

const DropdownMenuTrigger = DropdownMenuPrimitive.Trigger;

/**
 * The highlight of a menu's active item, one shape that glides from item to
 * item as the pointer or the arrows move: it follows the item that holds the
 * focus, which Kobalte moves for both. It appears where it belongs, then
 * slides; under reduced motion it jumps.
 */
function Glide() {
  let glide: HTMLSpanElement | undefined;
  const [place, setPlace] = createSignal<{ readonly top: number; readonly height: number }>();
  const [moved, setMoved] = createSignal(false);
  onMount(() => {
    const popup = glide?.parentElement;
    if (popup === null || popup === undefined) return;
    let shown = false;
    const follow = (event: FocusEvent) => {
      const item = event.target;
      if (!(item instanceof HTMLElement) || item.parentElement === null) return;
      if (!item.matches('[data-slot^="dropdown-menu-"][role^="menuitem"]')) return;
      setMoved(shown);
      shown = true;
      setPlace({ top: item.offsetTop, height: item.offsetHeight });
    };
    const leave = (event: FocusEvent) => {
      if (!(event.relatedTarget instanceof Node) || !popup.contains(event.relatedTarget)) {
        shown = false;
        setMoved(false);
        setPlace(undefined);
      }
    };
    popup.addEventListener("focusin", follow);
    popup.addEventListener("focusout", leave);
    onCleanup(() => {
      popup.removeEventListener("focusin", follow);
      popup.removeEventListener("focusout", leave);
    });
  });
  return (
    <span
      ref={glide}
      aria-hidden="true"
      data-slot="dropdown-menu-glide"
      class={cn(
        "pointer-events-none absolute inset-x-1 top-0 -z-10 rounded-md bg-accent",
        moved() && "transition-[transform,height] duration-150 ease-out",
        place() === undefined && "invisible",
      )}
      style={(() => {
        const at = place();
        return at === undefined
          ? undefined
          : { height: `${at.height}px`, transform: `translateY(${at.top}px)` };
      })()}
    />
  );
}

type ContentProps<T extends ValidComponent = "div"> =
  DropdownMenuPrimitive.DropdownMenuContentProps<T> & {
    readonly class?: string | undefined;
    readonly children?: JSX.Element;
  };

function DropdownMenuContent<T extends ValidComponent = "div">(
  props: PolymorphicProps<T, ContentProps<T>>,
) {
  const [local, others] = splitProps(props as ContentProps, ["class", "children"]);
  return (
    <DropdownMenuPrimitive.Portal>
      <DropdownMenuPrimitive.Content
        data-slot="dropdown-menu-content"
        class={cn(
          "relative isolate z-50 max-h-(--kb-popper-content-available-height) min-w-32 origin-(--kb-menu-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-lg bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-foreground/10 duration-100 outline-none data-expanded:animate-in data-expanded:fade-in-0 data-expanded:zoom-in-95 data-closed:animate-out data-closed:overflow-hidden data-closed:fade-out-0 data-closed:zoom-out-95",
          local.class,
        )}
        {...others}
      >
        {local.children}
        <Glide />
      </DropdownMenuPrimitive.Content>
    </DropdownMenuPrimitive.Portal>
  );
}

const ITEM =
  "group/dropdown-menu-item relative flex cursor-default items-center gap-1.5 rounded-md px-1.5 py-1 text-sm outline-hidden select-none focus:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4";

type ItemProps<T extends ValidComponent = "div"> =
  DropdownMenuPrimitive.DropdownMenuItemProps<T> & {
    readonly class?: string | undefined;
  };

function DropdownMenuItem<T extends ValidComponent = "div">(
  props: PolymorphicProps<T, ItemProps<T>>,
) {
  const [local, others] = splitProps(props as ItemProps, ["class"]);
  return (
    <DropdownMenuPrimitive.Item
      data-slot="dropdown-menu-item"
      class={cn(ITEM, local.class)}
      {...others}
    />
  );
}

type CheckboxItemProps<T extends ValidComponent = "div"> =
  DropdownMenuPrimitive.DropdownMenuCheckboxItemProps<T> & {
    readonly class?: string | undefined;
    readonly children?: JSX.Element;
  };

function DropdownMenuCheckboxItem<T extends ValidComponent = "div">(
  props: PolymorphicProps<T, CheckboxItemProps<T>>,
) {
  const [local, others] = splitProps(props as CheckboxItemProps, ["class", "children"]);
  return (
    <DropdownMenuPrimitive.CheckboxItem
      data-slot="dropdown-menu-checkbox-item"
      class={cn(ITEM, "pr-8", local.class)}
      {...others}
    >
      {local.children}
      <span class="pointer-events-none absolute right-2 flex items-center">
        <DropdownMenuPrimitive.ItemIndicator>
          <CheckIcon class="size-4" />
        </DropdownMenuPrimitive.ItemIndicator>
      </span>
    </DropdownMenuPrimitive.CheckboxItem>
  );
}

const DropdownMenuRadioGroup = DropdownMenuPrimitive.RadioGroup;

type RadioItemProps<T extends ValidComponent = "div"> =
  DropdownMenuPrimitive.DropdownMenuRadioItemProps<T> & {
    readonly class?: string | undefined;
    readonly children?: JSX.Element;
  };

function DropdownMenuRadioItem<T extends ValidComponent = "div">(
  props: PolymorphicProps<T, RadioItemProps<T>>,
) {
  const [local, others] = splitProps(props as RadioItemProps, ["class", "children"]);
  return (
    <DropdownMenuPrimitive.RadioItem
      data-slot="dropdown-menu-radio-item"
      class={cn(ITEM, "pr-8", local.class)}
      {...others}
    >
      {local.children}
      <span class="pointer-events-none absolute right-2 flex items-center">
        <DropdownMenuPrimitive.ItemIndicator>
          <CircleIcon class="size-2 fill-current" />
        </DropdownMenuPrimitive.ItemIndicator>
      </span>
    </DropdownMenuPrimitive.RadioItem>
  );
}

const DropdownMenuGroup = DropdownMenuPrimitive.Group;

type LabelProps<T extends ValidComponent = "span"> =
  DropdownMenuPrimitive.DropdownMenuGroupLabelProps<T> & { readonly class?: string | undefined };

/** A group's title; it must stand inside its `DropdownMenuGroup`. */
function DropdownMenuLabel<T extends ValidComponent = "span">(
  props: PolymorphicProps<T, LabelProps<T>>,
) {
  const [local, others] = splitProps(props as LabelProps, ["class"]);
  return (
    <DropdownMenuPrimitive.GroupLabel
      data-slot="dropdown-menu-label"
      class={cn("block px-1.5 py-1 text-xs font-medium text-muted-foreground", local.class)}
      {...others}
    />
  );
}

type SeparatorProps<T extends ValidComponent = "hr"> =
  DropdownMenuPrimitive.DropdownMenuSeparatorProps<T> & { readonly class?: string | undefined };

function DropdownMenuSeparator<T extends ValidComponent = "hr">(
  props: PolymorphicProps<T, SeparatorProps<T>>,
) {
  const [local, others] = splitProps(props as SeparatorProps, ["class"]);
  return (
    <DropdownMenuPrimitive.Separator
      data-slot="dropdown-menu-separator"
      class={cn("-mx-1 my-1 h-px border-none bg-border", local.class)}
      {...others}
    />
  );
}

function DropdownMenuShortcut(props: JSX.HTMLAttributes<HTMLSpanElement>) {
  const [local, others] = splitProps(props, ["class"]);
  return (
    <span
      data-slot="dropdown-menu-shortcut"
      class={cn("ml-auto pl-4 text-xs tracking-widest text-muted-foreground", local.class)}
      {...others}
    />
  );
}

export {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
};
