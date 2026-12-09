# Glass badge

A small glass badge whose word flows through the lens, looping leftwards with a dot between each pass. It lies in what the stage shows (not over it): under its glass, the badge colour over the picture, then the word. Pointing at its parent speeds the word up. Values from the liquid-glass kit (glass-badge.tsx).

- **Module:** `glass` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/glass-badge`, or `npx create-bodyshell add glass-badge` in a project made by create-bodyshell
- **Import:** `import { GlassBadge } from "@/components/ui/bodyshell/glass-badge"`
- **Brings along:** `glass-stage`

## Example

```tsx
<GlassStage className="h-[270px] rounded-lg border">
  <Backdrop />
  <div className="absolute top-6 left-1/2 w-[min(280px,86%)] -translate-x-1/2 rounded-3xl border bg-card px-5 py-4 text-card-foreground">
    <p className="text-[22px] font-bold tracking-tight">{texts.badge.month}</p>
    <p className="mt-1.5 text-sm leading-snug text-muted-foreground">{texts.badge.news}</p>
    <GlassBadge
      text={texts.badge.fresh}
      color="var(--destructive)"
      ink="var(--background)"
      className="absolute -top-2.5 -right-2.5"
    />
  </div>
  <div className="absolute bottom-6 left-1/2 flex -translate-x-1/2 gap-7.5">
    <div className="relative size-16 rounded-[20px] bg-chart-4">
      <GlassBadge
        text={texts.badge.beta}
        color="var(--foreground)"
        ink="var(--background)"
        dot="var(--chart-4)"
        className="absolute -top-2 -right-3"
      />
    </div>
    <div className="relative size-16 rounded-[20px] bg-chart-5">
      <GlassBadge
        text={texts.badge.live}
        color="var(--background)"
        ink="var(--foreground)"
        dot="var(--chart-5)"
        className="absolute -top-2 -right-3"
      />
    </div>
    <div className="relative size-16 rounded-[20px] bg-chart-1">
      <GlassBadge text={texts.badge.pro} className="absolute -top-2 -right-3" />
    </div>
  </div>
</GlassStage>
```

From [`templates/react/src/pages/gallery/GlassGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/GlassGallery.tsx#L1047), where it builds and runs; the names it uses without defining them come from that page.

## GlassBadge

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `text` | `string` | required | The word. |
| `color` | `string` | `"var(--primary)"` | The badge's colour: a theme token by default (`var(--primary)`). |
| `ink` | `string` | `"var(--primary-foreground)"` | The word's colour (`var(--primary-foreground)` by default). |
| `dot` | `string` |  | The dot's colour, the word's by default. |
| `tint` | `number` | `0.82` | How much of the badge colour covers the picture under the glass, 0 to 1. |
| `speed` | `number` | `0.4` | Words a second the word flows by; 0 holds it still. |

It also takes the props of `Omit<ComponentProps<"span">, "children" | "color">` (from `react`).
