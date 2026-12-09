# Rating control

A rating out of a few stars. A click or the arrow keys pick the rating, Home and End go to none and to all, a digit key jumps to that rating; with `clearable`, choosing the current rating again clears it.

- **Module:** `controls` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/rating-control.json`, or `npx create-bodyshell add rating-control` in a project made by create-bodyshell
- **Import:** `import RatingControl from '$lib/components/ui/bodyshell/RatingControl.svelte'`

## Example

```svelte
<RatingControl
  bind:value={rating}
  label={t('gallery.controls.choices.ratingLabel')}
  clearable
/>
```

From [`templates/svelte/src/pages/gallery/GalleryControls.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryControls.svelte#L198), where it builds and runs; the names it uses without defining them come from that page.

## RatingControl

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (`bind:value`) | `number` | required |  |
| `label` | `string` | required |  |
| `max` | `number` | `5` | How many stars there are. |
| `clearable` | `boolean` | `false` | Choosing the current rating again clears it. |
| `disabled` | `boolean` | `false` |  |
| `onchange` | `(value: number) => void` |  |  |

## Texts

It reads the message keys `controls.rating.value`. The registry publishes them, in English and French, in `$lib/components/ui/bodyshell/shared/i18n.svelte.ts`; `setBodyshellLanguage('fr')` from that file switches them.
