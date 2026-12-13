# Label

The name of a field, on one line with an icon or a control when it holds one, dimmed when its field or group is disabled. A directive on a native `<label>`.

## Installing

```bash
npx create-bodyshell add label                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/label.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/label.ts`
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
