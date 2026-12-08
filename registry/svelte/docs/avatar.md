# Avatar

A picture of a person or a thing, with their initials (or a figure) while it loads or when there is none.

- **Module:** `controls` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/avatar.json`, or `npx create-bodyshell add avatar` in a project made by create-bodyshell
- **Import:** `import AppAvatar from '$lib/components/ui/bodyshell/AppAvatar.svelte'`

## Example

```svelte
<AppAvatar src={portrait} name={t('gallery.display.avatars.camille')} size="lg" glow />
<AppAvatar src={portrait} name={t('gallery.display.avatars.camille')} />
<AppAvatar src={portrait} name={t('gallery.display.avatars.camille')} shape="rounded" />
<AppAvatar name={t('gallery.display.avatars.lea')} />
<AppAvatar name={t('gallery.display.avatars.noe')} size="sm" />
<AppAvatar size="sm" />
<AppAvatar name={t('gallery.display.avatars.ines')} size="xs" />
```

From [`templates/svelte/src/pages/gallery/GalleryDisplay.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryDisplay.svelte#L143), where it builds and runs; the names it uses without defining them come from that page.

## AppAvatar

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `src` | `string` |  |  |
| `alt` | `string` |  |  |
| `name` | `string` |  | Gives the initials shown when there is no image, or while it loads. |
| `size` | `'xs' \| 'sm' \| 'md' \| 'lg'` | `'md'` |  |
| `shape` | `'circle' \| 'rounded'` | `'circle'` |  |
| `glow` | `boolean` | `false` | Draws a blurred, saturated copy of the image behind it. |
