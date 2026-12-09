# Text field

A labelled field for one line of text: text, search, email, password or url, with a hint or an error message under it and room before the text for an icon or a button.

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/text-field`, or `npx create-bodyshell add text-field` in a project made by create-bodyshell
- **Import:** `import TextField from '@/components/ui/bodyshell/TextField.vue'`

## Example

```vue
<TextField v-model="name" :label="t('gallery.fields.text.name')" :hint="t('gallery.fields.text.nameHint')" />
<TextField
  v-model="query"
  :label="t('gallery.fields.text.search')"
  type="search"
  :placeholder="t('gallery.fields.text.searchPlaceholder')"
>
  <template #leading>
    <Search :size="15" />
  </template>
</TextField>
<TextField
  v-model="email"
  :label="t('gallery.fields.text.email')"
  type="email"
  :placeholder="t('gallery.fields.text.emailPlaceholder')"
  :hint="t('gallery.fields.text.emailHint')"
  :error="email === '' || email.includes('.') ? undefined : t('gallery.fields.text.emailError')"
/>
<TextField v-model="projectId" :label="t('gallery.fields.text.projectId')" disabled />
```

From [`templates/vue/src/pages/gallery/GalleryFields.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryFields.vue#L92), where it builds and runs; the names it uses without defining them come from that page.

## TextField

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | required |  |
| `placeholder` | `string` |  |  |
| `hint` | `string` |  |  |
| `error` | `string` |  |  |
| `type` | `'text' \| 'search' \| 'email' \| 'password' \| 'url'` |  |  |
| `disabled` | `boolean` |  |  |
| `modelValue` (`v-model`) | `string` | required |  |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string` |  |

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `leading` |  |  |
