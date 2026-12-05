# Settings card

A card of the Settings page: an icon, a title, actions on the right and, under them, rows of settings.

- **Module:** `core` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/settings-card.json`, or `npx create-bodyshell add settings-card` in a project made by create-bodyshell
- **Import:** `import SettingsCard from '$lib/components/ui/bodyshell/SettingsCard.svelte'`

## Example

```svelte
<SettingsCard title="Settings card" icon={LayoutGrid}>
  {#snippet actions()}
    <SwitchControl bind:checked={notifications} label="Turn on" />
  {/snippet}
  <div class="setting-row">
    <span class="setting-row__label">A settings row, as in Settings</span>
    <MenuSelect bind:value={density} options={densityOptions} label="Density" />
  </div>
</SettingsCard>
```

From [`templates/svelte/src/pages/gallery/GalleryControls.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryControls.svelte#L192), where it builds and runs; the names it uses without defining them come from that page.

## SettingsCard

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `string` | required |  |
| `icon` | `LucideIcon` | required |  |
| `nested` | `boolean` | `true` | Shows the rows under the card's head (when there are some). |
| `actions` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |
