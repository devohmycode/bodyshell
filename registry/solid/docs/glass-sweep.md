# Glass sweep

A glass button that turns its GlassStage behind a wave of colour.

## Installing

```bash
npx create-bodyshell add glass-sweep                 # in a project made by create-bodyshell (solid)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/solid/glass-sweep.json   # in any solid-js 1.9.20 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/glass-sweep.tsx`
- `src/components/ui/lib/glass/press.ts`
- `src/components/ui/lib/glass/sweep.ts`
- the components it uses: [glass-stage](glass-stage.md)
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/GlassSections.tsx`, line 823:

```tsx
<GlassStage class="flex h-75 items-end justify-center rounded-lg border pb-10">
  <Backdrop />
  <div class="absolute inset-x-0 top-14 flex flex-col items-center gap-1.5 text-foreground">
    <Show
      when={phase() === "paid"}
      fallback={
        <>
          <p class="text-[52px] leading-none font-bold tracking-[-.03em]">
            {texts().sweep.price}
          </p>
          <p class="text-[15px] text-muted-foreground">{texts().sweep.order}</p>
        </>
      }
    >
      <p class="text-[52px] leading-none font-bold tracking-[-.03em] text-success">
        {texts().sweep.paid}
      </p>
    </Show>
  </div>
  <Show when={phase() === "paid" && settled()}>
    <button
      type="button"
      data-glass-skip=""
      onClick={() => {
        setSettled(false);
        void sweep.turn({ from: "top", work: 300, change: () => setPhase("idle") });
      }}
      class="absolute top-[120px] left-1/2 z-2 -translate-x-1/2 cursor-pointer border-0 bg-transparent px-2 py-1 text-[15px] text-primary underline outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      {texts().sweep.back}
    </button>
  </Show>
  <GlassSweep
    ref={sweep}
    colors={SUCCESS}
    aria-disabled={phase() === "paid"}
    onAction={() => {
      setPhase("paying");
      return simulate();
    }}
    onTurn={() => setPhase("paid")}
    onSettled={() => setSettled(true)}
  >
    <GlassSwap>{word()}</GlassSwap>
  </GlassSweep>
</GlassStage>
```
