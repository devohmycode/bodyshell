# Slider

A value within a range, by steps: its label and its value over a track filled up to the thumb, one thumb per value (two make a range).

## Installing

```bash
npx create-bodyshell add slider                 # in a project made by create-bodyshell (solid)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/solid/slider.json   # in any solid-js 1.9.20 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/slider.tsx`
- the npm package `@kobalte/core` 0.13.15
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/MoreSections.tsx`, line 317:

```tsx
<Slider
  label={t().gallery.choices.volume}
  value={[volume()]}
  onChange={(values) => setVolume(values[0] ?? 0)}
  format={(value) => t().gallery.choices.percent(value)}
/>
<Slider
  label={t().gallery.choices.textSize}
  defaultValue={[16]}
  minValue={12}
  maxValue={24}
  step={2}
  format={(value) => t().gallery.choices.pixels(value)}
/>
<Slider
  label={t().gallery.choices.price}
  defaultValue={[20, 80]}
  maxValue={200}
  step={5}
  minStepsBetweenThumbs={2}
  format={(value) => t().gallery.choices.amount(value)}
/>
<Slider
  label={t().gallery.choices.brightness}
  defaultValue={[70]}
  disabled
  format={(value) => t().gallery.choices.percent(value)}
/>
```
