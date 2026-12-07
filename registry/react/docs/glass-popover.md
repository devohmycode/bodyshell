# Glass popover

A popover of liquid glass on a GlassStage: its button lets go of its label and its glass grows up into the popover, then folds back. A button marked `data-glass-close` inside it closes it (its own click does the rest); so do Escape, Tab out of it and a press outside. Values from the liquid-glass kit (glass-popup.tsx, its MORPH).

- **Module:** `glass` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/glass-popover`, or `npx create-bodyshell add glass-popover` in a project made by create-bodyshell
- **Import:** `import { GlassPopover } from "@/components/ui/bodyshell/glass-popover"`
- **Brings along:** `glass-stage`

## Example

```tsx
<GlassStage className="flex h-[330px] items-center justify-center rounded-lg border">
  <Backdrop>
    <div className="absolute top-8 left-[10%] size-24 rotate-12 rounded-3xl bg-chart-4" />
    <div className="absolute right-[10%] bottom-10 size-16 rounded-full bg-chart-1" />
  </Backdrop>
  <GlassPopover
    trigger={
      <>
        <AlarmClock aria-hidden="true" />
        <GlassSwap>{when ? texts.popover[when] : texts.popover.remind}</GlassSwap>
      </>
    }
    title={texts.popover.remind}
    description={texts.popover.description}
  >
    <div className="flex flex-col items-start gap-1.5">
      {(["hour", "tonight", "tomorrow"] as const).map((key) => (
        <button
          key={key}
          type="button"
          data-glass-close=""
          onClick={() => setWhen(key)}
          className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border-0 bg-foreground/10 px-4 text-sm leading-none font-semibold text-foreground transition-[background-color,scale] duration-150 outline-none hover:bg-foreground/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-97 motion-reduce:active:scale-100 [&_svg]:size-4"
        >
          {icons[key]}
          {texts.popover[key]}
        </button>
      ))}
    </div>
  </GlassPopover>
</GlassStage>
```

From [`templates/react/src/pages/gallery/GlassGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/GlassGallery.tsx#L401), where it builds and runs; the names it uses without defining them come from that page.

## GlassPopover

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `trigger` | `ReactNode` | required | What the glass button shows: an icon and its label (a GlassSwap comes back letter by letter). |
| `triggerLabel` | `string` |  | The button's accessible name, when what it shows is not text. |
| `title` | `ReactNode` | required |  |
| `description` | `ReactNode` |  |  |
| `children` | `ReactNode` |  | The popover's content: mark the buttons that close it `data-glass-close`. |
| `onOpenChange` | `(open: boolean) => void` |  |  |
| `className` | `string` |  |  |
