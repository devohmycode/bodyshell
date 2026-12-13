# Glass toast

Toasts of liquid glass on a GlassStage: news that arrives on the stage.

## Installing

```bash
npx create-bodyshell add glass-toast                 # in a project made by create-bodyshell (solid)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/solid/glass-toast.json   # in any solid-js 1.9.20 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/glass-toast.tsx`
- `src/components/ui/lib/glass/press.ts`
- the components it uses: [glass-stage](glass-stage.md)
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/GlassSections.tsx`, line 761:

```tsx
<GlassStage class="flex h-[430px] items-end justify-center rounded-lg border pb-7">
  <Backdrop>
    <div class="absolute top-[20%] left-[8%] size-28 rounded-full bg-chart-3" />
    <div class="absolute right-[6%] bottom-[30%] h-20 w-40 -rotate-12 rounded-2xl bg-chart-4" />
  </Backdrop>
  <GlassButton
    cover={0.6}
    class="h-12 px-[22px] text-[15px] [&_svg]:size-4"
    onClick={() => {
      const items = texts().toast.items;
      const item = items[next++ % items.length];
      if (item)
        toaster.notify({
          title: item.title,
          description: item.text,
          action: { label: item.action },
        });
    }}
  >
    <BellIcon aria-hidden="true" />
    {texts().toast.notify}
  </GlassButton>
  <GlassToaster
    ref={toaster}
    label={texts().toast.region}
    labels={{
      title: texts().toast.title,
      showLess: texts().toast.showLess,
      clear: texts().toast.clear,
    }}
  />
</GlassStage>
```
