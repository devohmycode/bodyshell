// Tabs over panels, with a marker that slides to the chosen one: a line
// under it, or a fill behind it. After the Tabs of beUI (MIT), on Base UI.
import { Tabs as TabsPrimitive } from "@base-ui/react/tabs";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";

function Tabs({ className, ...props }: TabsPrimitive.Root.Props) {
  return <TabsPrimitive.Root data-slot="tabs" className={cn("flex flex-col gap-3", className)} {...props} />;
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

function TabsList({
  className,
  variant = "line",
  // An arrow key shows the tab it lands on: the panels are already there.
  activateOnFocus = true,
  children,
  ...props
}: TabsPrimitive.List.Props & VariantProps<typeof listVariants>) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      data-variant={variant}
      activateOnFocus={activateOnFocus}
      className={cn(listVariants({ variant }), className)}
      {...props}
    >
      {children}
      <TabsPrimitive.Indicator
        data-slot="tabs-indicator"
        className={cn(
          "absolute left-0 -z-10 w-(--active-tab-width) translate-x-(--active-tab-left) motion-safe:transition-[translate,width] motion-safe:duration-200 motion-safe:ease-out",
          variant === "line"
            ? "-bottom-px h-0.5 rounded-full bg-primary"
            : "top-1/2 h-(--active-tab-height) -translate-y-1/2 rounded-md bg-background shadow-sm ring-1 ring-foreground/5 dark:bg-foreground/7",
        )}
      />
    </TabsPrimitive.List>
  );
}

function TabsTab({ className, ...props }: TabsPrimitive.Tab.Props) {
  return (
    <TabsPrimitive.Tab
      data-slot="tabs-tab"
      className={cn(
        "inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-md text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors outline-none select-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 data-active:text-foreground forced-colors:data-active:underline data-disabled:pointer-events-none data-disabled:opacity-50 group-data-[variant=line]/tabs-list:px-0.5 group-data-[variant=pill]/tabs-list:h-7 group-data-[variant=pill]/tabs-list:px-2.5 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      {...props}
    />
  );
}

function TabsPanel({ className, ...props }: TabsPrimitive.Panel.Props) {
  return (
    <TabsPrimitive.Panel
      data-slot="tabs-panel"
      className={cn("outline-none focus-visible:ring-3 focus-visible:ring-ring/50", className)}
      {...props}
    />
  );
}

export { Tabs, TabsList, TabsPanel, TabsTab };
