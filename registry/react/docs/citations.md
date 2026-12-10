# Citations

An answer tied to its sources: small numbered marks in the text, and under it a list that folds. A press on a mark opens the list and picks out its source. After the Citations of beUI (MIT), on this folder's collapsible.

- **Module:** `agents` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/citations`, or `npx create-bodyshell add citations` in a project made by create-bodyshell
- **Import:** `import { Citations, CitationMarker, CitationSources } from "@/components/ui/bodyshell/citations"`
- **Brings along:** `collapsible`

## Example

```tsx
<Citations>
  <p className="text-sm leading-6">
    {texts.evidence.contrast}
    <CitationMarker
      sourceId="wcag"
      index={1}
      label={texts.evidence.source(1, sources[0]?.title ?? "")}
    />.{" "}
    {texts.evidence.oklch}
    <CitationMarker
      sourceId="oklch"
      index={2}
      label={texts.evidence.source(2, sources[1]?.title ?? "")}
    />,{" "}
    {texts.evidence.motion}
    <CitationMarker sourceId="motion" index={3} label={texts.evidence.source(3, sources[2]?.title ?? "")} />.
  </p>
  <CitationSources title={texts.evidence.sourcesTitle} sources={sources} />
</Citations>
```

From [`templates/react/src/pages/gallery/AgentsGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/AgentsGallery.tsx#L621), where it builds and runs; the names it uses without defining them come from that page.

## Citations

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `defaultOpen` | `boolean` | `false` |  |
| `className` | `string` |  |  |
| `children` | `React.ReactNode` | required |  |

## CitationMarker

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `sourceId` | `string` | required |  |
| `index` | `number` | required | The number shown, as in the list. |
| `label` | `string` | required |  |
| `className` | `string` |  |  |

## CitationSources

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `string` | required |  |
| `sources` | `ReadonlyArray<CitationSource>` | required |  |
| `className` | `string` |  |  |

## Types

The same file exports them.

### CitationSource

| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` |  |
| `title` | `string` |  |
| `url` | `string` |  |
| `site?` | `string` | The site's name, shown beside the title. Default: the address's host. |
