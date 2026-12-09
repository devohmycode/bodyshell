# Glass checkbox

A checkbox under a cap of clear glass: the cap swells while pressed and lights where it was pressed, and the check draws itself in from its short arm to its tip. Space toggles it, square or round. Sizes and optics are the liquid-glass kit's (controls/glass: physics.ts, Checkbox.tsx).

- **Module:** `glass` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/glass-checkbox`, or `npx create-bodyshell add glass-checkbox` in a project made by create-bodyshell
- **Import:** `import { GlassCheckbox } from "@/components/ui/bodyshell/glass-checkbox"`
- **Brings along:** `glass-stage`

## Example

```tsx
<GlassStage className="flex h-[270px] flex-col items-center justify-center gap-4.5 rounded-lg border">
  <Backdrop>
    <div className="absolute top-6 right-[14%] h-12 w-24 rounded-full bg-chart-5" />
  </Backdrop>
  <GlassCheckbox className="w-55" defaultChecked label={texts.checkboxes.remember} />
  <GlassCheckbox className="w-55" shape="circle" label={texts.checkboxes.circle} />
  <GlassCheckbox className="w-55" defaultChecked color="var(--chart-5)" label={texts.checkboxes.copy} />
</GlassStage>
```

From [`templates/react/src/pages/gallery/GlassGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/GlassGallery.tsx#L1013), where it builds and runs; the names it uses without defining them come from that page.

## GlassCheckbox

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `checked` | `boolean` |  | Whether it is checked, when the page holds it. |
| `defaultChecked` | `boolean` | `false` | Whether it is checked at first, when the checkbox holds it. |
| `onCheckedChange` | `(checked: boolean) => void` |  |  |
| `color` | `string` | `"var(--primary)"` | The box's colour when checked: a theme token by default (`var(--primary)`). |
| `shape` | `"square" \| "circle"` | `"square"` |  |
| `label` | `ReactNode` |  | What it is for, shown beside it. |

It also takes the props of `Omit<ComponentProps<"button">, "role" | "onChange" | "children" | "color">` (from `react`).
