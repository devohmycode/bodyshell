# Glass badge

A small glass badge whose word flows through the lens, looping leftwards with a dot between each pass. It lies in what the stage shows (not over it): under its glass, the badge colour over the picture, then the word. Pointing at its parent speeds the word up. Values from the liquid-glass kit (glass-badge.tsx).

- **Module:** `glass` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/glass-badge.json`, or `npx create-bodyshell add glass-badge` in a project made by create-bodyshell
- **Import:** `import GlassBadge from '$lib/components/ui/bodyshell/GlassBadge.svelte'`
- **Brings along:** `glass-stage`

## Example

```svelte
<GlassStage class="glass-demo glass-demo--free">
  <div class="glass-backdrop" aria-hidden="true"></div>
  <div class="glass-news">
    <p class="glass-news__month">{t('gallery.glassDemo.badge.month')}</p>
    <p class="glass-news__text">{t('gallery.glassDemo.badge.news')}</p>
    <GlassBadge
      class="glass-news__badge"
      text={t('gallery.glassDemo.badge.fresh')}
      color="hsl(var(--danger))"
      ink="hsl(var(--bg))"
    />
  </div>
  <div class="glass-tiles">
    <div class="glass-tile" style="background: hsl(var(--danger))">
      <GlassBadge
        class="glass-tile__badge"
        text={t('gallery.glassDemo.badge.beta')}
        color="hsl(var(--fg))"
        ink="hsl(var(--bg))"
        dot="hsl(var(--danger))"
      />
    </div>
    <div class="glass-tile" style="background: hsl(var(--icon))">
      <GlassBadge
        class="glass-tile__badge"
        text={t('gallery.glassDemo.badge.live')}
        color="hsl(var(--bg))"
        ink="hsl(var(--fg))"
        dot="hsl(var(--icon))"
      />
    </div>
    <div class="glass-tile" style="background: hsl(var(--accent))">
      <GlassBadge class="glass-tile__badge" text={t('gallery.glassDemo.badge.pro')} />
    </div>
  </div>
</GlassStage>
```

From [`templates/svelte/src/pages/gallery/GalleryGlassDemos.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryGlassDemos.svelte#L512), where it builds and runs; the names it uses without defining them come from that page.

## GlassBadge

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `text` | `string` | required | The word. |
| `color` | `string` | `'hsl(var(--accent))'` | The badge's colour: a theme token by default (`hsl(var(--accent))`). |
| `ink` | `string` | `'hsl(var(--accent-fg))'` | The word's colour (`hsl(var(--accent-fg))` by default). |
| `dot` | `string` |  | The dot's colour, the word's by default. |
| `tint` | `number` | `0.82` | How much of the badge colour covers the picture under the glass, 0 to 1. |
| `speed` | `number` | `0.4` | Words a second the word flows by; 0 holds it still. |

It also takes the props of `Omit<HTMLAttributes<HTMLSpanElement>, 'children'>` (from `svelte/elements`).
