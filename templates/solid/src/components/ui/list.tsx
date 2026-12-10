// A list of items to pick from, one or several, each with an optional icon,
// a line under it and a detail at its end; the selection shows in the
// theme's accent. On Kobalte's Listbox: the list is one stop for Tab, the
// arrow keys, Home, End and the first letters of an item move to it, and
// Enter or a double click opens it. With several, Shift extends the
// selection, Ctrl adds or removes an item, Ctrl+A takes them all.
import * as ListboxPrimitive from "@kobalte/core/listbox";
import type { PolymorphicProps } from "@kobalte/core/polymorphic";
import { cn } from "cn";
import { type JSX, onCleanup, onMount, Show, splitProps, type ValidComponent } from "solid-js";
import { Dynamic } from "solid-js/web";

export interface ListOption {
  readonly value: string;
  readonly label: string;
  readonly description?: string | undefined;
  /** A short text at the end of the item: a count, a size, a date. */
  readonly detail?: string | undefined;
  /** An icon before the label, such as one of lucide-solid. */
  readonly icon?:
    | ((props: { readonly class?: string; readonly "aria-hidden"?: "true" }) => JSX.Element)
    | undefined;
  readonly disabled?: boolean | undefined;
}

type ListProps<T extends ValidComponent = "ul"> = Omit<
  ListboxPrimitive.ListboxRootProps<ListOption, never, T>,
  "options" | "optionValue" | "optionTextValue" | "optionDisabled" | "renderItem" | "children"
> & {
  readonly options: ReadonlyArray<ListOption>;
  /** One item chosen at a time, or several. */
  readonly selectionMode?: "single" | "multiple";
  /** The item was opened, with Enter or a double click. */
  readonly onOpen?: (value: string) => void;
  readonly class?: string | undefined;
};

/** An item of the list, as Kobalte hands it over. */
type Node = Parameters<NonNullable<ListboxPrimitive.ListboxRootProps<ListOption>["renderItem"]>>[0];

function ListItem(props: {
  readonly node: Node;
  /** The selection follows the focus, even when typing moves it. */
  readonly follow: boolean;
  readonly onOpen: ((value: string) => void) | undefined;
}) {
  const listbox = ListboxPrimitive.useListboxContext();
  const option = () => props.node.rawValue;
  return (
    <ListboxPrimitive.Item
      item={props.node}
      data-slot="list-item"
      class="group/list-item flex cursor-default items-center gap-2.5 rounded-md px-2 py-1.5 outline-none select-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset data-disabled:pointer-events-none data-disabled:opacity-50 data-selected:bg-primary data-selected:text-primary-foreground"
      onFocus={() => {
        const selection = listbox.listState().selectionManager();
        if (props.follow && !selection.isSelected(props.node.key))
          selection.replaceSelection(props.node.key);
      }}
      onDblClick={() => props.onOpen?.(option().value)}
    >
      <Show when={option().icon}>
        {(icon) => (
          <Dynamic component={icon()} aria-hidden="true" class="size-4 shrink-0 opacity-80" />
        )}
      </Show>
      {/* On the accent, the line and the detail keep their full strength: dimmed, they would not read. */}
      <span class="grid min-w-0 flex-1 gap-0.5">
        <ListboxPrimitive.ItemLabel class="truncate">{option().label}</ListboxPrimitive.ItemLabel>
        <Show when={option().description}>
          {(description) => (
            <ListboxPrimitive.ItemDescription class="truncate text-xs opacity-75 group-data-selected/list-item:opacity-100">
              {description()}
            </ListboxPrimitive.ItemDescription>
          )}
        </Show>
      </span>
      <Show when={option().detail}>
        {(detail) => (
          <span class="shrink-0 text-xs tabular-nums opacity-75 group-data-selected/list-item:opacity-100">
            {detail()}
          </span>
        )}
      </Show>
    </ListboxPrimitive.Item>
  );
}

/**
 * A list: `value` holds the chosen items' values, `onChange` gives the new
 * ones. Name it with `aria-label` or `aria-labelledby`.
 */
function List<T extends ValidComponent = "ul">(props: PolymorphicProps<T, ListProps<T>>) {
  const [local, others] = splitProps(props as ListProps, [
    "options",
    "selectionMode",
    "onOpen",
    "class",
  ]);
  const several = () => local.selectionMode === "multiple";
  let list: HTMLElement | undefined;

  // Enter opens the item in focus and leaves the selection as it is: caught
  // here, before Kobalte's own handler would make that item the only one
  // chosen.
  const enter = (event: KeyboardEvent) => {
    if (event.key !== "Enter") return;
    const item = (event.target as HTMLElement).closest<HTMLElement>("[data-key]");
    const value = item?.dataset["key"];
    if (value === undefined) return;
    event.preventDefault();
    event.stopPropagation();
    local.onOpen?.(value);
  };
  onMount(() => list?.addEventListener("keydown", enter));
  onCleanup(() => list?.removeEventListener("keydown", enter));

  return (
    <ListboxPrimitive.Root<ListOption, never>
      ref={(element: HTMLElement) => {
        list = element;
      }}
      data-slot="list"
      options={[...local.options]}
      optionValue="value"
      optionTextValue="label"
      optionDisabled={(option) => option.disabled === true}
      selectionMode={several() ? "multiple" : "single"}
      // The selection follows the focus, as in a file manager: with several,
      // Ctrl moves without choosing and Ctrl+Space adds or removes an item.
      selectionBehavior="replace"
      selectOnFocus
      disallowEmptySelection={!several()}
      class={cn(
        "grid max-h-72 min-w-48 content-start gap-0.5 overflow-y-auto rounded-lg border bg-background p-1 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30",
        local.class,
      )}
      renderItem={(node) => <ListItem node={node} follow={!several()} onOpen={local.onOpen} />}
      {...others}
    />
  );
}

export { List };
