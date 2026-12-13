# Dialog

A window over the dimmed and blurred page: a title, a description, the content and a footer for the actions, with a close button in the corner.

## Installing

```bash
npx create-bodyshell add dialog                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/dialog.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/dialog.ts`
- the components it uses: [button](button.md), [icon](icon.md)
- the npm package `@angular/cdk` 22.3.2
- the npm package `cn` 0.5.2
- the npm package `lucide` 1.87.0
- 1 text in `src/i18n/en.ts`
- 1 text in `src/i18n/fr.ts`

## Example

From `src/pages/gallery/interface-sections.ts`, line 406:

```ts
<button appButton variant="outline" [appDialogTrigger]="rename">
  {{ t().gallery.overlays.openDialog }}
</button>
<ng-template appDialog #rename="appDialog">
  <app-dialog-content [labels]="t().ui.dialog">
    <div appDialogHeader>
      <h2 appDialogTitle>{{ t().gallery.overlays.renameTitle }}</h2>
      <p appDialogDescription>{{ t().gallery.overlays.renameText }}</p>
    </div>
    <app-text-field
      [label]="t().gallery.overlays.name"
      [value]="t().gallery.overlays.defaultName"
      [labels]="t().ui.field"
    />
    <div appDialogFooter>
      <button appButton variant="outline" appDialogClose>
        {{ t().gallery.overlays.cancel }}
      </button>
      <button appButton appDialogClose>{{ t().gallery.overlays.rename }}</button>
    </div>
  </app-dialog-content>
</ng-template>
```
