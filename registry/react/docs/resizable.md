# Resizable

A group of panels that handles resize, side by side or stacked: each panel is sized in pixels or shares the room left, between a least and a most size, and some fold away. A handle answers the pointer, the arrow keys, Home and End, and Enter or a double click, which fold a collapsible panel and bring another back to its first size. The layout is kept under `storageKey`, or left to `layout` and `onLayoutChange`. `ResizeHandle` alone sizes anything else, such as a sidebar.

- **Module:** `core` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/resizable`, or `npx create-bodyshell add resizable` in a project made by create-bodyshell
- **Import:** `import { ResizeHandle, ResizablePanels } from "@/components/ui/bodyshell/resizable"`

## Example

```tsx
{/* A panel with no size shares the room the sized ones leave; a group in a panel splits it the other way. */}
<ResizablePanels
  direction="vertical"
  storageKey={`${PANELS_KEY}.gallery`}
  labels={t.ui.resizable}
  className="h-72 rounded-lg border"
  panels={[
    {
      id: "top",
      min: 96,
      content: (
        <ResizablePanels
          storageKey={`${PANELS_KEY}.gallery.top`}
          labels={t.ui.resizable}
          className="h-full"
          panels={[
            {
              id: "library",
              name: texts.library,
              size: 160,
              min: 120,
              max: 320,
              collapsible: true,
              content: <Pane>{texts.library}</Pane>,
            },
            { id: "preview", name: texts.preview, min: 160, content: <Pane>{texts.preview}</Pane> },
            {
              id: "inspector",
              name: texts.inspector,
              size: 180,
              min: 140,
              max: 280,
              content: <Pane>{texts.inspector}</Pane>,
            },
          ]}
        />
      ),
    },
    {
      id: "timeline",
      name: texts.timeline,
      size: 96,
      min: 64,
      max: 200,
      collapsible: true,
      content: <Pane>{texts.timeline}</Pane>,
    },
  ]}
/>
```

From [`templates/react/src/pages/gallery/ControlsMore.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/ControlsMore.tsx#L583), where it builds and runs; the names it uses without defining them come from that page.

## ResizeHandle

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `orientation` | `"vertical" \| "horizontal"` | required | How the handle's line runs: vertical between panels side by side. |
| `label` | `string` | required |  |
| `title` | `string` |  |  |
| `controls` | `string` |  | The id of the panel it sizes. |
| `value` | `number` | required | The size of that panel and its bounds, in pixels. |
| `min` | `number` | required |  |
| `max` | `number` | required |  |
| `onMoveStart` | `() => void` |  |  |
| `onMove` | `(delta: number) => void` | required | The pixels moved since the drag began, along the group. |
| `onMoveEnd` | `(delta: number) => void` |  |  |
| `onKey` | `(key: HandleKey) => void` | required | An arrow key, Home, End or Enter; a double click asks what Enter does. |
| `className` | `string` |  |  |
| `ref` | `Ref<HTMLDivElement>` |  |  |

## ResizablePanels

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `panels` | `ReadonlyArray<ResizablePanel>` | required | The panels, in order. A panel with no `size` shares the room the sized ones leave. |
| `direction` | `"horizontal" \| "vertical"` | `"horizontal"` | Side by side, or stacked. |
| `layout` | `PanelLayout` |  | The layout, when the application keeps it itself. |
| `onLayoutChange` | `(layout: PanelLayout) => void` |  |  |
| `storageKey` | `string` |  | The key of this browser's storage the layout is kept under: start it with the application's own. |
| `labels` | `ResizableLabels` | required |  |
| `className` | `string` |  |  |

## Types

The same file exports them.

### ResizablePanel

| Field | Type | Description |
| --- | --- | --- |
| `name?` | `string` | What the panel is called, for the label of its handle. |
| `content` | `ReactNode` |  |
| `className?` | `string` |  |

### ResizableLabels

| Field | Type | Description |
| --- | --- | --- |
| `resize` | `(panel?: string) => string` | Names a handle, with the name of the panel it sizes when it has one. |
| `hint` | `string` | How to use a handle. |

### HandleKey

What the keyboard asks of a handle: a step back or forward, the least or the most size, and Enter.

`"back" | "forward" | "least" | "most" | "toggle"`

## Texts

Its `labels` property takes `resize`, `hint`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
