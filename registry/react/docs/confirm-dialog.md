# Confirm dialog

A dialog that asks before an action that changes things for good, and closes once the action succeeds.

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/confirm-dialog`, or `npx create-bodyshell add confirm-dialog` in a project made by create-bodyshell
- **Import:** `import { ConfirmDialog } from "@/components/ui/bodyshell/confirm-dialog"`
- **Brings along:** `button`, `dialog`

## Example

```tsx
<ConfirmDialog
  trigger={<Button variant="destructive">{texts.deleteProject}</Button>}
  title={texts.deleteTitle}
  description={texts.deleteText}
  confirm={texts.delete}
  destructive
  pending={pending}
  error={undefined}
  onConfirm={async () => {
    setPending(true);
    await new Promise((resolve) => window.setTimeout(resolve, 600));
    setPending(false);
    setRemoved(true);
    return true;
  }}
  labels={confirmLabels}
/>
```

From [`templates/react/src/pages/ComponentsPage.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/ComponentsPage.tsx#L352), where it builds and runs; the names it uses without defining them come from that page.

## ConfirmDialog

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `trigger` | `ReactElement` |  | The element that opens the dialog, such as a button; without one, `open` says. |
| `open` | `boolean` |  |  |
| `onOpenChange` | `(open: boolean) => void` |  |  |
| `title` | `ReactNode` | required |  |
| `description` | `ReactNode` | required |  |
| `children` | `ReactNode` |  |  |
| `confirm` | `ReactNode` | required | The label of the button that does it. |
| `destructive` | `boolean` | `false` | It cannot be undone: the button says so by its colour. |
| `onConfirm` | `() => Promise<boolean>` | required | Resolves to whether it worked. |
| `pending` | `boolean` | required |  |
| `error` | `string \| undefined` | required | Why the action failed, in the reader's language. |
| `labels` | `{ readonly cancel: string; readonly close: string }` | required |  |

## Texts

Its `labels` property takes `cancel`, `close`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
