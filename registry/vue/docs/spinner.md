# Spinner

A small spinning ring that says something is loading, with a label for a screen reader and a size of your choice. After the catalogue of SIGMA-UI (MIT).

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/spinner`, or `npx create-bodyshell add spinner` in a project made by create-bodyshell
- **Import:** `import AppSpinner from '@/components/ui/bodyshell/AppSpinner.vue'`

## Example

```vue
<div class="gallery-row">
  <AppSpinner />
  <AppSpinner :size="22" :label="t('gallery.display.waiting.sending')" />
  <AppButton disabled>
    <AppSpinner :size="15" /> {{ t('gallery.display.waiting.sendingButton') }}
  </AppButton>
</div>
```

From [`templates/vue/src/pages/gallery/GalleryDisplay.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryDisplay.vue#L187), where it builds and runs; the names it uses without defining them come from that page.

## AppSpinner

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `size` | `number` | `16` |  |
| `label` | `string` |  | What a screen reader announces. |

## Texts

It reads the vue-i18n keys `controls.spinner.label`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
