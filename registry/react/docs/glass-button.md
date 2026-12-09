# Glass button

A button of liquid glass on a GlassStage: it swells under the pointer, grows when pressed, follows a held pointer a little and swings back. It flashes where it was pressed and keeps a soft light there while held. Two glass buttons pulled together melt into one body, and a little of their light crosses over.

- **Module:** `glass` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/glass-button`, or `npx create-bodyshell add glass-button` in a project made by create-bodyshell
- **Import:** `import { GlassButton } from "@/components/ui/bodyshell/glass-button"`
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

## GlassButton

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `pull` | `boolean` | `true` | Whether the glass follows a held pointer a little and swings back when let go (on by default). |
| `cover` | `number` |  | How much of the stage's tint covers the glass, 0 to 1 (the stage's lens setting by default; 0.6 reads well over any backdrop). |
| `type` | `ComponentProps<"button">["type"]` | `"button"` |  |

It also takes the props of `ComponentProps<"button">` (from `react`).
