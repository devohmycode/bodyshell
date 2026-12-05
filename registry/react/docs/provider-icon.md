# Provider icon

The mark of a model provider or of a coding tool: OpenAI, Claude, Gemini, Cursor… beside a model's name, a usage bar or a menu entry. A provider the list does not know gets its initial in a small tile. After the Model logos of assistant-ui (MIT), with the marks of Lobe Icons (MIT).

- **Module:** `agents` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/provider-icon`, or `npx create-bodyshell add provider-icon` in a project made by create-bodyshell
- **Import:** `import { ProviderIcon } from "@/components/ui/bodyshell/provider-icon"`

## Example

```tsx
<Row>
  {ids
    .filter((id) => PROVIDERS[id].color !== null)
    .map((id) => (
      <ProviderIcon key={id} provider={id} size={22} colored label={PROVIDERS[id].name} />
    ))}
  <ProviderIcon provider="Droid" size={22} label="Droid" />
  <ProviderIcon provider="Zed" size={22} label="Zed" />
</Row>
```

From [`templates/react/src/pages/gallery/UsageGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/UsageGallery.tsx#L165), where it builds and runs; the names it uses without defining them come from that page.

## ProviderIcon

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `provider` | `string` | required | The provider's id in `lib/providers.ts`: "openai", "claudecode", "cursor"… |
| `size` | `number` | `16` | Side of the icon, in pixels. |
| `colored` | `boolean` | `false` | Draws the mark in the provider's colour instead of the text's. |
| `label` | `string` |  | Says the provider's name; without it, the icon is for the eye only. |
| `className` | `string` |  |  |
