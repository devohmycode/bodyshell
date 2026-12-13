# Spinner

A turning circle that says something is loading; a screen reader hears the word given in `labels`.

## Installing

```bash
npx create-bodyshell add spinner                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/spinner.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/spinner.ts`
- the components it uses: [icon](icon.md)
- the npm package `cn` 0.5.2
- the npm package `lucide` 1.87.0
- 1 text in `src/i18n/en.ts`
- 1 text in `src/i18n/fr.ts`

## Example

From `src/pages/gallery/interface-sections.ts`, line 142:

```ts
<!-- While it works, it keeps the focus: aria-disabled, not disabled, which would drop it. -->
<button appButton variant="outline" [attr.aria-disabled]="busy() || null" (click)="start()">
  @if (busy()) {
    <app-spinner [labels]="t().ui.spinner" data-icon="inline-start" />
  }
  {{ busy() ? t().gallery.buttons.running : t().gallery.buttons.start }}
</button>
```
