// Tabs over panels, with a marker that slides to the chosen one: a line
// under it, or a fill behind it. After the Tabs of beUI (MIT), on Kobalte's
// Tabs: the arrow keys move from tab to tab and show each one.
import type { PolymorphicProps } from "@kobalte/core/polymorphic";
import * as TabsPrimitive from "@kobalte/core/tabs";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";
import { type JSX, splitProps, type ValidComponent } from "solid-js";

type TabsProps<T extends ValidComponent = "div"> = TabsPrimitive.TabsRootProps<T> & {
  readonly class?: string | undefined;
};

function Tabs<T extends ValidComponent = "div">(props: PolymorphicProps<T, TabsProps<T>>) {
  const [local, others] = splitProps(props as TabsProps, ["class"]);
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      class={cn("flex flex-col gap-3", local.class)}
      {...others}
    />
  );
}

const listVariants = cva("group/tabs-list relative isolate flex w-fit max-w-full items-center", {
  variants: {
    variant: {
      line: "gap-4 border-b",
      pill: "gap-0.5 rounded-lg bg-muted p-0.5",
    },
  },
  defaultVariants: { variant: "line" },
});

type ListProps<T extends ValidComponent = "div"> = TabsPrimitive.TabsListProps<T> &
  VariantProps<typeof listVariants> & {
    readonly class?: string | undefined;
    readonly children?: JSX.Element;
  };

function TabsList<T extends ValidComponent = "div">(props: PolymorphicProps<T, ListProps<T>>) {
  const [local, others] = splitProps(props as ListProps, ["class", "variant", "children"]);
  const variant = () => local.variant ?? "line";
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      data-variant={variant()}
      class={cn(listVariants({ variant: variant() }), local.class)}
      {...others}
    >
      {local.children}
      <TabsPrimitive.Indicator
        data-slot="tabs-indicator"
        class={cn(
          "absolute left-0 -z-10 transition-[transform,width] duration-200 ease-out",
          variant() === "line"
            ? "-bottom-px h-0.5 rounded-full bg-primary"
            : "top-0.5 bottom-0.5 rounded-md bg-background shadow-sm ring-1 ring-foreground/5 dark:bg-input/60",
        )}
      />
    </TabsPrimitive.List>
  );
}

type TabProps<T extends ValidComponent = "button"> = TabsPrimitive.TabsTriggerProps<T> & {
  readonly class?: string | undefined;
};

function TabsTab<T extends ValidComponent = "button">(props: PolymorphicProps<T, TabProps<T>>) {
  const [local, others] = splitProps(props as TabProps, ["class"]);
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-tab"
      class={cn(
        "inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-md text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors outline-none select-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 data-disabled:pointer-events-none data-disabled:opacity-50 data-selected:text-foreground group-data-[variant=line]/tabs-list:px-0.5 group-data-[variant=pill]/tabs-list:h-7 group-data-[variant=pill]/tabs-list:px-2.5 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        local.class,
      )}
      {...others}
    />
  );
}

type PanelProps<T extends ValidComponent = "div"> = TabsPrimitive.TabsContentProps<T> & {
  readonly class?: string | undefined;
};

function TabsPanel<T extends ValidComponent = "div">(props: PolymorphicProps<T, PanelProps<T>>) {
  const [local, others] = splitProps(props as PanelProps, ["class"]);
  return (
    <TabsPrimitive.Content
      data-slot="tabs-panel"
      class={cn("outline-none focus-visible:ring-3 focus-visible:ring-ring/50", local.class)}
      {...others}
    />
  );
}

export { Tabs, TabsList, TabsPanel, TabsTab };
