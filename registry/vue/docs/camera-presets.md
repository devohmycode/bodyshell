# Camera presets

Camera moves for a generation, in tiles that play the move under the pointer or the focus, with an intensity. The moves come from shared/generation.ts; when the model takes none, the tiles are greyed.

- **Module:** `generate` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/camera-presets`, or `npx create-bodyshell add camera-presets` in a project made by create-bodyshell
- **Import:** `import CameraPresets from '@/components/ui/bodyshell/CameraPresets.vue'`
- **Brings along:** `slider-control`

## Example

```vue
<CameraPresets v-model="settings.camera" :disabled="!takes(model, 'camera')" />
```

From [`templates/vue/src/pages/gallery/GalleryGenerate.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryGenerate.vue#L268), where it builds and runs; the names it uses without defining them come from that page.

## CameraPresets

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `disabled` | `boolean` |  | When the model takes no camera move. |
| `modelValue` (`v-model`) | `CameraChoice \| null` | required |  |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: CameraChoice \| null` |  |

## Texts

It reads the vue-i18n keys `generation.camera.camera`, `generation.camera.intensity`, `generation.camera.moves.…`, `generation.camera.none`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
