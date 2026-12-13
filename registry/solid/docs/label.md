# Label

The name of a field, on one line with an icon or a control when it holds one, dimmed when its field or group is disabled.

## Installing

```bash
npx create-bodyshell add label                 # in a project made by create-bodyshell (solid)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/solid/label.json   # in any solid-js 1.9.20 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/label.tsx`
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/InterfaceSections.tsx`, line 193:

```tsx
<div class="grid gap-1.5">
  <Label for="sample-search">{t().gallery.fields.search}</Label>
  <Input id="sample-search" type="search" placeholder={t().gallery.fields.search} />
</div>
```
