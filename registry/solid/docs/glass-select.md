# Glass select

A select of liquid glass on a GlassStage: its list swells out of its button as one body of glass, held by a neck that stretches and snaps; closing plays the same motion backwards.

## Installing

```bash
npx create-bodyshell add glass-select                 # in a project made by create-bodyshell (solid)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/solid/glass-select.json   # in any solid-js 1.9.20 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/glass-select.tsx`
- `src/components/ui/lib/glass/popup.ts`
- `src/components/ui/lib/glass/press.ts`
- the components it uses: [glass-stage](glass-stage.md)
- the npm package `cn` 0.5.2
- the npm package `lucide-solid` 1.87.0

## Example

From `src/pages/gallery/GlassSections.tsx`, line 552:

```tsx
<GlassStage class="flex h-[330px] items-start justify-center rounded-lg border pt-11">
  <Backdrop>
    <div class="absolute bottom-8 left-[10%] size-24 rounded-full bg-chart-5" />
    <div class="absolute top-[40%] right-[8%] h-16 w-36 rotate-12 rounded-2xl bg-chart-1" />
  </Backdrop>
  <GlassSelect
    label={texts().select.label}
    placeholder={texts().select.placeholder}
    options={[
      { value: "standard", label: texts().select.standard },
      { value: "express", label: texts().select.express },
      { value: "same-day", label: texts().select.sameDay },
      { value: "pickup", label: texts().select.pickup, disabled: true },
    ]}
  />
</GlassStage>
```
