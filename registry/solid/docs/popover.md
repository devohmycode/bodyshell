# Popover

A floating card that opens beside its trigger, for more than a hint: a short form, details or a list. On Kobalte's Popover: the focus moves into it, Escape or a click outside closes it.

## Installing

```bash
npx create-bodyshell add popover                 # in a project made by create-bodyshell (solid)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/solid/popover.json   # in any solid-js 1.9.20 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/popover.tsx`
- the npm package `@kobalte/core` 0.13.15
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/InterfaceSections.tsx`, line 432:

```tsx
<Popover placement="bottom-start">
  <PopoverTrigger class={buttonVariants({ variant: "outline" })}>
    {t().gallery.overlays.openPopover}
  </PopoverTrigger>
  <PopoverContent>
    <PopoverTitle class="font-medium">{t().gallery.overlays.share}</PopoverTitle>
    <PopoverDescription class="text-muted-foreground">
      {t().gallery.overlays.shareText}
    </PopoverDescription>
    <Input
      readOnly
      value={t().gallery.overlays.shareAddress}
      aria-label={t().gallery.overlays.shareLink}
    />
  </PopoverContent>
</Popover>
```
