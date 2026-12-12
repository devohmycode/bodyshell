# Tabs

Tabs: ← → (or h l), Home and End change the open tab; the page shows what belongs to it.

## Installing

```bash
npx create-bodyshell add tabs                 # in a project made by create-bodyshell (ink)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ink/tabs.json   # in any ink ^8.0.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/tabs.tsx`

## Example

From `src/pages/components.tsx`, line 112:

```tsx
<Tabs tabs={[t('gallery.lists'), t('gallery.inputs'), t('gallery.feedback')]} selected={tab} onChange={setTab} focused={isFocused(0)} />
```
