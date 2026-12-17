# List

A list of items to choose from, one at a time or several (`multiple`): the arrows, Home, End and first letters move, Enter or a double click opens. The selection shows in the accent colour. On the listbox pattern of WAI-ARIA, with one tab stop for the list.

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/list`, or `npx create-bodyshell add list` in a project made by create-bodyshell
- **Import:** `import { List } from "@/components/ui/bodyshell/list"`

## Example

```tsx
<div className="grid gap-4 sm:grid-cols-2">
  <div className="grid content-start gap-2">
    <Caption>{texts.oneHint(opened === undefined ? undefined : name(opened))}</Caption>
    <List
      items={visible}
      value={picked}
      onValueChange={setPicked}
      onOpen={setOpened}
      label={texts.documents}
      labels={t.ui.list}
      className="max-h-56"
    />
    <Row>
      <Button size="sm" variant="outline" onClick={() => setSwapped(!swapped)}>
        {texts.swap}
      </Button>
      <Button
        size="sm"
        variant="outline"
        onClick={() =>
          setHidden(hidden ? undefined : visible.find((item) => !picked.includes(item.value))?.value)
        }
      >
        {hidden ? texts.restoreRow : texts.hideRow}
      </Button>
    </Row>
  </div>
  <div className="grid content-start gap-2">
    <Caption>{texts.severalHint}</Caption>
    <List
      items={topicsOf(texts.topicItems)}
      value={topics}
      onValueChange={setTopics}
      multiple
      label={texts.notifyAbout}
      labels={t.ui.list}
    />
    <Caption>{texts.selected(topics.length)}</Caption>
  </div>
</div>
<List items={[]} value={[]} onValueChange={() => {}} label={texts.archived} labels={t.ui.list} />
```

From [`templates/react/src/pages/gallery/ControlsMore.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/ControlsMore.tsx#L807), where it builds and runs; the names it uses without defining them come from that page.

## List

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `ReadonlyArray<ListItem>` | required |  |
| `value` | `ReadonlyArray<string>` | required | The values of the selected items: one at most, unless `multiple`. |
| `onValueChange` | `(value: Array<string>) => void` | required |  |
| `multiple` | `boolean` | `false` | Several items can be selected: a click or Space toggles one, Shift with a click or the arrows adds a range, Ctrl+A takes them all. |
| `onOpen` | `(value: string) => void` |  | Called with an item's value on Enter or a double click. |
| `label` | `string` | required | Names the list for a screen reader. |
| `labels` | `ListLabels` | required |  |
| `className` | `string` |  | Give it a `max-h-*` and the items scroll inside. |

## Types

The same file exports them.

### ListItem

| Field | Type | Description |
| --- | --- | --- |
| `value` | `string` | Tells the item from the others: what the selection holds. |
| `label` | `string` |  |
| `description?` | `string` | A quiet line under the label. |
| `icon?` | `ReactNode` | Drawn before the label, such as a Lucide icon. |
| `disabled?` | `boolean` |  |

### ListLabels

| Field | Type | Description |
| --- | --- | --- |
| `empty` | `string` | Shown when there are no items. |

## Texts

Its `labels` property takes `empty`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
