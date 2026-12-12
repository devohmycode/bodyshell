# Spinner

A spinner: a turning mark before a label while something runs. Stopped, it shows the label alone.

## Installing

```bash
npx create-bodyshell add spinner                 # in a project made by create-bodyshell (ink)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ink/spinner.json   # in any ink ^8.0.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/spinner.tsx`

## Example

From `src/pages/components.tsx`, line 177:

```tsx
<Spinner active={running} label={running ? `${t('gallery.working')}${sym.ellipsis}` : t('gallery.stopped', { key: t('key.space') })} />
```
