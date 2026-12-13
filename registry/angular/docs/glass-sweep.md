# Glass sweep

A glass button that turns its GlassStage behind a wave of colour.

## Installing

```bash
npx create-bodyshell add glass-sweep                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/glass-sweep.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/glass-sweep.ts`
- `src/components/ui/lib/glass/press.ts`
- `src/components/ui/lib/glass/sweep.ts`
- the components it uses: [glass-stage](glass-stage.md)
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/glass-sections.ts`, line 836:

```ts
<app-glass-stage class="flex h-75 items-end justify-center rounded-lg border pb-10">
  <div appGlassBackdrop></div>
  <div class="absolute inset-x-0 top-14 flex flex-col items-center gap-1.5 text-foreground">
    @if (phase() === "paid") {
      <p class="text-[52px] leading-none font-bold tracking-[-.03em] text-success">
        {{ t().gallery.glassDemo.sweep.paid }}
      </p>
    } @else {
      <p class="text-[52px] leading-none font-bold tracking-[-.03em]">{{ t().gallery.glassDemo.sweep.price }}</p>
      <p class="text-[15px] text-muted-foreground">{{ t().gallery.glassDemo.sweep.order }}</p>
    }
  </div>
  @if (phase() === "paid" && settled()) {
    <button
      type="button"
      data-glass-skip=""
      (click)="back(sweep)"
      class="absolute top-[120px] left-1/2 z-2 -translate-x-1/2 cursor-pointer border-0 bg-transparent px-2 py-1 text-[15px] text-primary underline outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      {{ t().gallery.glassDemo.sweep.back }}
    </button>
  }
  <app-glass-sweep
    #sweep
    [colors]="colors"
    [aria-disabled]="phase() === 'paid'"
    [action]="pay"
    (turn)="phase.set('paid')"
    (settled)="settled.set(true)"
  >
    <app-glass-swap [text]="word()" />
  </app-glass-sweep>
</app-glass-stage>
```
