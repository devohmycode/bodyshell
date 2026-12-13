# Glass badge

A small glass badge whose word flows through the lens, looping leftwards with a dot between each pass.

## Installing

```bash
npx create-bodyshell add glass-badge                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/glass-badge.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/glass-badge.ts`
- `src/components/ui/lib/glass/press.ts`
- the components it uses: [glass-stage](glass-stage.md)
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/glass-sections.ts`, line 1246:

```ts
<app-glass-stage class="h-[270px] rounded-lg border">
  <div appGlassBackdrop></div>
  <div
    class="absolute top-6 left-1/2 w-[min(280px,86%)] -translate-x-1/2 rounded-3xl border bg-card px-5 py-4 text-card-foreground"
  >
    <p class="text-[22px] font-bold tracking-tight">{{ t().gallery.glassDemo.badge.month }}</p>
    <p class="mt-1.5 text-sm leading-snug text-muted-foreground">
      {{ t().gallery.glassDemo.badge.news }}
    </p>
    <app-glass-badge
      color="var(--destructive)"
      ink="var(--background)"
      class="absolute -top-2.5 -right-2.5"
      [text]="t().gallery.glassDemo.badge.fresh"
    />
  </div>
  <div class="absolute bottom-6 left-1/2 flex -translate-x-1/2 gap-7.5">
    <div class="relative size-16 rounded-[20px] bg-chart-4">
      <app-glass-badge
        color="var(--foreground)"
        ink="var(--background)"
        dot="var(--chart-4)"
        class="absolute -top-2 -right-3"
        [text]="t().gallery.glassDemo.badge.beta"
      />
    </div>
    <div class="relative size-16 rounded-[20px] bg-chart-5">
      <app-glass-badge
        color="var(--background)"
        ink="var(--foreground)"
        dot="var(--chart-5)"
        class="absolute -top-2 -right-3"
        [text]="t().gallery.glassDemo.badge.live"
      />
    </div>
    <div class="relative size-16 rounded-[20px] bg-chart-1">
      <app-glass-badge class="absolute -top-2 -right-3" [text]="t().gallery.glassDemo.badge.pro" />
    </div>
  </div>
</app-glass-stage>
```
