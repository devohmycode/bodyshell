# Glass button group

A toolbar of glass buttons: related actions share one body of glass that swells as a whole under the pointer, and an icon opens into its word while pointed at or focused.

## Installing

```bash
npx create-bodyshell add glass-button-group                 # in a project made by create-bodyshell (solid)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/solid/glass-button-group.json   # in any solid-js 1.9.20 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/glass-button-group.tsx`
- `src/components/ui/lib/glass/press.ts`
- the components it uses: [glass-stage](glass-stage.md)
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/GlassSections.tsx`, line 1011:

```tsx
<GlassStage class="flex h-[270px] items-center justify-center rounded-lg border">
  <Backdrop>
    <div class="absolute inset-0 grid grid-cols-6">
      <div class="bg-chart-2" />
      <div class="bg-background" />
      <div class="bg-chart-1" />
      <div class="bg-foreground" />
      <div class="bg-chart-4" />
      <div class="bg-muted" />
    </div>
  </Backdrop>
  <GlassButtonGroup label={texts().group.label}>
    <GlassButtonGroupBody material="inverse">
      <GlassButtonGroupItem
        icon={<ArrowLeftIcon aria-hidden="true" />}
        label={texts().group.back}
        reveal
      />
    </GlassButtonGroupBody>
    <GlassButtonGroupBody material="surface">
      <GlassButtonGroupItem
        icon={<ArchiveIcon aria-hidden="true" />}
        label={texts().group.archive}
        reveal
        keep
      />
      <GlassButtonGroupItem
        icon={<FlagIcon aria-hidden="true" />}
        label={texts().group.report}
        reveal
        keep
      />
    </GlassButtonGroupBody>
    <GlassButtonGroupBody material="clear">
      <GlassButtonGroupItem
        icon={<ClockIcon aria-hidden="true" />}
        label={texts().group.snooze}
        reveal
      />
    </GlassButtonGroupBody>
    <GlassButtonGroupBody material="surface">
      <GlassButtonGroupItem
        icon={<EllipsisIcon aria-hidden="true" />}
        label={texts().group.more}
      />
    </GlassButtonGroupBody>
  </GlassButtonGroup>
</GlassStage>
```
