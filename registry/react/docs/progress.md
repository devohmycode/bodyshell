# Progress

How far something is: a bar, which runs from side to side while the end is unknown (`value` null), and a ring for a small place. After the progress marks of affectUI and beUI (MIT), the bar on Base UI.

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/progress`, or `npx create-bodyshell add progress` in a project made by create-bodyshell
- **Import:** `import { Progress, ProgressLabel, ProgressValue, ProgressRing } from "@/components/ui/bodyshell/progress"`

## Example

```tsx
<Progress value={share}>
  <div className="flex items-baseline justify-between">
    <ProgressLabel>{texts.download}</ProgressLabel>
    <ProgressValue />
  </div>
</Progress>
<Progress value={null} aria-label={texts.preparing} />
```

From [`templates/react/src/pages/gallery/MoreSections.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/MoreSections.tsx#L281), where it builds and runs; the names it uses without defining them come from that page.

## Progress

It takes the props of `ProgressPrimitive.Root.Props` (from `@base-ui/react/progress`).

## ProgressLabel

It takes the props of `ProgressPrimitive.Label.Props` (from `@base-ui/react/progress`).

## ProgressValue

It takes the props of `ProgressPrimitive.Value.Props` (from `@base-ui/react/progress`).

## ProgressRing

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `number \| null` | required |  |
| `size` | `number` | `16` |  |
| `strokeWidth` | `number` | `2` |  |
| `label` | `string` |  |  |
| `className` | `string` |  |  |
