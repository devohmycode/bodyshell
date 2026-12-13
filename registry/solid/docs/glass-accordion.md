# Glass accordion

An accordion of liquid glass on a GlassStage: glass pills that each grow into a card, width and height together over 0.45 s, while the others make room.

## Installing

```bash
npx create-bodyshell add glass-accordion                 # in a project made by create-bodyshell (solid)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/solid/glass-accordion.json   # in any solid-js 1.9.20 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/glass-accordion.tsx`
- `src/components/ui/lib/glass/press.ts`
- the components it uses: [glass-stage](glass-stage.md)
- the npm package `cn` 0.5.2
- the npm package `lucide-solid` 1.87.0

## Example

From `src/pages/gallery/GlassSections.tsx`, line 1207:

```tsx
<GlassStage class="flex h-[370px] items-center justify-center rounded-lg border">
  <Backdrop>
    <div class="absolute top-8 right-[20%] size-24 rounded-full bg-chart-7" />
    <div class="absolute bottom-6 left-[30%] h-16 w-44 rounded-full bg-chart-2" />
  </Backdrop>
  <GlassAccordion
    label={texts().accordion.label}
    labels={{
      previous: texts().accordion.previous,
      next: texts().accordion.next,
      close: texts().accordion.close,
    }}
    items={texts().accordion.steps.map((step, index) => ({
      value: String(index),
      label: step.title,
      icon: ThinCirclePlus,
      content: (
        <p>
          <b>{step.title}.</b> {step.text}
        </p>
      ),
    }))}
  />
</GlassStage>
```
