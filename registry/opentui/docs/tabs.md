# Tabs

Tabs: ← → (or h l), Home and End change the open tab, and so does a click on one; the page shows what belongs to it.

## Installing

```bash
npx create-bodyshell add tabs                 # in a project made by create-bodyshell (opentui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/opentui/tabs.json   # in any @opentui/core 0.9.13 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/tabs.tsx`

## Example

From `src/pages/components.tsx`, line 107:

```tsx
<Tabs tabs={[t('gallery.lists'), t('gallery.inputs'), t('gallery.feedback')]} selected={tab} onChange={setTab} focused={isFocused(0)} />
```
