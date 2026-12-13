# Glass swap

A label that changes as the liquid-glass kit's GlassSwap does: text comes in letter by letter, an icon rises in as one piece. Each letter comes out of a blur and the dark, an icon out of a soft blur.

## Installing

```bash
npx create-bodyshell add glass-swap                 # in a project made by create-bodyshell (solid)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/solid/glass-swap.json   # in any solid-js 1.9.20 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/glass-swap.tsx`
- the components it uses: [glass-stage](glass-stage.md)
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/GlassSections.tsx`, line 281:

```tsx
<GlassButton class="h-16 w-50" onClick={() => answer(0)}>
  <GlassSwap>{done()[0] ? texts().button.done : texts().button.rest}</GlassSwap>
</GlassButton>
<GlassButton
  class="size-16 px-0"
  aria-label={done()[1] ? texts().button.added : texts().button.add}
  onClick={() => answer(1)}
>
  <GlassSwap swapKey={done()[1] ? "check" : "plus"}>
    {done()[1] ? <CheckIcon aria-hidden="true" /> : <PlusIcon aria-hidden="true" />}
  </GlassSwap>
</GlassButton>
```
