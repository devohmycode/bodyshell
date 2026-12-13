# Collapsible

A block that folds: a trigger and a panel whose height opens and shuts. After the Collapsible of beUI (MIT).

## Installing

```bash
npx create-bodyshell add collapsible                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/collapsible.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/collapsible.ts`
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/more-sections.ts`, line 450:

```ts
<div appCollapsible class="rounded-lg border">
  <button
    appCollapsibleTrigger
    class="group/trigger flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
  >
    {{ t().gallery.choices.advanced }}
    <svg
      [appIcon]="icons.chevron"
      class="size-4 text-muted-foreground transition-transform duration-200 group-data-expanded/trigger:rotate-180"
    ></svg>
  </button>
  <div appCollapsibleContent>
    <p class="border-t px-3 py-2 text-sm text-muted-foreground">
      {{ t().gallery.choices.advancedText }}
    </p>
  </div>
</div>
```
