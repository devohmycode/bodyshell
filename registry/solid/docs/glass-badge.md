# Glass badge

A small glass badge whose word flows through the lens, looping leftwards with a dot between each pass.

## Installing

```bash
npx create-bodyshell add glass-badge                 # in a project made by create-bodyshell (solid)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/solid/glass-badge.json   # in any solid-js 1.9.20 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/glass-badge.tsx`
- `src/components/ui/lib/glass/press.ts`
- the components it uses: [glass-stage](glass-stage.md)
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/GlassSections.tsx`, line 1145:

```tsx
<GlassStage class="h-[270px] rounded-lg border">
  <Backdrop />
  <div class="absolute top-6 left-1/2 w-[min(280px,86%)] -translate-x-1/2 rounded-3xl border bg-card px-5 py-4 text-card-foreground">
    <p class="text-[22px] font-bold tracking-tight">{texts().badge.month}</p>
    <p class="mt-1.5 text-sm leading-snug text-muted-foreground">{texts().badge.news}</p>
    <GlassBadge
      text={texts().badge.fresh}
      color="var(--destructive)"
      ink="var(--background)"
      class="absolute -top-2.5 -right-2.5"
    />
  </div>
  <div class="absolute bottom-6 left-1/2 flex -translate-x-1/2 gap-7.5">
    <div class="relative size-16 rounded-[20px] bg-chart-4">
      <GlassBadge
        text={texts().badge.beta}
        color="var(--foreground)"
        ink="var(--background)"
        dot="var(--chart-4)"
        class="absolute -top-2 -right-3"
      />
    </div>
    <div class="relative size-16 rounded-[20px] bg-chart-5">
      <GlassBadge
        text={texts().badge.live}
        color="var(--background)"
        ink="var(--foreground)"
        dot="var(--chart-5)"
        class="absolute -top-2 -right-3"
      />
    </div>
    <div class="relative size-16 rounded-[20px] bg-chart-1">
      <GlassBadge text={texts().badge.pro} class="absolute -top-2 -right-3" />
    </div>
  </div>
</GlassStage>
```
