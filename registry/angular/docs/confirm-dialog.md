# Confirm dialog

A dialog that asks before an action that changes things for good, and closes once the action succeeds.

## Installing

```bash
npx create-bodyshell add confirm-dialog                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/confirm-dialog.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/confirm-dialog.ts`
- the components it uses: [button](button.md), [dialog](dialog.md)
- 2 texts in `src/i18n/en.ts`
- 2 texts in `src/i18n/fr.ts`

## Example

From `src/pages/gallery/interface-sections.ts`, line 431:

```ts
<app-confirm-dialog
  [trigger]="t().gallery.overlays.deleteProject"
  [title]="t().gallery.overlays.deleteTitle"
  [description]="t().gallery.overlays.deleteText"
  [confirm]="t().gallery.overlays.delete"
  destructive
  [pending]="pending()"
  [action]="remove"
  [labels]="t().ui.confirm"
/>
```
