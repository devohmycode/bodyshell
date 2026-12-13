# Glass swap

A label that changes as the liquid-glass kit's GlassSwap does: text comes in letter by letter, an icon rises in as one piece. Each letter comes out of a blur and the dark, an icon out of a soft blur.

## Installing

```bash
npx create-bodyshell add glass-swap                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/glass-swap.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/glass-swap.ts`
- the components it uses: [glass-stage](glass-stage.md)
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/glass-sections.ts`, line 244:

```ts
<button appGlassButton class="h-16 w-50" (click)="answer(0)">
  <app-glass-swap
    [text]="done()[0] ? t().gallery.glassDemo.button.done : t().gallery.glassDemo.button.rest"
  />
</button>
<button
  appGlassButton
  class="size-16 px-0"
  [attr.aria-label]="done()[1] ? t().gallery.glassDemo.button.added : t().gallery.glassDemo.button.add"
  (click)="answer(1)"
>
  <app-glass-swap [swapKey]="done()[1] ? 'check' : 'plus'">
    @if (done()[1]) {
      <svg [appIcon]="icons.check"></svg>
    } @else {
      <svg [appIcon]="icons.plus"></svg>
    }
  </app-glass-swap>
</button>
```
