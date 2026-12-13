# Glass checkbox

A checkbox under a cap of clear glass: the cap swells while pressed and lights where it was pressed, and the check draws itself in from its short arm to its tip. Space toggles it, square or round.

## Installing

```bash
npx create-bodyshell add glass-checkbox                 # in a project made by create-bodyshell (solid)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/solid/glass-checkbox.json   # in any solid-js 1.9.20 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/glass-checkbox.tsx`
- `src/components/ui/lib/glass/press.ts`
- the components it uses: [glass-stage](glass-stage.md)
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/GlassSections.tsx`, line 1106:

```tsx
<GlassStage class="flex h-[270px] flex-col items-center justify-center gap-4.5 rounded-lg border">
  <Backdrop>
    <div class="absolute top-6 right-[14%] h-12 w-24 rounded-full bg-chart-5" />
  </Backdrop>
  <GlassCheckbox class="w-55" defaultChecked label={texts().checkboxes.remember} />
  <GlassCheckbox class="w-55" shape="circle" label={texts().checkboxes.circle} />
  <GlassCheckbox
    class="w-55"
    defaultChecked
    color="var(--chart-5)"
    label={texts().checkboxes.copy}
  />
</GlassStage>
```
