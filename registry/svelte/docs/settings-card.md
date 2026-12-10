# Settings card

A card of the Settings page: an icon, a title, actions on the right and, under them, rows of settings.

- **Module:** `core` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/settings-card.json`, or `npx create-bodyshell add settings-card` in a project made by create-bodyshell
- **Import:** `import SettingsCard from '$lib/components/ui/bodyshell/SettingsCard.svelte'`

## Example

```svelte
<SettingsCard title={t('gallery.controls.settingsCard.title')} icon={LayoutGrid}>
  {#snippet actions()}
    <SwitchControl
      bind:checked={notifications}
      label={t('gallery.controls.settingsCard.turnOn')}
    />
  {/snippet}
  <div class="setting-row">
    <span class="setting-row__label">{t('gallery.controls.settingsCard.row')}</span>
    <MenuSelect
      bind:value={density}
      options={densityOptions}
      label={t('gallery.controls.choices.density')}
    />
  </div>
</SettingsCard>
```

From [`templates/svelte/src/pages/gallery/GalleryControls.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryControls.svelte#L261), where it builds and runs; the names it uses without defining them come from that page.

## SettingsCard

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `string` | required |  |
| `icon` | `LucideIcon` | required |  |
| `nested` | `boolean` | `true` | Shows the rows under the card's head (when there are some). |
| `actions` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |
