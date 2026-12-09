# Glass toast

Toasts of liquid glass on a GlassStage: news that arrives on the stage. The stage leans in towards where the toast will stand, the toast comes up out of it on a spring, and a ripple runs out as the stage lets go. Toasts pile up behind the newest; press the pile and it opens into a list. Swipe one to the right to dismiss it, press its action, or focus it and press Escape; each leaves on its own after 5 s, paused while the pointer is over them. The toaster stands at the stage's top right: put it straight in its GlassStage, and call `notify` through its ref. Values from the liquid-glass kit (glass-toast.tsx, and glass-gather.ts as formulas in the lens's lean).

- **Module:** `glass` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/glass-toast`, or `npx create-bodyshell add glass-toast` in a project made by create-bodyshell
- **Import:** `import { GlassToaster } from "@/components/ui/bodyshell/glass-toast"`
- **Brings along:** `glass-stage`

## Example

```tsx
<GlassStage className="flex h-[430px] items-end justify-center rounded-lg border pb-7">
  <Backdrop>
    <div className="absolute top-[20%] left-[8%] size-28 rounded-full bg-chart-3" />
    <div className="absolute right-[6%] bottom-[30%] h-20 w-40 -rotate-12 rounded-2xl bg-chart-4" />
  </Backdrop>
  <GlassButton
    cover={0.6}
    className="h-12 px-[22px] text-[15px] [&_svg]:size-4"
    onClick={() => {
      const item = texts.items[next.current++ % texts.items.length];
      if (item)
        toaster.current?.notify({ title: item.title, description: item.text, action: { label: item.action } });
    }}
  >
    <Bell aria-hidden="true" />
    {texts.notify}
  </GlassButton>
  <GlassToaster
    ref={toaster}
    label={texts.region}
    labels={{ title: texts.title, showLess: texts.showLess, clear: texts.clear }}
  />
</GlassStage>
```

From [`templates/react/src/pages/gallery/GlassGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/GlassGallery.tsx#L558), where it builds and runs; the names it uses without defining them come from that page.

## GlassToaster

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `ref` | `Ref<GlassToasterHandle>` |  |  |
| `label` | `string` | required | The region's accessible name. |
| `labels` | `{ readonly title: ReactNode; readonly showLess: ReactNode; readonly clear: ReactNode }` | required | The list's header and its buttons. |
| `className` | `string` |  |  |

## Types

The same file exports them.

### GlassToast

One piece of news: a title, a line under it, and an action that dismisses it.

| Field | Type | Description |
| --- | --- | --- |
| `title` | `ReactNode` |  |
| `description?` | `ReactNode` |  |
| `action?` | `{ readonly label: ReactNode; readonly onClick?: () => void }` |  |
| `said?` | `string` | What a screen reader says when it arrives; the title by default when it is text. |

### GlassToasterHandle

What a GlassToaster's ref offers.

| Field | Type | Description |
| --- | --- | --- |
| `notify` | `(toast: GlassToast) => void` |  |

## Texts

Its `labels` property takes `title`, `showLess`, `clear`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
