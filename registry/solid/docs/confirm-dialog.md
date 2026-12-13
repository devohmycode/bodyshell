# Confirm dialog

A dialog that asks before an action that changes things for good, and closes once the action succeeds.

## Installing

```bash
npx create-bodyshell add confirm-dialog                 # in a project made by create-bodyshell (solid)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/solid/confirm-dialog.json   # in any solid-js 1.9.20 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/confirm-dialog.tsx`
- the components it uses: [button](button.md), [dialog](dialog.md)

## Example

From `src/pages/gallery/InterfaceSections.tsx`, line 373:

```tsx
<ConfirmDialog
  trigger={t().gallery.overlays.deleteProject}
  title={t().gallery.overlays.deleteTitle}
  description={t().gallery.overlays.deleteText}
  confirm={t().gallery.overlays.delete}
  destructive
  pending={pending()}
  error={undefined}
  onConfirm={async () => {
    setPending(true);
    await new Promise((resolve) => window.setTimeout(resolve, 600));
    setPending(false);
    setRemoved(true);
    return true;
  }}
  labels={t().ui.confirm}
/>
```
