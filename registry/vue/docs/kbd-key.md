# Kbd key

A key of the keyboard, drawn as a small keycap, for a command's row or a line of text. After the catalogue of SIGMA-UI (MIT).

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/kbd-key`, or `npx create-bodyshell add kbd-key` in a project made by create-bodyshell
- **Import:** `import KbdKey from '@/components/ui/bodyshell/KbdKey.vue'`

## Example

```vue
<div class="gallery-row">
  <span class="gallery-note">{{ t('gallery.display.keys.palette') }}</span>
  <KbdKey>Ctrl</KbdKey>
  <KbdKey>K</KbdKey>
  <AppSeparator orientation="vertical" />
  <span class="gallery-note">{{ t('gallery.display.keys.save') }}</span>
  <KbdKey>Ctrl</KbdKey>
  <KbdKey>S</KbdKey>
</div>
```

From [`templates/vue/src/pages/gallery/GalleryDisplay.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryDisplay.vue#L241), where it builds and runs; the names it uses without defining them come from that page.

## KbdKey

No props.

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `default` |  |  |
