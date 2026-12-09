# Pin input

A code typed one character per cell: six cells by default, digits only by default, the focus moving on as each is filled. With `mask`, what is typed is hidden. It tells when every cell is filled. After the catalogue of SIGMA-UI (MIT).

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/pin-input`, or `npx create-bodyshell add pin-input` in a project made by create-bodyshell
- **Import:** `import PinInput from '@/components/ui/bodyshell/PinInput.vue'`

## Example

```vue
<PinInput
  v-model="code"
  :label="t('gallery.fields.code.label')"
  @complete="notify(t('gallery.fields.code.entered', { code: $event }), 'success')"
/>
```

From [`templates/vue/src/pages/gallery/GalleryFields.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryFields.vue#L167), where it builds and runs; the names it uses without defining them come from that page.

## PinInput

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | required |  |
| `length` | `number` | `6` |  |
| `numeric` | `boolean` | `true` | Accepts digits only. |
| `mask` | `boolean` |  | Hides what is typed, like a password. |
| `disabled` | `boolean` |  |  |
| `modelValue` (`v-model`) | `string` | required | The characters typed so far, as one string. |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `complete` | `value: string` | Every cell is filled. |
| `update:modelValue` | `value: string` |  |

## Texts

It reads the vue-i18n keys `controls.pin.character`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
