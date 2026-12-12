# Spinner

A spinner: a turning mark before a label while something runs. Stopped, it shows the label alone. It turns on the renderer's animation clock, which draws a frame only when a mark is due.

## Installing

```bash
npx create-bodyshell add spinner                 # in a project made by create-bodyshell (opentui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/opentui/spinner.json   # in any @opentui/core 0.9.13 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/spinner.tsx`

## Example

From `src/pages/components.tsx`, line 176:

```tsx
<Spinner active={running} label={running ? `${t('gallery.working')}${sym.ellipsis}` : t('gallery.stopped', { key: t('key.space') })} />
```
