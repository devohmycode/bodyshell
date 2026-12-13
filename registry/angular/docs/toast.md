# Toast

A notification that goes away by itself: a title, a line, an action, in an info, success, warning or error look, in a corner of the window.

## Installing

```bash
npx create-bodyshell add toast                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/toast.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/toast.ts`
- the components it uses: [button](button.md), [icon](icon.md)
- the npm package `@angular/cdk` 22.3.2
- the npm package `lucide` 1.87.0
- 2 texts in `src/i18n/en.ts`
- 2 texts in `src/i18n/fr.ts`

## Example

From `src/pages/gallery/data-sections.ts`, line 169:

```ts
<div appGalleryRow>
  @for (variant of variants; track variant) {
    <button appButton variant="outline" size="sm" (click)="show(variant)">
      {{ t().gallery.notifications[variant] }}
    </button>
  }
  <button appButton variant="outline" size="sm" (click)="trash()">
    {{ t().gallery.notifications.withAction }}
  </button>
</div>
<app-toaster [labels]="t().ui.toast" />
```
