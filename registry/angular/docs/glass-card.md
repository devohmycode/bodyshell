# Glass card

A card of frosted liquid glass that content sits on: it blurs, saturates and tints what lies behind it, and its rim pulls the picture towards the centre.

## Installing

```bash
npx create-bodyshell add glass-card                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/glass-card.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/glass-card.ts`
- `src/components/ui/lib/glass/press.ts`
- the components it uses: [glass-stage](glass-stage.md)
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/glass-sections.ts`, line 368:

```ts
<app-glass-stage class="flex h-75 items-center justify-center gap-5 rounded-lg border">
  <div appGlassBackdrop>
    @for (line of rows; track $index) {
      <div [class]="line.row">
        @for (capsule of line.capsules; track $index) {
          <div [class]="capsule"></div>
        }
      </div>
    }
    <div class="absolute inset-y-0 left-0 w-[10%] bg-linear-to-r from-muted to-transparent"></div>
    <div class="absolute inset-y-0 right-0 w-[10%] bg-linear-to-l from-muted to-transparent"></div>
  </div>
  <app-glass-card role="group" class="size-44 p-4" [attr.aria-label]="t().gallery.glassDemo.card.weather">
    <p class="text-[13px] font-semibold">{{ t().gallery.glassDemo.card.city }}</p>
    <p class="mt-1 text-[44px] leading-none font-light tracking-tighter">
      {{ t().gallery.glassDemo.card.temperature }}
    </p>
    <p class="mt-auto flex flex-col gap-1 text-xs font-semibold">
      <svg [appIcon]="icons.cloud" class="size-4"></svg>
      {{ t().gallery.glassDemo.card.sky }}
    </p>
    <p class="text-xs font-semibold text-muted-foreground">{{ t().gallery.glassDemo.card.range }}</p>
  </app-glass-card>
  <app-glass-card
    role="group"
    class="h-44 w-64 gap-1.5 p-5 max-[560px]:hidden"
    [attr.aria-label]="t().gallery.glassDemo.card.today"
  >
    <p class="text-sm font-semibold text-destructive">{{ weekday() }}</p>
    <p class="text-[34px] leading-none font-semibold tracking-tighter">{{ day }}</p>
    @for (item of agenda(); track $index) {
      <div class="mt-1 flex gap-2">
        <i [class]="item.mark"></i>
        <span>
          <b class="block text-[13px] leading-snug font-semibold">{{ item.title }}</b>
          <small class="block text-[11px] leading-snug font-medium text-muted-foreground">{{
            item.when
          }}</small>
        </span>
      </div>
    }
  </app-glass-card>
</app-glass-stage>
```
