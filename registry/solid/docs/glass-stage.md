# Glass stage

A stage for liquid glass: its children are what the glass lies over, and the glass components inside it draw on one canvas over a picture of them in WebGL2. The glass bends, magnifies and frosts it.

## Installing

```bash
npx create-bodyshell add glass-stage                 # in a project made by create-bodyshell (solid)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/solid/glass-stage.json   # in any solid-js 1.9.20 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/glass-stage.tsx`
- `src/components/ui/lib/glass/lens.ts`
- `src/components/ui/lib/glass/motion.ts`
- `src/components/ui/lib/glass/snapshot.ts`
- `src/components/ui/lib/glass/stage.ts`
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/GlassSections.tsx`, line 999:

```tsx
<GlassStage class="flex h-[270px] items-center justify-center rounded-lg border">
  <Backdrop>
    <div class="absolute top-[10%] right-[8%] size-24 rounded-full bg-chart-2" />
    <div class="absolute right-0 bottom-[13%] left-0 h-6 bg-[repeating-linear-gradient(90deg,var(--foreground)_0_12px,transparent_12px_26px)]" />
  </Backdrop>
  <GlassActionButton labels={texts().action} onAction={simulate} />
</GlassStage>
```
