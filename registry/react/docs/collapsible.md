# Collapsible

A block that folds: a trigger and a panel whose height opens and shuts. The conversation components fold their details with it. After the Collapsible of beUI (MIT), on Base UI.

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/collapsible`, or `npx create-bodyshell add collapsible` in a project made by create-bodyshell
- **Import:** `import { Collapsible, CollapsibleTrigger, CollapsibleContent } from "@/components/ui/bodyshell/collapsible"`

## Example

```tsx
<Collapsible className="rounded-lg border">
  <CollapsibleTrigger className="group/trigger flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
    Advanced options
    <ChevronDownIcon
      aria-hidden
      className="size-4 text-muted-foreground transition-transform duration-200 group-data-panel-open/trigger:rotate-180"
    />
  </CollapsibleTrigger>
  <CollapsibleContent>
    <p className="border-t px-3 py-2 text-sm text-muted-foreground">
      The block opens and closes in height, without a jump. Under “reduce
      motion”, it changes state at once.
    </p>
  </CollapsibleContent>
</Collapsible>
```

From [`templates/react/src/pages/gallery/MoreSections.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/MoreSections.tsx#L331), where it builds and runs; the names it uses without defining them come from that page.

## Collapsible

It takes the props of `CollapsiblePrimitive.Root.Props` (from `@base-ui/react/collapsible`).

## CollapsibleTrigger

It takes the props of `CollapsiblePrimitive.Trigger.Props` (from `@base-ui/react/collapsible`).

## CollapsibleContent

It takes the props of `CollapsiblePrimitive.Panel.Props` (from `@base-ui/react/collapsible`).
