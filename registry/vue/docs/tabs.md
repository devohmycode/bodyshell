# Tabs

Tabs over panels: a row of labelled tabs, each with an icon if wished or greyed out, and the panel of the chosen one below. Drawn as a line under the tab or as a pill behind it. After the catalogue of SIGMA-UI (MIT).

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/tabs`, or `npx create-bodyshell add tabs` in a project made by create-bodyshell
- **Import:** `import AppTabs from '@/components/ui/bodyshell/AppTabs.vue'`

## Example

```vue
<AppTabs v-model="tab" :tabs="tabs" :label="t('gallery.navigation.tabs.label')">
  <template #activity>
    <p class="gallery-note">{{ t('gallery.navigation.tabs.panels.activity') }}</p>
  </template>
  <template #members>
    <p class="gallery-note">{{ t('gallery.navigation.tabs.panels.members') }}</p>
  </template>
  <template #settings>
    <p class="gallery-note">{{ t('gallery.navigation.tabs.panels.settings') }}</p>
  </template>
</AppTabs>
```

From [`templates/vue/src/pages/gallery/GalleryNavigation.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryNavigation.vue#L63), where it builds and runs; the names it uses without defining them come from that page.

## AppTabs

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `tabs` | `TabEntry[]` | required |  |
| `label` | `string` | required |  |
| `variant` | `'line' \| 'pill'` | `'line'` |  |
| `modelValue` (`v-model`) | `string` | required |  |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string` |  |

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `<tab.value>` |  |  |

## Types

The same file exports them.

### TabEntry

| Field | Type | Description |
| --- | --- | --- |
| `value` | `string` | Also the name of the slot that holds the tab's panel. |
| `label` | `string` |  |
| `icon?` | `Component` |  |
| `disabled?` | `boolean` |  |
