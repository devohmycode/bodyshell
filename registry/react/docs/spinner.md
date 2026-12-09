# Spinner

A turning circle that says something is loading; a screen reader hears the word given in `labels`.

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/spinner`, or `npx create-bodyshell add spinner` in a project made by create-bodyshell
- **Import:** `import { Spinner } from "@/components/ui/bodyshell/spinner"`

## Example

```tsx
<Row>
  <Badge>{texts.badges.new}</Badge>
  <Badge variant="secondary">{texts.badges.draft}</Badge>
  <Badge variant="outline">{texts.badges.archived}</Badge>
  <Badge variant="success">{texts.badges.published}</Badge>
  <Badge variant="warning">{texts.badges.pending}</Badge>
  <Badge variant="destructive">{texts.badges.error}</Badge>
  <Kbd className="px-1.5 text-xs max-sm:inline">Ctrl+B</Kbd>
  <Spinner labels={spinnerLabels} />
</Row>
```

From [`templates/react/src/pages/ComponentsPage.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/ComponentsPage.tsx#L276), where it builds and runs; the names it uses without defining them come from that page.

## Spinner

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `labels` | `{ readonly loading: string }` | required | What a screen reader says while it turns. |

It also takes the props of `React.ComponentProps<"svg">`.

## Texts

Its `labels` property takes `loading`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
