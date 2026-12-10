# Glass input

A text field of liquid glass on a GlassStage. Type and its clear button pinches off its end as a droplet; clear it and the droplet melts back. When the browser finds the value invalid (a form's submit), the field shakes and the message rises under it, then floats away. Values from the liquid-glass kit (glass-input.tsx, DROPLET_GAP and the droplet springs of engine.ts).

- **Module:** `glass` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/glass-input.json`, or `npx create-bodyshell add glass-input` in a project made by create-bodyshell
- **Import:** `import GlassInput from '$lib/components/ui/bodyshell/GlassInput.svelte'`
- **Brings along:** `glass-stage`

## Example

```svelte
<GlassStage class="glass-demo">
  <div class="glass-backdrop" aria-hidden="true">
    <div
      class="glass-shape"
      style="top: 24px; left: 12%; width: 64px; height: 64px; border-radius: 50%; background: hsl(var(--accent))"
    ></div>
    <div
      class="glass-shape"
      style="right: 10%; bottom: 32px; width: 112px; height: 48px; border-radius: 999px; background: hsl(var(--danger))"
    ></div>
  </div>
  <form class="glass-subscribe" novalidate onsubmit={subscribe}>
    <GlassInput
      class="glass-subscribe__field"
      name="email"
      type="email"
      required
      autocomplete="email"
      label={t('gallery.glassDemo.input.label')}
      placeholder={t('gallery.glassDemo.input.placeholder')}
      clearLabel={t('gallery.glassDemo.input.clear')}
      invalidMessage={invalidEmail}
      oninput={() => (subscribed = false)}
    >
      {#snippet icon()}<Mail aria-hidden="true" />{/snippet}
    </GlassInput>
    <GlassButton type="submit" cover={0.6} class="glass-subscribe__button">
      <GlassSwap
        text={subscribed
          ? t('gallery.glassDemo.input.subscribed')
          : t('gallery.glassDemo.input.subscribe')}
      />
    </GlassButton>
  </form>
</GlassStage>
```

From [`templates/svelte/src/pages/gallery/GalleryGlassDemos.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryGlassDemos.svelte#L660), where it builds and runs; the names it uses without defining them come from that page.

## GlassInput

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` |  | The field's name, shown above it. |
| `clearLabel` | `string` | required | The clear button's accessible name. |
| `invalidMessage` | `(validity: ValidityState) => string` |  | The message shown when the browser finds the value invalid (on a form's submit): the field shakes and it rises under the field. |
| `value` (`bind:value`) | `string` |  | The text; bind it to hold it in the page, or leave it out and the field holds it. |
| `id` | `string` |  |  |
| `icon` | `Snippet` |  | An icon at the start of the field. |

It also takes the props of `Omit<HTMLInputAttributes, 'value' | 'children'>` (from `svelte/elements`).
