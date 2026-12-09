# Quota banner

What is left of an allowance: the count, a bar, when it comes back and a button to get more (with `action`). The count and the bar turn amber near the limit and red once nothing is left. After the Quota banner of assistant-ui (MIT).

- **Module:** `usage` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/quota-banner`, or `npx create-bodyshell add quota-banner` in a project made by create-bodyshell
- **Import:** `import QuotaBanner from '@/components/ui/bodyshell/QuotaBanner.vue'`
- **Brings along:** `button`

## Example

```vue
<QuotaBanner
  class="demo-narrow"
  :used="used"
  :limit="LIMIT"
  :resets-in="left({ h: 3, m: 12 })"
  :action="t('gallery.usage.upgrade')"
/>
```

From [`templates/vue/src/pages/gallery/GalleryUsage.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryUsage.vue#L179), where it builds and runs; the names it uses without defining them come from that page.

## QuotaBanner

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `used` | `number` | required |  |
| `limit` | `number` | required |  |
| `unit` | `string` |  | What is counted, in the singular: "message", "request". |
| `units` | `string` |  | The same, in the plural: "messages", "requests". |
| `resetsIn` | `string` |  | The time before the allowance comes back, written out: "3h 12m". |
| `warnAt` | `number` | `0.9` | Share of the limit from which the banner warns. |
| `action` | `string` |  | The button's text; without it, no button. |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `action` |  |  |

## Texts

It reads the vue-i18n keys `usage.quota.backIn`, `usage.quota.left`, `usage.quota.meter`, `usage.quota.unit`, `usage.quota.units`, `usage.quota.used`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
