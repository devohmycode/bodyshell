# Provider icon

The mark of a model provider or of a coding tool: OpenAI, Claude, Gemini, Cursor… beside a model's name, a usage bar or a menu entry. In the text's colour or, with `colored`, the provider's; an unknown one shows its initial. After the Logos of assistant-ui (MIT); the marks are the paths of Lobe Icons (MIT).

- **Module:** `agents` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/provider-icon`, or `npx create-bodyshell add provider-icon` in a project made by create-bodyshell
- **Import:** `import ProviderIcon from '@/components/ui/bodyshell/ProviderIcon.vue'`

## Example

```vue
<ProviderIcon v-for="id in colored" :key="id" :provider="id" :size="22" colored :label="PROVIDERS[id].name" />
<ProviderIcon provider="Droid" :size="22" label="Droid" />
<ProviderIcon provider="Zed" :size="22" label="Zed" />
```

From [`templates/vue/src/pages/gallery/GalleryUsage.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryUsage.vue#L172), where it builds and runs; the names it uses without defining them come from that page.

## ProviderIcon

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `provider` | `string` | required | The provider's id in `shared/providers.ts`: "openai", "claudecode", "cursor"… |
| `size` | `number` | `16` | Side of the icon, in pixels. |
| `colored` | `boolean` |  | Draws the mark in the provider's colour instead of the text's. |
| `label` | `string` |  | Says the provider's name; without it, the icon is for the eye only. |
