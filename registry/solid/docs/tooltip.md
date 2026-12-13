# Tooltip

A short hint beside what the pointer or the focus is on. After the Tooltip of affectUI and of beUI (MIT), on Kobalte's Tooltip: it opens on hover and on keyboard focus, and Escape closes it.

## Installing

```bash
npx create-bodyshell add tooltip                 # in a project made by create-bodyshell (solid)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/solid/tooltip.json   # in any solid-js 1.9.20 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/tooltip.tsx`
- the npm package `@kobalte/core` 0.13.15
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/MoreSections.tsx`, line 266:

```tsx
<Tooltip>
  <TooltipTrigger class={buttonVariants({ variant: "outline", size: "sm" })}>
    {t().gallery.choices.hover}
  </TooltipTrigger>
  <TooltipContent>{t().gallery.choices.hoverHint}</TooltipContent>
</Tooltip>
<Tooltip placement="right">
  <TooltipTrigger
    class={buttonVariants({ variant: "outline", size: "icon-sm" })}
    aria-label={t().gallery.choices.new}
  >
    <PlusIcon aria-hidden="true" />
  </TooltipTrigger>
  <TooltipContent>
    {t().gallery.choices.new}
    <Kbd class="border-background/30 bg-background/15 text-background">
      {t().gallery.choices.newShortcut}
    </Kbd>
  </TooltipContent>
</Tooltip>
```
