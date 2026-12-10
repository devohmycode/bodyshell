# Glass accordion

An accordion of liquid glass on a GlassStage: glass pills that each grow into a card, width and height together over 0.45 s, while the others make room. The label leaves at once, the content rises in 150 ms later, and the card takes the soft light of a choice as it opens. While one is open, glass buttons step to the card before or after it and close it (Escape closes it too). Up to five items; the close button sits at the stage's top right, so put the accordion straight in its GlassStage. Values from the liquid-glass kit (glass-accordion.tsx).

- **Module:** `glass` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/glass-accordion`, or `npx create-bodyshell add glass-accordion` in a project made by create-bodyshell
- **Import:** `import { GlassAccordion } from "@/components/ui/bodyshell/glass-accordion"`
- **Brings along:** `glass-stage`

## Example

```tsx
<GlassStage className="flex h-[370px] items-center justify-center rounded-lg border">
  <Backdrop>
    <div className="absolute top-8 right-[20%] size-24 rounded-full bg-chart-7" />
    <div className="absolute bottom-6 left-[30%] h-16 w-44 rounded-full bg-chart-2" />
  </Backdrop>
  <GlassAccordion
    label={texts.accordion.label}
    labels={{ previous: texts.accordion.previous, next: texts.accordion.next, close: texts.accordion.close }}
    items={texts.accordion.steps.map((step, index) => ({
      value: String(index),
      label: step.title,
      icon: <CirclePlus aria-hidden="true" strokeWidth={1.5} />,
      content: (
        <p>
          <b>{step.title}.</b> {step.text}
        </p>
      ),
    }))}
  />
</GlassStage>
```

From [`templates/react/src/pages/gallery/GlassGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/GlassGallery.tsx#L1109), where it builds and runs; the names it uses without defining them come from that page.

## GlassAccordion

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `readonly GlassAccordionItem[]` | required |  |
| `label` | `string` | required | The list's accessible name. |
| `labels` | `{ readonly previous: string; readonly next: string; readonly close: string }` | required | The buttons' accessible names. |
| `value` | `string \| null` |  | The open item, or null; when the page holds it. |
| `defaultValue` | `string` |  | The item open at first. |
| `onValueChange` | `(value: string \| null) => void` |  |  |
| `className` | `string` |  |  |

## Types

The same file exports them.

### GlassAccordionItem

One item of a GlassAccordion: the pill's label and icon, and the card it grows into.

| Field | Type | Description |
| --- | --- | --- |
| `value` | `string` |  |
| `label` | `ReactNode` |  |
| `icon?` | `ReactNode` |  |
| `content` | `ReactNode` |  |

## Texts

Its `labels` property takes `previous`, `next`, `close`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
