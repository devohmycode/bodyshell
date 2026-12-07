# Glass sweep

A glass button that turns its GlassStage behind a wave of colour. While its action runs the stage leans in towards the button (1.5 s at least); when it is done the stage is struck further in, `onTurn` changes what the stage shows, and a ring of colour opens from under the button with the new page behind it, bending and blurring the picture as it passes and leaving its colour on the edges. Its ref turns the stage from a side too. Under reduced motion, or without WebGL2, the page simply changes. Values from the liquid-glass kit (glass-sweep.ts) and, for the wave, Distortion Waves by Jakub Antalik (MIT; see lib/glass/sweep.ts).

- **Module:** `glass` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/glass-sweep`, or `npx create-bodyshell add glass-sweep` in a project made by create-bodyshell
- **Import:** `import { GlassSweep } from "@/components/ui/bodyshell/glass-sweep"`
- **Brings along:** `glass-stage`

## Example

```tsx
<GlassStage className="flex h-75 items-end justify-center rounded-lg border pb-10">
  <Backdrop />
  <div className="absolute inset-x-0 top-14 flex flex-col items-center gap-1.5 text-foreground">
    {phase === "paid" ? (
      <p className="text-[52px] leading-none font-bold tracking-[-.03em] text-success">{texts.paid}</p>
    ) : (
      <>
        <p className="text-[52px] leading-none font-bold tracking-[-.03em]">{texts.price}</p>
        <p className="text-[15px] text-muted-foreground">{texts.order}</p>
      </>
    )}
  </div>
  {phase === "paid" && settled ? (
    <button
      type="button"
      data-glass-skip=""
      onClick={() => {
        setSettled(false);
        void sweep.current?.turn({ from: "top", work: 300, change: () => setPhase("idle") });
      }}
      className="absolute top-[120px] left-1/2 z-2 -translate-x-1/2 cursor-pointer border-0 bg-transparent px-2 py-1 text-[15px] text-primary underline outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      {texts.back}
    </button>
  ) : null}
  <GlassSweep
    ref={sweep}
    colors={SUCCESS}
    aria-disabled={phase === "paid"}
    onAction={() => {
      setPhase("paying");
      return simulate();
    }}
    onTurn={() => setPhase("paid")}
    onSettled={() => setSettled(true)}
  >
    <GlassSwap>{phase === "idle" ? texts.pay : phase === "paying" ? texts.paying : texts.paid}</GlassSwap>
  </GlassSweep>
</GlassStage>
```

From [`templates/react/src/pages/gallery/GlassGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/GlassGallery.tsx#L561), where it builds and runs; the names it uses without defining them come from that page.

## GlassSweep

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `ref` | `Ref<GlassSweepHandle>` |  |  |
| `onAction` | `() => unknown` |  | The work the button starts: the stage leans in until it settles (a rejection lets the stage go). |
| `onTurn` | `() => void` |  | Changes what the stage shows, once the work is done: the wave uncovers it. |
| `onSettled` | `() => void` |  | The wave has crossed. |
| `colors` | `GlassSweepColors` |  | The wave's colours: deep, vivid, light, pale; the kit's own palette by default. |
| `type` | `Omit<ComponentProps<"button">, "ref" \| "onClick" \| "color">["type"]` | `"button"` |  |

It also takes the props of `Omit<ComponentProps<"button">, "ref" | "onClick" | "color">` (from `react`).

## Types

The same file exports them.

### GlassSweepFrom

Where a turn starts: under the button, or from a side of the stage.

`"center" | "top" | "bottom" | "left" | "right"`

### GlassSweepColors

The wave's four colours (any CSS colour or theme token): deep, vivid, light, pale.

`readonly [string, string, string, string]`

### GlassSweepHandle

What a GlassSweep's ref offers: a turn of its stage from anywhere.

| Field | Type | Description |
| --- | --- | --- |
| `turn` | `(options: { readonly from: GlassSweepFrom; readonly change: () => void; readonly work?: P…` | Turns the stage: it leans in towards `from` while `work` runs (a promise, or milliseconds; 1.5 s at least), then `change` shows the new page and the wave uncovers it. Resolves once the wave has crossed. |
