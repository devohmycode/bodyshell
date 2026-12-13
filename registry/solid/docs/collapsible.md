# Collapsible

A block that folds: a trigger and a panel whose height opens and shuts. After the Collapsible of beUI (MIT), on Kobalte's Collapsible: the trigger is a button, Enter and Space fold it.

## Installing

```bash
npx create-bodyshell add collapsible                 # in a project made by create-bodyshell (solid)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/solid/collapsible.json   # in any solid-js 1.9.20 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/collapsible.tsx`
- the npm package `@kobalte/core` 0.13.15
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/MoreSections.tsx`, line 416:

```tsx
<Collapsible class="rounded-lg border">
  <CollapsibleTrigger class="group/trigger flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
    {t().gallery.choices.advanced}
    <ChevronDownIcon
      aria-hidden="true"
      class="size-4 text-muted-foreground transition-transform duration-200 group-data-expanded/trigger:rotate-180"
    />
  </CollapsibleTrigger>
  <CollapsibleContent>
    <p class="border-t px-3 py-2 text-sm text-muted-foreground">
      {t().gallery.choices.advancedText}
    </p>
  </CollapsibleContent>
</Collapsible>
```
