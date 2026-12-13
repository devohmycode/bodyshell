# Dialog

A dialog: a framed box over the screen with a title, a body and buttons. ← → or Tab move between the buttons, Enter or Space presses the chosen one, Esc cancels; a click presses a button.

## Installing

```bash
npx create-bodyshell add dialog                 # in a project made by create-bodyshell (opentui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/opentui/dialog.json   # in any @opentui/core 0.9.13 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/dialog.tsx`

## Example

From `src/pages/components.tsx`, line 87:

```tsx
const confirmDelete = () =>
  openDialog({
    title: t('gallery.deleteTitle'),
    message: t('gallery.deleteBody'),
    actions: [t('gallery.cancel'), t('gallery.deleteConfirm')],
    initial: 0,
    danger: 1,
    onClose: (choice) => notify(choice === 1 ? t('gallery.deleted') : t('gallery.kept'), choice === 1 ? 'danger' : 'accent'),
  });
```

From `src/shell/app.tsx`, line 330:

```tsx
<Dialog
  title={dialog.title}
  width={confirmWidth}
  actions={dialog.actions}
  initial={dialog.initial ?? 0}
  danger={dialog.danger}
  onChoose={closeDialog}
  onCancel={() => closeDialog(null)}
>
  <T width={confirmWidth - 4}>{dialog.message}</T>
</Dialog>
```
