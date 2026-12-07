# Glass slide to confirm

Slide to confirm: a glass thumb dragged to the end of its track runs an action, then the track draws in to the thumb while it runs and the thumb takes the accent colour once it is done. A flick past half way confirms too; let go early and it springs back. Values from the liquid-glass kit (see lib/glass).

- **Module:** `glass` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/glass-slide-to-confirm`, or `npx create-bodyshell add glass-slide-to-confirm` in a project made by create-bodyshell
- **Import:** `import { GlassSlideToConfirm } from "@/components/ui/bodyshell/glass-slide-to-confirm"`
- **Brings along:** `glass-stage`, `glass-swap`

## Example

```tsx
<GlassStage className="flex h-[270px] items-center justify-center rounded-lg border">
  <Backdrop>
    <div className="absolute top-[9%] right-[9%] size-14 rounded-full bg-chart-1" />
  </Backdrop>
  <GlassSlideToConfirm label={texts.slide.label} labels={texts.slide} onConfirm={simulate} />
</GlassStage>
```

From [`templates/react/src/pages/gallery/GlassGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/GlassGallery.tsx#L654), where it builds and runs; the names it uses without defining them come from that page.

## GlassSlideToConfirm

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | required | What the track says, and the slider's name: "Slide to send". |
| `labels` | `{ readonly pending: string; readonly success: string }` | required | What it says while the action runs, and once it is done. |
| `onConfirm` | `() => Promise<unknown> \| void` | required | The action; the slide stays pending until the promise it returns settles, and says it is done if it resolves. |

It also takes the props of `Omit<ComponentProps<"div">, "children">` (from `react`).

## Texts

Its `labels` property takes `pending`, `success`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
