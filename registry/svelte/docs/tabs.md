# Tabs

Tabs: a row of tabs and the panel of the one open. Arrow keys move between tabs; `panel(value)` draws a tab's panel.

- **Module:** `controls` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/tabs.json`, or `npx create-bodyshell add tabs` in a project made by create-bodyshell
- **Import:** `import AppTabs from '$lib/components/ui/bodyshell/AppTabs.svelte'`

## Example

```svelte
<AppTabs bind:value={tab} {tabs} label={t('gallery.navigation.tabs.label')}>
  {#snippet panel(value)}
    {#if value === 'activity'}
      <p class="gallery-note">{t('gallery.navigation.tabs.panels.activity')}</p>
    {:else if value === 'members'}
      <p class="gallery-note">{t('gallery.navigation.tabs.panels.members')}</p>
    {:else if value === 'settings'}
      <p class="gallery-note">{t('gallery.navigation.tabs.panels.settings')}</p>
    {/if}
  {/snippet}
</AppTabs>
```

From [`templates/svelte/src/pages/gallery/GalleryNavigation.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryNavigation.svelte#L83), where it builds and runs; the names it uses without defining them come from that page.

## AppTabs

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (`bind:value`) | `string` | required |  |
| `tabs` | `TabEntry[]` | required |  |
| `label` | `string` | required |  |
| `variant` | `'line' \| 'pill'` | `'line'` |  |
| `panel` | `Snippet<[string]>` | required |  |
| `onchange` | `(value: string) => void` |  |  |

## Types

The same file exports them.

### TabEntry

| Field | Type | Description |
| --- | --- | --- |
| `value` | `string` | Also what the `panel` snippet is given, to draw that tab's panel. |
| `label` | `string` |  |
| `icon?` | `LucideIcon` |  |
| `disabled?` | `boolean` |  |
