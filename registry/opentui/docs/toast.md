# Toast

A notification (a toast): a short message in a framed box that the shell shows over the bottom right of the content and takes away by itself after a few seconds (useToast).

## Installing

```bash
npx create-bodyshell add toast                 # in a project made by create-bodyshell (opentui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/opentui/toast.json   # in any @opentui/core 0.9.13 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/toast.tsx`

## Example

From `src/pages/components.tsx`, line 181:

```tsx
<Button label={t('gallery.notify')} onPress={() => notify(t('gallery.notified'), 'success')} focused={isFocused(3)} />
```

From `src/shell/app.tsx`, line 320:

```tsx
<Toast message={toast.message} tone={toast.tone} maxWidth={toastMax} />
```
