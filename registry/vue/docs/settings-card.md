# Settings card

A card for a setting: an icon and a title, actions at the right, and under them the content, set in a nested panel.

- **Module:** `core` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/settings-card`, or `npx create-bodyshell add settings-card` in a project made by create-bodyshell
- **Import:** `import SettingsCard from '@/components/ui/bodyshell/SettingsCard.vue'`

## Example

```vue
<SettingsCard :title="t('gallery.controls.settingsCard.title')" :icon="LayoutGrid">
  <template #actions>
    <SwitchControl v-model="notifications" :label="t('gallery.controls.settingsCard.turnOn')" />
  </template>
  <div class="setting-row">
    <span class="setting-row__label">{{ t('gallery.controls.settingsCard.row') }}</span>
    <MenuSelect v-model="density" :options="densityOptions" :label="t('gallery.controls.choices.density')" />
  </div>
</SettingsCard>
```

From [`templates/vue/src/pages/gallery/GalleryControls.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryControls.vue#L264), where it builds and runs; the names it uses without defining them come from that page.

## SettingsCard

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `string` | required |  |
| `icon` | `Component` | required |  |
| `nested` | `boolean` | `true` |  |

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `actions` |  |  |
| `default` |  |  |
