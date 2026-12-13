# Spinner

A turning circle that says something is loading; a screen reader hears the word given in `labels`.

## Installing

```bash
npx create-bodyshell add spinner                 # in a project made by create-bodyshell (solid)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/solid/spinner.json   # in any solid-js 1.9.20 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/spinner.tsx`
- the npm package `cn` 0.5.2
- the npm package `lucide-solid` 1.87.0

## Example

From `src/pages/gallery/InterfaceSections.tsx`, line 138:

```tsx
<Button
  variant="outline"
  disabled={busy()}
  onClick={() => {
    setBusy(true);
    window.setTimeout(() => setBusy(false), 1500);
  }}
>
  <Show when={busy()}>
    <Spinner labels={t().ui.spinner} data-icon="inline-start" />
  </Show>
  {busy() ? t().gallery.buttons.running : t().gallery.buttons.start}
</Button>
```
