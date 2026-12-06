# Switch control

A switch for a setting that applies at once: a track and a thumb that slides. Disabled, it fades and takes no click.

- **Module:** `core` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/switch-control`, or `npx create-bodyshell add switch-control` in a project made by create-bodyshell
- **Import:** `import SwitchControl from '@/components/ui/bodyshell/SwitchControl.vue'`

## Example

```vue
<!-- In a label, a click on its text toggles the switch too. -->
<label class="setting-row">
  <span class="setting-row__label">Notifications</span>
  <SwitchControl v-model="notifications" label="Notifications" />
</label>
<label class="setting-row">
  <span class="setting-row__label">Sync over mobile data</span>
  <SwitchControl v-model="mobileSync" label="Sync over mobile data" disabled />
</label>
```

From [`templates/vue/src/pages/gallery/GalleryControls.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryControls.vue#L155), where it builds and runs; the names it uses without defining them come from that page.

## SwitchControl

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `modelValue` | `boolean` | required |  |
| `label` | `string` | required |  |
| `disabled` | `boolean` |  |  |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: boolean` |  |
