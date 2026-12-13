# Switch

A switch for a setting that applies at once, with its label before it. After the Switch of affectUI (MIT), on Kobalte's Switch: Space turns it, a click on its label too.

## Installing

```bash
npx create-bodyshell add switch                 # in a project made by create-bodyshell (solid)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/solid/switch.json   # in any solid-js 1.9.20 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/switch.tsx`
- the npm package `@kobalte/core` 0.13.15
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/MoreSections.tsx`, line 256:

```tsx
<Switch class="justify-between" checked={sounds()} onChange={setSounds}>
  {t().gallery.choices.sounds}
</Switch>
```
