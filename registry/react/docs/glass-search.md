# Glass search

A search field of liquid glass on a GlassStage. Left empty under the pointer or the focus for 2 s, it lets its layers out of its end as a chain of droplets (press one to search only there); typing melts them back and the field grows down into its results. Up and down move through the results, Enter opens one, Escape clears the text, then the layer. Values from the liquid-glass kit (glass-search.tsx, BUD in engine.ts).

- **Module:** `glass` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/glass-search`, or `npx create-bodyshell add glass-search` in a project made by create-bodyshell
- **Import:** `import { GlassSearch } from "@/components/ui/bodyshell/glass-search"`
- **Brings along:** `glass-stage`

## Example

```tsx
<GlassStage className="flex h-[330px] items-start justify-center rounded-lg border pt-11">
  <Backdrop>
    <div className="absolute bottom-10 left-[16%] size-20 rounded-full bg-chart-1" />
    <div className="absolute right-[12%] bottom-6 h-24 w-36 rotate-6 rounded-3xl bg-chart-2" />
  </Backdrop>
  <GlassSearch
    layers={layers}
    label={texts.label}
    placeholder={opened ? texts.opened(opened) : texts.placeholder}
    resultsLabel={texts.results}
    emptyText={texts.none}
    onRun={(item) => setOpened(item.label)}
  />
</GlassStage>
```

From [`templates/react/src/pages/gallery/GlassGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/GlassGallery.tsx#L490), where it builds and runs; the names it uses without defining them come from that page.

## GlassSearch

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `layers` | `readonly GlassSearchLayer[]` | required |  |
| `label` | `string` | required | The field's accessible name. |
| `placeholder` | `string` |  |  |
| `resultsLabel` | `string` | required | The results' accessible name. |
| `emptyText` | `ReactNode` | required | What shows when nothing matches. |
| `onRun` | `(item: { readonly label: string; readonly description?: string }, layer: GlassSearchLayer…` |  | A result was opened (Enter, or a press on it). |
| `className` | `string` |  |  |

## Types

The same file exports them.

### GlassSearchLayer

A place to search in: its name and icon (its droplet), and what it holds.

| Field | Type | Description |
| --- | --- | --- |
| `value` | `string` |  |
| `label` | `string` |  |
| `icon` | `ReactNode` |  |
| `items` | `readonly { readonly label: string; readonly description?: string }[]` |  |
