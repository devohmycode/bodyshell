# List

A list of items to pick from, one or several, each with an optional icon, a line under it and a detail at its end; the selection shows in the theme's accent.

## Installing

```bash
npx create-bodyshell add list                 # in a project made by create-bodyshell (solid)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/solid/list.json   # in any solid-js 1.9.20 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/list.tsx`
- the npm package `@kobalte/core` 0.13.15
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/CollectionSections.tsx`, line 79:

```tsx
<List
  aria-label={t().gallery.collections.folders}
  defaultValue={["inbox"]}
  options={FOLDERS.map((folder) => ({
    value: folder,
    label: t().gallery.collections.folderNames[folder],
    icon: FOLDER_ICONS[folder],
    detail: UNREAD[folder] === 0 ? undefined : String(UNREAD[folder]),
    disabled: folder === "trash",
  }))}
  onOpen={(folder) => setOpened(folder as (typeof FOLDERS)[number])}
/>
<p role="status" class="min-h-4 text-xs text-muted-foreground">
  <Show when={opened()} fallback={t().gallery.collections.openHint}>
    {(folder) => (
      <>{t().gallery.collections.opened(t().gallery.collections.folderNames[folder()])}</>
    )}
  </Show>
</p>
```
