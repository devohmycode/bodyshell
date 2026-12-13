# Glass switch

A switch whose knob is liquid glass: a pill at rest that swells into a clear lens while it crosses the track, then frosts back over where it lands.

## Installing

```bash
npx create-bodyshell add glass-switch                 # in a project made by create-bodyshell (solid)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/solid/glass-switch.json   # in any solid-js 1.9.20 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/glass-switch.tsx`
- `src/components/ui/lib/glass/press.ts`
- the components it uses: [glass-stage](glass-stage.md)
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/GlassSections.tsx`, line 1083:

```tsx
<GlassStage class="flex h-[270px] flex-col items-center justify-center gap-4.5 rounded-lg border">
  <Backdrop>
    <div class="absolute bottom-6 left-[12%] size-16 rounded-full bg-chart-3" />
  </Backdrop>
  <GlassSwitch
    class="w-55"
    defaultChecked
    label={texts().switches.notifications}
    description={texts().switches.banners}
  />
  <GlassSwitch class="w-55" color="var(--chart-3)" label={texts().switches.wifi} />
  <GlassSwitch
    class="w-55"
    defaultChecked
    color="var(--chart-4)"
    label={texts().switches.lowPower}
  />
</GlassStage>
```
