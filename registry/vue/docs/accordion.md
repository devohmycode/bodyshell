# Accordion

A list of headings that each fold open onto their content, one at a time or several at once (with `multiple`). The content of each entry goes in the slot named after its value. After the catalogue of SIGMA-UI (MIT).

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/accordion`, or `npx create-bodyshell add accordion` in a project made by create-bodyshell
- **Import:** `import AppAccordion from '@/components/ui/bodyshell/AppAccordion.vue'`

## Example

```vue
<AppAccordion v-model="openEntry" :items="questions">
  <template #install>
    <i18n-t scope="global" keypath="gallery.navigation.accordion.answers.install" tag="span">
      <template #install>
        <code>npm install</code>
      </template>
      <template #dev>
        <code>npm run dev</code>
      </template>
    </i18n-t>
  </template>
  <template #theme>
    <i18n-t scope="global" keypath="gallery.navigation.accordion.answers.theme" tag="span">
      <template #token>
        <code>--accent</code>
      </template>
      <template #file>
        <code>src/styles/theme.css</code>
      </template>
      <template #light>
        <code>:root</code>
      </template>
      <template #dark>
        <code>:root.dark</code>
      </template>
    </i18n-t>
  </template>
  <template #desktop>
    <i18n-t scope="global" keypath="gallery.navigation.accordion.answers.desktop" tag="span">
      <template #folder>
        <code>src-tauri</code>
      </template>
    </i18n-t>
  </template>
</AppAccordion>
```

From [`templates/vue/src/pages/gallery/GalleryNavigation.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryNavigation.vue#L111), where it builds and runs; the names it uses without defining them come from that page.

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
