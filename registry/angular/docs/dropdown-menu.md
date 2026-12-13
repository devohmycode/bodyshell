# Dropdown menu

A menu that drops from a button: items, check boxes and radio choices, groups under a label, separators and shortcuts. The highlight glides from item to item as the pointer or the arrow keys move.

## Installing

```bash
npx create-bodyshell add dropdown-menu                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/dropdown-menu.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/dropdown-menu.ts`
- `src/components/ui/lib/placement.ts`
- the components it uses: [icon](icon.md)
- the npm package `@angular/cdk` 22.3.2
- the npm package `cn` 0.5.2
- the npm package `lucide` 1.87.0

## Example

From `src/pages/gallery/interface-sections.ts`, line 444:

```ts
<button
  appButton
  variant="outline"
  size="icon"
  [appDropdownMenuTrigger]="actions"
  [aria-label]="t().gallery.overlays.actions"
  [title]="t().gallery.overlays.actions"
>
  <svg [appIcon]="icons.more"></svg>
</button>
<ng-template #actions>
  <div appDropdownMenuContent class="min-w-52">
    <div appDropdownMenuGroup>
      <span appDropdownMenuLabel>{{ t().gallery.overlays.project }}</span>
      <button appDropdownMenuItem>
        <svg [appIcon]="icons.pencil"></svg>
        {{ t().gallery.overlays.renameItem }}
        <span appDropdownMenuShortcut>{{ renameKey }}</span>
      </button>
      <button appDropdownMenuItem>
        <svg [appIcon]="icons.copy"></svg>
        {{ t().gallery.overlays.duplicate }}
      </button>
    </div>
    <hr appDropdownMenuSeparator />
    <button appDropdownMenuCheckboxItem [(checked)]="grid">
      {{ t().gallery.overlays.showGrid }}
    </button>
    <button appDropdownMenuCheckboxItem [(checked)]="hidden">
      {{ t().gallery.overlays.showHidden }}
    </button>
    <button appDropdownMenuItem disabled>{{ t().gallery.overlays.moveItem }}</button>
    <hr appDropdownMenuSeparator />
    <button appDropdownMenuItem class="text-destructive focus:text-destructive">
      <svg [appIcon]="icons.trash"></svg>
      {{ t().gallery.overlays.deleteItem }}
    </button>
  </div>
</ng-template>
```
