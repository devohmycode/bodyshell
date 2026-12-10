# Sliding marker

A marker under the chosen option of a row of tabs or of a switch, an underline or a fill behind the label, which slides to the new option when the choice changes. It is drawn over the old box, then moves by `transform`. It is decoration: the options say which is chosen (`aria-selected`, `aria-current`). Its parent, which holds the options, must be positioned, and an option that should stand over a fill too. Rewritten for Decurion after the ModeSwitch of the user's Magic Patterns project, in CSS.

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/sliding-marker`, or `npx create-bodyshell add sliding-marker` in a project made by create-bodyshell
- **Import:** `import { SlidingMarker } from "@/components/ui/bodyshell/sliding-marker"`

## Example

```tsx
<div role="tablist" aria-label={texts.view} className="relative flex w-fit gap-1 border-b">
  {VIEWS.map((each) => (
    <button
      key={each}
      type="button"
      role="tab"
      aria-selected={view === each}
      onClick={() => setView(each)}
      className="rounded-t-md px-3 py-1.5 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring aria-selected:text-foreground"
    >
      {texts.views[each]}
    </button>
  ))}
  <SlidingMarker chosen={view} />
</div>
```

From [`templates/react/src/pages/ComponentsPage.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/ComponentsPage.tsx#L448), where it builds and runs; the names it uses without defining them come from that page.

## SlidingMarker

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `chosen` | `string` | required | The chosen option's key: the marker moves when it changes. |
| `selector` | `string` | `"[aria-selected='true']"` | Finds the chosen option in its parent. |
| `kind` | `MarkerKind` | `"underline"` |  |
| `className` | `string` |  |  |
