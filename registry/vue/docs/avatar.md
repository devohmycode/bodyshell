# Avatar

A person or an agent as a small picture: the image, or the initials on a quiet fill while it loads and where there is none, and a user icon without a name. Four sizes, round or rounded, and a blurred glow of the image with `glow`. After the catalogue of SIGMA-UI (MIT).

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/avatar`, or `npx create-bodyshell add avatar` in a project made by create-bodyshell
- **Import:** `import AppAvatar from '@/components/ui/bodyshell/AppAvatar.vue'`

## Example

```vue
<AppAvatar :src="portrait" :name="t('gallery.display.avatars.camille')" size="lg" glow />
<AppAvatar :src="portrait" :name="t('gallery.display.avatars.camille')" />
<AppAvatar :src="portrait" :name="t('gallery.display.avatars.camille')" shape="rounded" />
<AppAvatar :name="t('gallery.display.avatars.lea')" />
<AppAvatar :name="t('gallery.display.avatars.noe')" size="sm" />
<AppAvatar size="sm" />
<AppAvatar :name="t('gallery.display.avatars.ines')" size="xs" />
```

From [`templates/vue/src/pages/gallery/GalleryDisplay.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryDisplay.vue#L158), where it builds and runs; the names it uses without defining them come from that page.

## AppAvatar

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `src` | `string` |  |  |
| `alt` | `string` |  |  |
| `name` | `string` |  | Gives the initials shown when there is no image, or while it loads. |
| `size` | `'xs' \| 'sm' \| 'md' \| 'lg'` | `'md'` |  |
| `shape` | `'circle' \| 'rounded'` | `'circle'` |  |
| `glow` | `boolean` |  | Draws a blurred, saturated copy of the image behind it. |
