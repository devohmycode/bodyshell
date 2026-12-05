# Accordion

A list of headings that each fold open onto their content, one at a time or several at once (with `multiple`). The content of each entry goes in the slot named after its value. After the catalogue of SIGMA-UI (MIT).

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/accordion`, or `npx create-bodyshell add accordion` in a project made by create-bodyshell
- **Import:** `import AppAccordion from '@/components/ui/bodyshell/AppAccordion.vue'`

## Example

```vue
<AppAccordion v-model="openEntry" :items="questions">
  <template #install>
    <code>npm install</code>, then <code>npm run dev</code>.
  </template>
  <template #theme>
    By changing <code>--accent</code> in <code>src/styles/theme.css</code>, under
    <code>:root</code> and under <code>:root.dark</code>.
  </template>
  <template #desktop>
    No: without the <code>src-tauri</code> folder, the template stays a web app.
  </template>
</AppAccordion>
```

From [`templates/vue/src/pages/gallery/GalleryNavigation.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryNavigation.vue#L103), where it builds and runs; the names it uses without defining them come from that page.

## AppAccordion

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `AccordionEntry[]` | required |  |
| `multiple` | `boolean` |  | Lets several entries stay open at once. |
| `modelValue` (`v-model`) | `string \| string[]` |  | The entry open, or the entries open when `multiple` is set. |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string \| string[]` |  |

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `<item.value>` |  |  |

## Types

The same file exports them.

### AccordionEntry

| Field | Type | Description |
| --- | --- | --- |
| `value` | `string` | Also the name of the slot that holds the entry's content. |
| `title` | `string` |  |
| `disabled?` | `boolean` |  |
