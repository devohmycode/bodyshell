# Glass popover

A popover of liquid glass on a GlassStage: its button lets go of its label and its glass grows up into the popover, then folds back.

## Installing

```bash
npx create-bodyshell add glass-popover                 # in a project made by create-bodyshell (solid)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/solid/glass-popover.json   # in any solid-js 1.9.20 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/glass-popover.tsx`
- `src/components/ui/lib/glass/popup.ts`
- `src/components/ui/lib/glass/press.ts`
- the components it uses: [glass-stage](glass-stage.md)
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/GlassSections.tsx`, line 625:

```tsx
<GlassStage class="flex h-[330px] items-center justify-center rounded-lg border">
  <Backdrop>
    <div class="absolute top-8 left-[10%] size-24 rotate-12 rounded-3xl bg-chart-4" />
    <div class="absolute right-[10%] bottom-10 size-16 rounded-full bg-chart-1" />
  </Backdrop>
  <GlassPopover
    trigger={
      <>
        <AlarmClockIcon aria-hidden="true" />
        <GlassSwap>{label()}</GlassSwap>
      </>
    }
    title={texts().popover.remind}
    description={texts().popover.description}
  >
    <div class="flex flex-col items-start gap-1.5">
      <For each={WHEN}>
        {(key) => (
          <button
            type="button"
            data-glass-close=""
            onClick={() => setWhen(key)}
            class="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border-0 bg-foreground/10 px-4 text-sm leading-none font-semibold text-foreground transition-[background-color,scale] duration-150 outline-none hover:bg-foreground/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-97 motion-reduce:active:scale-100 [&_svg]:size-4"
          >
            <Dynamic component={WHEN_ICONS[key]} aria-hidden="true" />
            {texts().popover[key]}
          </button>
        )}
      </For>
    </div>
  </GlassPopover>
</GlassStage>
```
