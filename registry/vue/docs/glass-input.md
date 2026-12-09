# Glass input

A text field of liquid glass on a GlassStage. Type and its clear button pinches off its end as a droplet; clear it and the droplet melts back. When the browser finds the value invalid (a form's submit), the field shakes and the message rises under it, then floats away. Values from the liquid-glass kit (glass-input.tsx, DROPLET_GAP and the droplet springs of engine.ts).

- **Module:** `glass` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/glass-input`, or `npx create-bodyshell add glass-input` in a project made by create-bodyshell
- **Import:** `import GlassInput from '@/components/ui/bodyshell/GlassInput.vue'`
- **Brings along:** `glass-stage`

## Example

```vue
<GlassStage class="glass-demo">
  <div class="glass-backdrop" aria-hidden="true">
    <div
      class="glass-shape"
      style="top: 24px; left: 12%; width: 64px; height: 64px; border-radius: 50%; background: hsl(var(--accent))"
    />
    <div
      class="glass-shape"
      style="
        right: 10%;
        bottom: 32px;
        width: 112px;
        height: 48px;
        border-radius: 999px;
        background: hsl(var(--danger));
      "
    />
  </div>
  <form class="glass-subscribe" novalidate @submit.prevent="subscribe">
    <GlassInput
      class="glass-subscribe__field"
      name="email"
      type="email"
      required
      autocomplete="email"
      :label="t('gallery.glassDemo.input.label')"
      :placeholder="t('gallery.glassDemo.input.placeholder')"
      :clear-label="t('gallery.glassDemo.input.clear')"
      :invalid-message="invalidEmail"
      @input="subscribed = false"
    >
      <template #icon><Mail aria-hidden="true" /></template>
    </GlassInput>
    <GlassButton type="submit" :cover="0.6" class="glass-subscribe__button">
      <GlassSwap
        :text="subscribed ? t('gallery.glassDemo.input.subscribed') : t('gallery.glassDemo.input.subscribe')"
      />
    </GlassButton>
  </form>
</GlassStage>
```

From [`templates/vue/src/pages/gallery/GalleryGlassDemos.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryGlassDemos.vue#L809), where it builds and runs; the names it uses without defining them come from that page.

## GlassInput

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | `undefined` | The field's name, shown above it. |
| `clearLabel` | `string` | required | The clear button's accessible name. |
| `invalidMessage` | `(validity: ValidityState) => string` | `undefined` | The message shown when the browser finds the value invalid (on a form's submit): the field shakes and it rises under the field. |
| `modelValue` | `string` | `undefined` | The text, when the page holds it (v-model). |
| `id` | `string` | `undefined` |  |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string` |  |

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `icon` |  | An icon at the start of the field. |
