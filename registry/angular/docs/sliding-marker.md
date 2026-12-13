# Sliding marker

A marker under the chosen option of a row of tabs or of a switch, an underline or a fill behind the label, which slides to the new option when the choice changes.

## Installing

```bash
npx create-bodyshell add sliding-marker                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/sliding-marker.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/lib/marker.ts`
- `src/components/ui/sliding-marker.ts`
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/interface-sections.ts`, line 541:

```ts
<div
  role="tablist"
  [aria-label]="t().gallery.selectors.view"
  class="relative flex w-fit gap-1 border-b"
  (keydown)="moveView($event)"
>
  @for (each of views; track each) {
    <button
      type="button"
      role="tab"
      [attr.data-option]="each"
      [aria-selected]="view() === each"
      [tabindex]="view() === each ? 0 : -1"
      (click)="view.set(each)"
      class="rounded-t-md px-3 py-1.5 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring aria-selected:text-foreground"
    >
      {{ t().gallery.selectors.views[each] }}
    </button>
  }
  <span appSlidingMarker [chosen]="view()"></span>
</div>
```
