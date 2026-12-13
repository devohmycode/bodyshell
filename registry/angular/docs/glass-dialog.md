# Glass dialog

A dialog of liquid glass on a GlassStage: a glass button opens a pane of frosted glass over the stage.

## Installing

```bash
npx create-bodyshell add glass-dialog                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/glass-dialog.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/glass-dialog.ts`
- `src/components/ui/lib/glass/press.ts`
- the components it uses: [glass-stage](glass-stage.md)
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/glass-sections.ts`, line 500:

```ts
<app-glass-stage class="flex h-[270px] items-center justify-center rounded-lg border">
  <div appGlassBackdrop>
    <div class="absolute top-8 left-[14%] h-20 w-32 -rotate-6 rounded-2xl bg-chart-2"></div>
    <div class="absolute right-[12%] bottom-6 size-20 rounded-full bg-chart-3"></div>
  </div>
  <app-glass-dialog
    [open]="open()"
    (openChange)="toggle($event)"
    [title]="t().gallery.glassDemo.dialog.title"
    [description]="t().gallery.glassDemo.dialog.description"
  >
    <svg trigger [appIcon]="icons.pencil"></svg>
    <app-glass-swap trigger [text]="shown()" />
    <form class="contents" (submit)="save($event)">
      <input
        name="name"
        required
        [attr.aria-label]="t().gallery.glassDemo.dialog.field"
        [value]="draft()"
        (input)="typed($event)"
        class="-mx-2 h-12 rounded-full border-0 bg-foreground/8 px-5 text-inherit outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      />
      <div class="-mx-2 mt-2.5 flex flex-wrap-reverse gap-2.5">
        <button type="button" data-glass-close="" [class]="looks.cancel" (click)="open.set(false)">
          {{ t().gallery.glassDemo.dialog.cancel }}
        </button>
        <button type="submit" data-glass-close="" [class]="looks.save">
          {{ t().gallery.glassDemo.dialog.save }}
        </button>
      </div>
    </form>
  </app-glass-dialog>
</app-glass-stage>
```
