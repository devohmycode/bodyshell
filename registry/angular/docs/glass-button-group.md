# Glass button group

A toolbar of glass buttons: related actions share one body of glass that swells as a whole under the pointer, and an icon opens into its word while pointed at or focused.

## Installing

```bash
npx create-bodyshell add glass-button-group                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/glass-button-group.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/glass-button-group.ts`
- `src/components/ui/lib/glass/press.ts`
- the components it uses: [glass-stage](glass-stage.md)
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/glass-sections.ts`, line 1101:

```ts
<app-glass-stage class="flex h-[270px] items-center justify-center rounded-lg border">
  <div appGlassBackdrop>
    <div class="absolute inset-0 grid grid-cols-6">
      <div class="bg-chart-2"></div>
      <div class="bg-background"></div>
      <div class="bg-chart-1"></div>
      <div class="bg-foreground"></div>
      <div class="bg-chart-4"></div>
      <div class="bg-muted"></div>
    </div>
  </div>
  <app-glass-button-group [label]="t().gallery.glassDemo.group.label">
    <div appGlassButtonGroupBody material="inverse">
      <button appGlassButtonGroupItem reveal [label]="t().gallery.glassDemo.group.back">
        <svg [appIcon]="icons.back"></svg>
      </button>
    </div>
    <div appGlassButtonGroupBody material="surface">
      <button appGlassButtonGroupItem reveal keep [label]="t().gallery.glassDemo.group.archive">
        <svg [appIcon]="icons.archive"></svg>
      </button>
      <button appGlassButtonGroupItem reveal keep [label]="t().gallery.glassDemo.group.report">
        <svg [appIcon]="icons.report"></svg>
      </button>
    </div>
    <div appGlassButtonGroupBody material="clear">
      <button appGlassButtonGroupItem reveal [label]="t().gallery.glassDemo.group.snooze">
        <svg [appIcon]="icons.snooze"></svg>
      </button>
    </div>
    <div appGlassButtonGroupBody material="surface">
      <button appGlassButtonGroupItem [label]="t().gallery.glassDemo.group.more">
        <svg [appIcon]="icons.more"></svg>
      </button>
    </div>
  </app-glass-button-group>
</app-glass-stage>
```
