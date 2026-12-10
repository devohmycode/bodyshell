# Spinner

A turning circle that says something is under way; a screen reader announces its label ("Loading" by default).

- **Module:** `controls` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/spinner.json`, or `npx create-bodyshell add spinner` in a project made by create-bodyshell
- **Import:** `import AppSpinner from '$lib/components/ui/bodyshell/AppSpinner.svelte'`

## Example

```svelte
<AppSpinner />
<AppSpinner size={22} label={t('gallery.display.waiting.sending')} />
<AppButton disabled>
  <AppSpinner size={15} />
  {t('gallery.display.waiting.sendingButton')}
</AppButton>
```

From [`templates/svelte/src/pages/gallery/GalleryDisplay.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryDisplay.svelte#L198), where it builds and runs; the names it uses without defining them come from that page.

## AppSpinner

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `size` | `number` | `16` |  |
| `label` | `string` |  | What a screen reader announces. |

## Texts

It reads the message keys `controls.spinner.label`. The registry publishes them, in English and French, in `$lib/components/ui/bodyshell/shared/i18n.svelte.ts`; `setBodyshellLanguage('fr')` from that file switches them.
