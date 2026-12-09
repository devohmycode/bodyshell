# Glass card

A card of frosted liquid glass that content sits on: it blurs, saturates and tints what lies behind it, and its rim pulls the picture towards the centre. It has no light of its own but where it is pressed. Values from the liquid-glass kit (glass-card.tsx). Any attribute of a <div> passes through (role, aria-label…).

- **Module:** `glass` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/glass-card.json`, or `npx create-bodyshell add glass-card` in a project made by create-bodyshell
- **Import:** `import GlassCard from '$lib/components/ui/bodyshell/GlassCard.svelte'`
- **Brings along:** `glass-stage`

## Example

```svelte
<GlassStage class="glass-demo glass-demo--cards">
  <div class="glass-backdrop" aria-hidden="true">
    {#each CAPSULE_ROWS as row (row)}
      <div
        class={['glass-capsules', row === 0 ? 'glass-capsules--top' : 'glass-capsules--bottom']}
      >
        {#each CAPSULE_INDEXES as index (index)}
          <div
            class="glass-capsule"
            style:background="hsl(var({CAPSULES[(index - 1 + row * 3) % CAPSULES.length]}))"
          ></div>
        {/each}
      </div>
    {/each}
    <div class="glass-fade glass-fade--left"></div>
    <div class="glass-fade glass-fade--right"></div>
  </div>
  <GlassCard
    class="glass-weather"
    role="group"
    aria-label={t('gallery.glassDemo.card.weather')}
  >
    <p class="glass-weather__city">{t('gallery.glassDemo.card.city')}</p>
    <p class="glass-weather__temperature">{t('gallery.glassDemo.card.temperature')}</p>
    <p class="glass-weather__sky">
      <Cloud aria-hidden="true" />
      {t('gallery.glassDemo.card.sky')}
    </p>
    <p class="glass-weather__range">{t('gallery.glassDemo.card.range')}</p>
  </GlassCard>
  <GlassCard class="glass-agenda" role="group" aria-label={t('gallery.glassDemo.card.today')}>
    <p class="glass-agenda__day">{weekday}</p>
    <p class="glass-agenda__date">{today}</p>
    {#each agenda as item (item.title)}
      <div class="glass-agenda__item">
        <i class="glass-agenda__mark" style:background={item.mark}></i>
        <span>
          <b class="glass-agenda__title">{item.title}</b>
          <small class="glass-agenda__when">{item.when}</small>
        </span>
      </div>
    {/each}
  </GlassCard>
</GlassStage>
```

From [`templates/svelte/src/pages/gallery/GalleryGlassDemos.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryGlassDemos.svelte#L568), where it builds and runs; the names it uses without defining them come from that page.

## GlassCard

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `radius` | `number` | `28` | The corner radius in pixels, for the card and its glass. |
| `children` | `Snippet` |  | What sits on the card. |

It also takes the props of `HTMLAttributes<HTMLDivElement>` (from `svelte/elements`).
