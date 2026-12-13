# Glass tabs

A segmented control whose selection travels as a glass lens: at rest the lens is a flat highlight under the chosen option, it clears while it travels or is held and frosts back over where it lands.

## Installing

```bash
npx create-bodyshell add glass-tabs                 # in a project made by create-bodyshell (solid)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/solid/glass-tabs.json   # in any solid-js 1.9.20 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/glass-tabs.tsx`
- `src/components/ui/lib/glass/press.ts`
- the components it uses: [glass-stage](glass-stage.md)
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/GlassSections.tsx`, line 329:

```tsx
<GlassTabs
  label={texts().tabs.label}
  options={RANGES.map((value) => ({ value, label: texts().tabs[value] }))}
  value={range()}
  onValueChange={(value) => {
    const next = RANGES.find((entry) => entry === value);
    if (next) setRange(next);
  }}
/>
```
