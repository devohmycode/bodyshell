# Form field

A field of a form: its label or legend, "(optional)" when it may stay empty, a description, and what is wrong with its answer.

## Installing

```bash
npx create-bodyshell add form-field                 # in a project made by create-bodyshell (solid)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/solid/form-field.json   # in any solid-js 1.9.20 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/form-field.tsx`
- the components it uses: [input](input.md), [textarea](textarea.md)
- the npm package `@kobalte/core` 0.13.15
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/InterfaceSections.tsx`, line 168:

```tsx
<TextField
  label={t().gallery.fields.name}
  description={t().gallery.fields.nameHint}
  error={tooShort() ? t().gallery.fields.nameShort : undefined}
  value={name()}
  onChange={setName}
  placeholder={t().gallery.fields.namePlaceholder}
  labels={t().ui.field}
/>
<TextField
  label={t().gallery.fields.repository}
  optional
  type="url"
  placeholder={t().gallery.fields.repositoryPlaceholder}
  labels={t().ui.field}
/>
<TextField
  label={t().gallery.fields.workspace}
  description={t().gallery.fields.workspaceHint}
  value={t().gallery.fields.workspaceValue}
  disabled
  labels={t().ui.field}
/>
```

From `src/pages/gallery/InterfaceSections.tsx`, line 237:

```tsx
<ChoiceField
  legend={t().gallery.fields.plan}
  options={[
    {
      id: "solo",
      label: t().gallery.fields.solo,
      description: t().gallery.fields.soloHint,
      checked: plan() === "solo",
    },
    {
      id: "team",
      label: t().gallery.fields.team,
      description: t().gallery.fields.teamHint,
      checked: plan() === "team",
    },
  ]}
  onChoose={setPlan}
  labels={t().ui.field}
/>
```
