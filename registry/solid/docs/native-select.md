# Native select

The system's own select, styled like the fields: a box with a chevron, as wide as its longest option, in two sizes, and a `ghost` look with no border until hovered.

## Installing

```bash
npx create-bodyshell add native-select                 # in a project made by create-bodyshell (solid)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/solid/native-select.json   # in any solid-js 1.9.20 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/native-select.tsx`
- the npm package `cn` 0.5.2
- the npm package `lucide-solid` 1.87.0

## Example

From `src/pages/gallery/InterfaceSections.tsx`, line 199:

```tsx
<div class="grid gap-1.5">
  <Label for="sample-language">{t().gallery.fields.language}</Label>
  <NativeSelect
    id="sample-language"
    value={language()}
    options={LANGUAGES.map((id) => ({
      value: id,
      label: t().gallery.fields.languages[id],
      lang: id,
    }))}
    onValueChange={setLanguage}
  />
</div>
```
