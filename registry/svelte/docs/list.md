# List

A list of items to pick from: one, or several with `multiple`. The arrow keys, Page Up and Down, Home and End move in it, typing the first letters of an item goes to it, Space selects; Enter or a double click opens the item (`onopen`). The selection shows in the accent colour.

- **Module:** `controls` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/list.json`, or `npx create-bodyshell add list` in a project made by create-bodyshell
- **Import:** `import AppList from '$lib/components/ui/bodyshell/AppList.svelte'`

## Example

```svelte
<div class="gallery-column">
  <span class="gallery-note">{t('gallery.controls.lists.single')}</span>
  <AppList
    bind:value={chosenFile}
    items={fileItems}
    label={t('gallery.controls.lists.files')}
    maxHeight="190px"
    onopen={(item) => (opened = item.value)}
  />
  <span class="gallery-note" aria-live="polite">
    {opened
      ? t('gallery.controls.lists.opened', {
          name: fileItems.find((item) => item.value === opened)?.label ?? opened,
        })
      : t('gallery.controls.lists.nothingOpened')}
  </span>
</div>
<div class="gallery-column">
  <span class="gallery-note"
    >{t('gallery.controls.lists.several', { n: languages.length })}</span
  >
  <AppList
    bind:value={languages}
    items={languageItems}
    label={t('gallery.controls.lists.languages')}
    multiple
  />
</div>
<div class="gallery-column">
  <span class="gallery-note">{t('gallery.controls.lists.disabledEmpty')}</span>
  <AppList
    value={['fr']}
    items={languageItems.slice(0, 2)}
    label={t('gallery.controls.lists.languagesDisabled')}
    disabled
  />
  <AppList items={[]} label={t('gallery.controls.lists.recent')} />
</div>
```

From [`templates/svelte/src/pages/gallery/GalleryControls.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryControls.svelte#L219), where it builds and runs; the names it uses without defining them come from that page.

## AppList

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `ListItem[]` | required |  |
| `value` (`bind:value`) | `string[]` | `[]` | The values selected: one at most, unless `multiple`. |
| `label` | `string` | required | Names the list for screen readers. |
| `multiple` | `boolean` | `false` | Lets several items be selected: Space or a click toggles one, Shift extends from the last one. |
| `disabled` | `boolean` | `false` |  |
| `maxHeight` | `string` |  | Past this height (any CSS length), the list scrolls. |
| `emptyText` | `string` |  |  |
| `onchange` | `(value: string[]) => void` |  |  |
| `onopen` | `(item: ListItem) => void` |  | Enter or a double click on an item. |
| `row` | `Snippet<[ListItem, { selected: boolean }]>` |  | Draws an item; without it, its icon, its label and its description. |

## Types

The same file exports them.

### ListItem

| Field | Type | Description |
| --- | --- | --- |
| `value` | `string` |  |
| `label` | `string` |  |
| `description?` | `string` | A second line under the label. |
| `icon?` | `LucideIcon` |  |
| `disabled?` | `boolean` |  |

## Texts

It reads the message keys `controls.list.empty`. The registry publishes them, in English and French, in `$lib/components/ui/bodyshell/shared/i18n.svelte.ts`; `setBodyshellLanguage('fr')` from that file switches them.
