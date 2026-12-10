# Resizable panels

A group of panels that handles resize, side by side or stacked: each panel is sized in pixels or shares the room left, between a least and a most size, and some fold away. A handle answers the pointer, the arrow keys, Home and End, and Enter or a double click, which fold a collapsible panel and bring another back to its first size. Each panel shows the slot named after its id; the layout is kept under `storageKey`, or bound with `v-model:layout`.

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/resizable-panels`, or `npx create-bodyshell add resizable-panels` in a project made by create-bodyshell
- **Import:** `import ResizablePanels from '@/components/ui/bodyshell/ResizablePanels.vue'`

## Example

```vue
<!-- Each panel shows the slot named after its id; a group in a panel splits it the other way. -->
<ResizablePanels
  class="display__panels"
  direction="vertical"
  :panels="panelRows"
  :storage-key="`${PANELS_KEY}.gallery`"
>
  <template #top>
    <ResizablePanels class="display__columns" :panels="panelColumns" :storage-key="`${PANELS_KEY}.gallery.top`">
      <template #library>
        <p class="display__pane">{{ t('gallery.display.panels.library') }}</p>
      </template>
      <template #preview>
        <p class="display__pane">{{ t('gallery.display.panels.preview') }}</p>
      </template>
      <template #inspector>
        <p class="display__pane">{{ t('gallery.display.panels.inspector') }}</p>
      </template>
    </ResizablePanels>
  </template>
  <template #timeline>
    <p class="display__pane">{{ t('gallery.display.panels.timeline') }}</p>
  </template>
</ResizablePanels>
```

From [`templates/vue/src/pages/gallery/GalleryDisplay.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryDisplay.vue#L313), where it builds and runs; the names it uses without defining them come from that page.

## ResizablePanels

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `panels` | `ResizablePanel[]` | required | The panels, in order. A panel with no `size` shares the room the sized ones leave. |
| `direction` | `'horizontal' \| 'vertical'` | `'horizontal'` | Side by side, or stacked. |
| `storageKey` | `string` |  | The key of this browser's storage the layout is kept under: start it with the application's own. |
| `layout` (`v-model:layout`) | `PanelLayout` |  | The layout, for an application that keeps it itself. |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `update:layout` | `value: PanelLayout` |  |

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `<panel.id>` |  |  |

## Types

The same file exports them.

### ResizablePanel

| Field | Type | Description |
| --- | --- | --- |
| `name?` | `string` | What the panel is called, for the label of its handle. |

## Texts

It reads the vue-i18n keys `controls.panels.hint`, `controls.panels.resize`, `controls.panels.resizeOf`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
