# Glass switch

A switch whose knob is liquid glass: a pill at rest that swells into a clear lens while it crosses the track, then frosts back over where it lands. Tap it, drag it or flick it; Space and Enter toggle it. Sizes and optics are the liquid-glass kit's (controls/glass: physics.ts, Switch.tsx).

- **Module:** `glass` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/glass-switch`, or `npx create-bodyshell add glass-switch` in a project made by create-bodyshell
- **Import:** `import { GlassSwitch } from "@/components/ui/bodyshell/glass-switch"`
- **Brings along:** `glass-stage`

## Example

```tsx
<GlassStage className="flex h-[270px] flex-col items-center justify-center gap-4.5 rounded-lg border">
  <Backdrop>
    <div className="absolute bottom-6 left-[12%] size-16 rounded-full bg-chart-3" />
  </Backdrop>
  <GlassSwitch
    className="w-55"
    defaultChecked
    label={texts.switches.notifications}
    description={texts.switches.banners}
  />
  <GlassSwitch className="w-55" color="var(--chart-3)" label={texts.switches.wifi} />
  <GlassSwitch className="w-55" defaultChecked color="var(--chart-4)" label={texts.switches.lowPower} />
</GlassStage>
```

From [`templates/react/src/pages/gallery/GlassGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/GlassGallery.tsx#L995), where it builds and runs; the names it uses without defining them come from that page.

## GlassSwitch

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `checked` | `boolean` |  | Whether it is on, when the page holds it. |
| `defaultChecked` | `boolean` | `false` | Whether it is on at first, when the switch holds it. |
| `onCheckedChange` | `(checked: boolean) => void` |  |  |
| `color` | `string` | `"var(--primary)"` | The track's colour when on: a theme token by default (`var(--primary)`). |
| `label` | `ReactNode` |  | The setting's name, shown beside the switch. |
| `description` | `ReactNode` |  | A line under the label. |

It also takes the props of `Omit<ComponentProps<"button">, "role" | "onChange" | "children" | "color">` (from `react`).
