# Glass search

A search field of liquid glass on a GlassStage.

## Installing

```bash
npx create-bodyshell add glass-search                 # in a project made by create-bodyshell (solid)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/solid/glass-search.json   # in any solid-js 1.9.20 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/glass-search.tsx`
- `src/components/ui/lib/glass/popup.ts`
- `src/components/ui/lib/glass/press.ts`
- the components it uses: [glass-stage](glass-stage.md)
- the npm package `cn` 0.5.2
- the npm package `lucide-solid` 1.87.0

## Example

From `src/pages/gallery/GlassSections.tsx`, line 729:

```tsx
<GlassStage class="flex h-[330px] items-start justify-center rounded-lg border pt-11">
  <Backdrop>
    <div class="absolute bottom-10 left-[16%] size-20 rounded-full bg-chart-1" />
    <div class="absolute right-[12%] bottom-6 h-24 w-36 rotate-6 rounded-3xl bg-chart-2" />
  </Backdrop>
  <GlassSearch
    layers={layers()}
    label={texts().search.label}
    placeholder={placeholder()}
    resultsLabel={texts().search.results}
    emptyText={texts().search.none}
    onRun={(item) => setOpened(item.label)}
  />
</GlassStage>
```
