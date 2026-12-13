# Glass card

A card of frosted liquid glass that content sits on: it blurs, saturates and tints what lies behind it, and its rim pulls the picture towards the centre.

## Installing

```bash
npx create-bodyshell add glass-card                 # in a project made by create-bodyshell (solid)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/solid/glass-card.json   # in any solid-js 1.9.20 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/glass-card.tsx`
- `src/components/ui/lib/glass/press.ts`
- the components it uses: [glass-stage](glass-stage.md)
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/GlassSections.tsx`, line 364:

```tsx
<GlassStage class="flex h-75 items-center justify-center gap-5 rounded-lg border">
  <Backdrop>
    <For each={[0, 1]}>
      {(row) => (
        <div
          class={`absolute left-0 flex gap-3 ${row === 0 ? "bottom-[calc(50%+6px)]" : "top-[calc(50%+6px)]"}`}
        >
          <For each={Array.from({ length: 16 }, (_, index) => index)}>
            {(index) => (
              <div
                class={`h-24 w-12 shrink-0 rounded-full ${CAPSULES[(index + row * 3) % CAPSULES.length]}`}
              />
            )}
          </For>
        </div>
      )}
    </For>
    <div class="absolute inset-y-0 left-0 w-[10%] bg-linear-to-r from-muted to-transparent" />
    <div class="absolute inset-y-0 right-0 w-[10%] bg-linear-to-l from-muted to-transparent" />
  </Backdrop>
  <GlassCard role="group" aria-label={texts().card.weather} class="size-44 p-4">
    <p class="text-[13px] font-semibold">{texts().card.city}</p>
    <p class="mt-1 text-[44px] leading-none font-light tracking-tighter">
      {texts().card.temperature}
    </p>
    <p class="mt-auto flex flex-col gap-1 text-xs font-semibold">
      <CloudIcon aria-hidden="true" class="size-4" />
      {texts().card.sky}
    </p>
    <p class="text-xs font-semibold text-muted-foreground">{texts().card.range}</p>
  </GlassCard>
  <GlassCard
    role="group"
    aria-label={texts().card.today}
    class="h-44 w-64 gap-1.5 p-5 max-[560px]:hidden"
  >
    <p class="text-sm font-semibold text-destructive">
      {now.toLocaleDateString(language(), { weekday: "long" })}
    </p>
    <p class="text-[34px] leading-none font-semibold tracking-tighter">{now.getDate()}</p>
    <Index each={agenda()}>
      {(entry) => (
        <div class="mt-1 flex gap-2">
          <i class={`w-1 shrink-0 rounded-sm ${entry()[2]}`} />
          <span>
            <b class="block text-[13px] leading-snug font-semibold">{entry()[0]}</b>
            <small class="block text-[11px] leading-snug font-medium text-muted-foreground">
              {entry()[1]}
            </small>
          </span>
        </div>
      )}
    </Index>
  </GlassCard>
</GlassStage>
```
