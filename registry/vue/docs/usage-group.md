# Usage group

A named group of usage bars: a heading with a coloured dot, a mark and a control at the end, over the bars themselves, which take the group's colour (`color`). After the Quota banner and Cost meter of assistant-ui (MIT), redrawn for a usage panel.

- **Module:** `usage` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/usage-group`, or `npx create-bodyshell add usage-group` in a project made by create-bodyshell
- **Import:** `import UsageGroup from '@/components/ui/bodyshell/UsageGroup.vue'`

## Example

```vue
<UsageGroup v-for="account in accounts" :key="account.name" :name="account.name" :color="account.color">
  <template #icon>
    <ProviderIcon v-if="account.provider" :provider="account.provider" />
    <Bot v-else :size="16" aria-hidden="true" />
  </template>
  <UsageCard
    v-for="allowance in account.allowances"
    :key="allowance.kind"
    :label="allowance.label"
    :value="allowance.value"
    :reset="allowance.reset"
    :marker="allowance.marker"
    :trend="allowance.trend"
  />
</UsageGroup>
```

From [`templates/vue/src/pages/gallery/GalleryUsage.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryUsage.vue#L120), where it builds and runs; the names it uses without defining them come from that page.

## UsageGroup

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `name` | `string` | required |  |
| `color` | `string` |  | The colour of the dot and of every bar of the group. |

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `icon` |  |  |
| `action` |  | A control at the end of the heading: a handle, a menu. |
| `default` |  |  |
