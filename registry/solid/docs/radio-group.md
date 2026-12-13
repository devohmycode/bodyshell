# Radio group

One choice among a few, all in sight: a label over radio buttons, each with a line under it if need be, in a column or in a row, then a hint and what is wrong with the answer.

## Installing

```bash
npx create-bodyshell add radio-group                 # in a project made by create-bodyshell (solid)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/solid/radio-group.json   # in any solid-js 1.9.20 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/radio-group.tsx`
- the npm package `@kobalte/core` 0.13.15
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/MoreSections.tsx`, line 294:

```tsx
<RadioGroup
  label={t().gallery.choices.delivery}
  value={delivery()}
  onChange={setDelivery}
  options={DELIVERIES.map((id) => ({
    value: id,
    label: t().gallery.choices.deliveries[id],
    description: t().gallery.choices.deliveryHints[id],
    disabled: id === "pickup",
  }))}
/>
<RadioGroup
  label={t().gallery.choices.size}
  orientation="horizontal"
  onChange={setSize}
  options={SIZES.map((id) => ({ value: id, label: t().gallery.choices.sizes[id] }))}
  error={size() === undefined ? t().gallery.choices.sizeMissing : undefined}
/>
```
