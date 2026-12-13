# Form field

A field of a form: its label or legend, "(optional)" when it may stay empty, a description, and what is wrong with its answer.

## Installing

```bash
npx create-bodyshell add form-field                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/form-field.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/form-field.ts`
- the components it uses: [input](input.md), [textarea](textarea.md)
- the npm package `cn` 0.5.2
- 1 text in `src/i18n/en.ts`
- 1 text in `src/i18n/fr.ts`

## Example

From `src/pages/gallery/interface-sections.ts`, line 174:

```ts
<app-text-field
  [label]="t().gallery.fields.name"
  [description]="t().gallery.fields.nameHint"
  [error]="tooShort() ? t().gallery.fields.nameShort : undefined"
  [(value)]="name"
  [placeholder]="t().gallery.fields.namePlaceholder"
  [labels]="t().ui.field"
/>
<app-text-field
  [label]="t().gallery.fields.repository"
  optional
  type="url"
  [placeholder]="t().gallery.fields.repositoryPlaceholder"
  [labels]="t().ui.field"
/>
<app-text-field
  [label]="t().gallery.fields.identifier"
  [description]="t().gallery.fields.identifierHint"
  [value]="t().gallery.fields.identifierValue"
  disabled
  [labels]="t().ui.field"
/>
```

From `src/pages/gallery/interface-sections.ts`, line 237:

```ts
<app-choice-field
  [legend]="t().gallery.fields.plan"
  [options]="plans()"
  (choose)="plan.set($event)"
  [labels]="t().ui.field"
/>
```
