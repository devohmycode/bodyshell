# Glass switch

A switch whose knob is liquid glass: a pill at rest that swells into a clear lens while it crosses the track, then frosts back over where it lands.

## Installing

```bash
npx create-bodyshell add glass-switch                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/glass-switch.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/glass-switch.ts`
- `src/components/ui/lib/glass/press.ts`
- the components it uses: [glass-stage](glass-stage.md)
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/glass-sections.ts`, line 1165:

```ts
<app-glass-stage
  class="flex h-[270px] flex-col items-center justify-center gap-4.5 rounded-lg border"
>
  <div appGlassBackdrop>
    <div class="absolute bottom-6 left-[12%] size-16 rounded-full bg-chart-3"></div>
  </div>
  <app-glass-switch
    class="w-55"
    [checked]="true"
    [label]="t().gallery.glassDemo.switches.notifications"
    [description]="t().gallery.glassDemo.switches.banners"
  />
  <app-glass-switch class="w-55" color="var(--chart-3)" [label]="t().gallery.glassDemo.switches.wifi" />
  <app-glass-switch
    class="w-55"
    color="var(--chart-4)"
    [checked]="true"
    [label]="t().gallery.glassDemo.switches.lowPower"
  />
</app-glass-stage>
```
