# Card

A framed group on the theme's surface: a title, with an icon and a line under it if wished, then the content, and the actions at its foot (slot `actions`). The slot `aside` sets a badge or a button beside the title.

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/card`, or `npx create-bodyshell add card` in a project made by create-bodyshell
- **Import:** `import AppCard from '@/components/ui/bodyshell/AppCard.vue'`

## Example

```vue
<AppCard
  :title="t('gallery.display.cards.campaign.title')"
  :description="t('gallery.display.cards.campaign.description')"
  :icon="FolderOpen"
>
  {{ t('gallery.display.cards.campaign.text') }}
  <template #actions>
    <AppButton variant="ghost">{{ t('gallery.display.cards.share') }}</AppButton>
    <AppButton variant="primary">{{ t('gallery.display.cards.open') }}</AppButton>
  </template>
</AppCard>
<AppCard :title="t('gallery.display.cards.storage.title')">
  <template #aside>
    <AppBadge variant="warning">{{ n(0.82, 'percent') }}</AppBadge>
  </template>
  <ProgressBar :model-value="82" :label="t('gallery.display.cards.storage.label')" />
  <p class="gallery-note display__card-note">{{ t('gallery.display.cards.storage.used') }}</p>
</AppCard>
<AppCard>
  {{ t('gallery.display.cards.plain') }}
</AppCard>
```

From [`templates/vue/src/pages/gallery/GalleryDisplay.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryDisplay.vue#L215), where it builds and runs; the names it uses without defining them come from that page.

## AppCard

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `string` |  |  |
| `description` | `string` |  |  |
| `icon` | `Component` |  |  |
| `level` | `2 \| 3 \| 4 \| 5 \| 6` | `3` | The level of the title's heading. |

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `aside` |  |  |
| `default` |  |  |
| `actions` |  |  |
