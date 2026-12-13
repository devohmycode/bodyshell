# Popover

A floating card that opens beside its trigger, for more than a hint: a short form, details or a list.

## Installing

```bash
npx create-bodyshell add popover                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/popover.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/lib/placement.ts`
- `src/components/ui/popover.ts`
- the npm package `@angular/cdk` 22.3.2
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/interface-sections.ts`, line 486:

```ts
<button appButton variant="outline" [appPopoverTrigger]="share" placement="bottom-start">
  {{ t().gallery.overlays.openPopover }}
</button>
<ng-template #share>
  <div appPopoverContent>
    <div appPopoverTitle class="font-medium">{{ t().gallery.overlays.share }}</div>
    <p appPopoverDescription class="text-muted-foreground">
      {{ t().gallery.overlays.shareText }}
    </p>
    <input
      appInput
      readonly
      [value]="t().gallery.overlays.shareAddress"
      [aria-label]="t().gallery.overlays.shareLink"
    />
  </div>
</ng-template>
```
