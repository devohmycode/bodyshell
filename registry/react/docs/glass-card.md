# Glass card

A card of frosted liquid glass that content sits on: it blurs, saturates and tints what lies behind it, and its rim pulls the picture towards the centre. It has no light of its own but where it is pressed. Values from the liquid-glass kit (glass-card.tsx).

- **Module:** `glass` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/glass-card`, or `npx create-bodyshell add glass-card` in a project made by create-bodyshell
- **Import:** `import { GlassCard } from "@/components/ui/bodyshell/glass-card"`
- **Brings along:** `glass-stage`

## Example

```tsx
<GlassStage className="flex h-75 items-center justify-center gap-5 rounded-lg border">
  <Backdrop>
    {[0, 1].map((row) => (
      <div
        key={row}
        className={`absolute left-0 flex gap-3 ${row === 0 ? "bottom-[calc(50%+6px)]" : "top-[calc(50%+6px)]"}`}
      >
        {Array.from({ length: 16 }, (_, index) => (
          <div
            key={index}
            className={`h-24 w-12 shrink-0 rounded-full ${capsules[(index + row * 3) % capsules.length]}`}
          />
        ))}
      </div>
    ))}
    <div className="absolute inset-y-0 left-0 w-[10%] bg-linear-to-r from-muted to-transparent" />
    <div className="absolute inset-y-0 right-0 w-[10%] bg-linear-to-l from-muted to-transparent" />
  </Backdrop>
  <GlassCard role="group" aria-label={texts.weather} className="size-44 p-4">
    <p className="text-[13px] font-semibold">{texts.city}</p>
    <p className="mt-1 text-[44px] leading-none font-light tracking-tighter">{texts.temperature}</p>
    <p className="mt-auto flex flex-col gap-1 text-xs font-semibold">
      <Cloud aria-hidden="true" className="size-4" />
      {texts.sky}
    </p>
    <p className="text-xs font-semibold text-muted-foreground">{texts.range}</p>
  </GlassCard>
  <GlassCard role="group" aria-label={texts.today} className="h-44 w-64 gap-1.5 p-5 max-[560px]:hidden">
    <p className="text-sm font-semibold text-destructive">
      {now.toLocaleDateString(language, { weekday: "long" })}
    </p>
    <p className="text-[34px] leading-none font-semibold tracking-tighter">{now.getDate()}</p>
    {(
      [
        [texts.review, texts.reviewWhen, "bg-chart-1"],
        [texts.launch, texts.launchWhen, "bg-chart-2"],
      ] as const
    ).map(([title, when, mark]) => (
      <div key={title} className="mt-1 flex gap-2">
        <i className={`w-1 shrink-0 rounded-sm ${mark}`} />
        <span>
          <b className="block text-[13px] leading-snug font-semibold">{title}</b>
          <small className="block text-[11px] leading-snug font-medium text-muted-foreground">{when}</small>
        </span>
      </div>
    ))}
  </GlassCard>
</GlassStage>
```

From [`templates/react/src/pages/gallery/GlassGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/GlassGallery.tsx#L180), where it builds and runs; the names it uses without defining them come from that page.

## GlassCard

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `radius` | `number` | `28` | The corner radius in pixels, for the card and its glass. |

It also takes the props of `ComponentProps<"div">` (from `react`).
