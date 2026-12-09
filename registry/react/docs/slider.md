# Slider

A slider to pick a number between two bounds, by steps: a track filled up to the thumb, moved by pointer or arrow keys. After the SliderControl of the Bodyshell Vue template, on Base UI.

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/slider`, or `npx create-bodyshell add slider` in a project made by create-bodyshell
- **Import:** `import { Slider } from "@/components/ui/bodyshell/slider"`

## Example

```tsx
<div className="grid gap-1.5">
  <Caption>{texts.volume(volume)}</Caption>
  <Slider label={texts.volumeLabel} value={volume} onValueChange={setVolume} min={0} max={100} step={1} />
</div>
```

From [`templates/react/src/pages/gallery/ControlsMore.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/ControlsMore.tsx#L154), where it builds and runs; the names it uses without defining them come from that page.

## Slider

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `number` | required |  |
| `onValueChange` | `(value: number) => void` | required |  |
| `min` | `number` | required |  |
| `max` | `number` | required |  |
| `step` | `number` | required |  |
| `label` | `string` | required | Names the slider for a screen reader. |
| `disabled` | `boolean` | `false` |  |
| `className` | `string` |  |  |
