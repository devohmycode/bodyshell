# Glass popover

A popover of liquid glass on a GlassStage: its button lets go of its label and its glass grows up into the popover, then folds back.

## Installing

```bash
npx create-bodyshell add glass-popover                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/glass-popover.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/glass-popover.ts`
- `src/components/ui/lib/glass/popup.ts`
- `src/components/ui/lib/glass/press.ts`
- the components it uses: [glass-stage](glass-stage.md)
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/glass-sections.ts`, line 643:

```ts
<app-glass-stage class="flex h-[330px] items-center justify-center rounded-lg border">
  <div appGlassBackdrop>
    <div class="absolute top-8 left-[10%] size-24 rotate-12 rounded-3xl bg-chart-4"></div>
    <div class="absolute right-[10%] bottom-10 size-16 rounded-full bg-chart-1"></div>
  </div>
  <app-glass-popover
    [title]="t().gallery.glassDemo.popover.remind"
    [description]="t().gallery.glassDemo.popover.description"
  >
    <svg trigger [appIcon]="icons.alarm"></svg>
    <app-glass-swap trigger [text]="said()" />
    <div class="flex flex-col items-start gap-1.5">
      @for (time of times; track time) {
        <button
          type="button"
          data-glass-close=""
          (click)="when.set(time)"
          class="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border-0 bg-foreground/10 px-4 text-sm leading-none font-semibold text-foreground transition-[background-color,scale] duration-150 outline-none hover:bg-foreground/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-97 motion-reduce:active:scale-100 [&_svg]:size-4"
        >
          <svg [appIcon]="icons[time]"></svg>
          {{ t().gallery.glassDemo.popover[time] }}
        </button>
      }
    </div>
  </app-glass-popover>
</app-glass-stage>
```
