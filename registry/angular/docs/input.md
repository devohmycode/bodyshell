# Input

A one-line text field: outlined, ringed while it has the focus, and edged in red when `aria-invalid` says its value is wrong. A directive on a native `<input>`.

## Installing

```bash
npx create-bodyshell add input                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/input.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/input.ts`
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/interface-sections.ts`, line 198:

```ts
<div class="grid gap-1.5">
  <label appLabel for="sample-search">{{ t().gallery.fields.search }}</label>
  <input
    appInput
    id="sample-search"
    type="search"
    [placeholder]="t().gallery.fields.search"
  />
</div>
```
