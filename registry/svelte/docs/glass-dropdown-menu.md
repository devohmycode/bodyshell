# Glass dropdown menu

A dropdown menu of liquid glass on a GlassStage: the menu grows over its button from the button's own glass. The press throws the button down; the menu comes down from above and settles, and folds back into the button when it closes. From the keys it opens and closes at once: arrows, Home, End, a letter, Enter or Space to choose, Escape to close. Values from the liquid-glass kit (glass-popup.tsx, its MORPH).

- **Module:** `glass` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/glass-dropdown-menu.json`, or `npx create-bodyshell add glass-dropdown-menu` in a project made by create-bodyshell
- **Import:** `import GlassDropdownMenu from '$lib/components/ui/bodyshell/GlassDropdownMenu.svelte'`
- **Brings along:** `glass-stage`

## Example

```svelte
<GlassStage class="glass-demo glass-demo--roomy">
  <div class="glass-backdrop" aria-hidden="true">
    <div
      class="glass-shape"
      style="top: 24px; right: 14%; width: 80px; height: 80px; border-radius: 50%; background: hsl(var(--success))"
    ></div>
    <div
      class="glass-shape"
      style="bottom: 24px; left: 12%; width: 128px; height: 56px; border-radius: 999px; background: hsl(var(--muted))"
    ></div>
  </div>
  <GlassDropdownMenu label={t('gallery.glassDemo.dropdown.options')} items={boardActions}>
    {#snippet trigger()}
      <GlassSwap text={t('gallery.glassDemo.dropdown.options')} />
      <ChevronDown class="glass-demo__chevron" aria-hidden="true" />
    {/snippet}
  </GlassDropdownMenu>
</GlassStage>
```

From [`templates/svelte/src/pages/gallery/GalleryGlassDemos.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryGlassDemos.svelte#L778), where it builds and runs; the names it uses without defining them come from that page.

## GlassDropdownMenu

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `triggerLabel` | `string` |  | The button's accessible name, when what it shows is not text. |
| `label` | `string` | required | The menu's accessible name. |
| `items` | `readonly GlassMenuItem[]` | required |  |
| `onopenchange` | `(open: boolean) => void` |  | Told when it opens or closes. |
| `trigger` | `Snippet` |  | What the glass button shows: its label (a GlassSwap comes back letter by letter) and an icon. |

## Types

The same file exports them.

### GlassMenuItem

One entry of a glass menu: an item, or a line between items.

`| { readonly label: string readonly icon?: LucideIcon /** Shown in the danger colour. */ readonly danger?: boolean readonly disabled?: boolean readonly onselect?: () => void } | 'separator'`
