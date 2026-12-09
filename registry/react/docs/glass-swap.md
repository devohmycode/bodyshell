# Glass swap

A label that changes as the liquid-glass kit's GlassSwap does: text comes in letter by letter, an icon rises in as one piece. Each letter comes out of a blur and the dark, an icon out of a soft blur. Nothing plays for what is there from the start; under reduced motion the new label fades in.

- **Module:** `glass` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/glass-swap`, or `npx create-bodyshell add glass-swap` in a project made by create-bodyshell
- **Import:** `import { GlassSwap } from "@/components/ui/bodyshell/glass-swap"`
- **Brings along:** `glass-stage`

## Example

```tsx
<GlassButton className="h-16 w-50" onClick={() => answer(0)}>
  <GlassSwap>{done[0] ? texts.done : texts.rest}</GlassSwap>
</GlassButton>
<GlassButton
  className="size-16 px-0"
  aria-label={done[1] ? texts.added : texts.add}
  onClick={() => answer(1)}
>
  <GlassSwap swapKey={done[1] ? "check" : "plus"}>
    {done[1] ? <Check aria-hidden="true" /> : <Plus aria-hidden="true" />}
  </GlassSwap>
</GlassButton>
```

From [`templates/react/src/pages/gallery/GlassGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/GlassGallery.tsx#L113), where it builds and runs; the names it uses without defining them come from that page.

## GlassSwap

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `ReactNode` | required | The label: text comes in letter by letter, anything else as one piece. |
| `swapKey` | `string` |  | What tells one label from the next when it is not text (an icon's name). |
| `tempo` | `SwapTempo` |  | The tempo of the change: the GlassConfig's around, else default; quick plays it in 250 ms. |
| `whole` | `boolean` | `false` | Text rises in as one piece too, as an icon does. |
| `className` | `string` |  |  |
