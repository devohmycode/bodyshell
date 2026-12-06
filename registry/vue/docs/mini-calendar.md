# Mini calendar

A strip of a few days to pick one from, a week by default, under the name of their month, with arrows that move on by as many days. The left and right arrow keys pick the day before and the day after, Home and End the ends of the strip. Days are written "2026-12-04" (shared/dates.ts).

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/mini-calendar`, or `npx create-bodyshell add mini-calendar` in a project made by create-bodyshell
- **Import:** `import MiniCalendar from '@/components/ui/bodyshell/MiniCalendar.vue'`
- **Brings along:** `button`

## Example

```vue
<MiniCalendar v-model="day" />
```

From [`templates/vue/src/pages/gallery/GalleryFields.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryFields.vue#L204), where it builds and runs; the names it uses without defining them come from that page.

## MiniCalendar

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `days` | `number` | `7` | How many days show: with seven, the strip is a week of the language. |
| `min` | `IsoDate` |  | The first and the last day that can be picked. |
| `max` | `IsoDate` |  |  |
| `today` | `IsoDate` |  | The day marked as today: the real one when left out. |
| `modelValue` (`v-model`) | `IsoDate \| null` | `null` | The day picked. |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: IsoDate \| null` |  |

## Texts

It reads the vue-i18n keys `controls.calendar.today`, `controls.miniCalendar.label`, `controls.miniCalendar.next`, `controls.miniCalendar.previous`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
