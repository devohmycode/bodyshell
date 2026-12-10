# Glass slider

A slider whose thumb is liquid glass: a small pill at rest that opens into a wide lens while held and stretches as it moves. Drag it, click the track to jump, or use the arrow keys (a native range input). Sizes and optics are the liquid-glass kit's (controls/glass: physics.ts, RangeSlider.tsx).

- **Module:** `glass` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/glass-slider`, or `npx create-bodyshell add glass-slider` in a project made by create-bodyshell
- **Import:** `import { GlassSlider } from "@/components/ui/bodyshell/glass-slider"`
- **Brings along:** `glass-stage`

## Example

```tsx
<GlassStage className="flex h-[270px] flex-col items-center justify-center gap-4.5 rounded-lg border">
  <Backdrop>
    <div className="absolute top-8 left-[10%] size-14 rotate-12 rounded-xl bg-chart-4" />
  </Backdrop>
  <GlassSlider
    label={texts.sliders.brightness}
    value={brightness}
    onValueChange={setBrightness}
    start={<Moon aria-hidden="true" />}
    end={<Sun aria-hidden="true" />}
  />
  <GlassSlider label={texts.sliders.volume} defaultValue={60} color="var(--chart-2)" />
</GlassStage>
```

From [`templates/react/src/pages/gallery/GlassGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/GlassGallery.tsx#L1026), where it builds and runs; the names it uses without defining them come from that page.

## GlassSlider

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `ReactNode` | required | What the slider sets, shown over it. |
| `value` | `number` |  | The value, when the page holds it. |
| `defaultValue` | `number` |  | The value at first, when the slider holds it. |
| `onValueChange` | `(value: number) => void` |  |  |
| `min` | `number` | `0` |  |
| `max` | `number` | `100` |  |
| `step` | `number` | `1` |  |
| `color` | `string` | `"var(--primary)"` | The filled part's colour: a theme token by default (`var(--primary)`). |
| `start` | `ReactNode` |  | An icon before the track. |
| `end` | `ReactNode` |  | An icon after the track. |
| `id` | `string` |  |  |
| `className` | `string` |  |  |
| `disabled` | `boolean` |  |  |
| `aria-describedby` | `ComponentProps<"input">["aria-describedby"]` |  |  |
