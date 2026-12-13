# Radio group

One choice among a few, all in sight: round buttons in a group, each with its label and an optional line under it.

## Installing

```bash
npx create-bodyshell add radio-group                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/radio-group.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/radio-group.ts`
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/more-sections.ts`, line 338:

```ts
<div appRadioGroup [(value)]="frequency" [aria-label]="t().gallery.choices.frequency">
  @for (each of frequencies; track each) {
    <app-radio
      [value]="each"
      [description]="t().gallery.choices.frequencyHints[each]"
      [disabled]="each === 'live'"
    >
      {{ t().gallery.choices.frequencies[each] }}
    </app-radio>
  }
</div>
```
