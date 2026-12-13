# Tabs

Tabs over panels, with a marker that slides to the chosen one: a line under it, or a fill behind it.

## Installing

```bash
npx create-bodyshell add tabs                 # in a project made by create-bodyshell (solid)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/solid/tabs.json   # in any solid-js 1.9.20 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/tabs.tsx`
- the npm package `@kobalte/core` 0.13.15
- the npm package `class-variance-authority` 0.7.1
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/MoreSections.tsx`, line 352:

```tsx
<Tabs defaultValue="summary">
  <TabsList aria-label={t().gallery.choices.projectViews}>
    <TabsTab value="summary">{t().gallery.choices.summary}</TabsTab>
    <TabsTab value="activity">{t().gallery.choices.activity}</TabsTab>
    <TabsTab value="files">{t().gallery.choices.files}</TabsTab>
    <TabsTab value="archive" disabled>
      {t().gallery.choices.archive}
    </TabsTab>
  </TabsList>
  <TabsPanel value="summary" class="text-sm text-muted-foreground">
    {t().gallery.choices.summaryText}
  </TabsPanel>
  <TabsPanel value="activity" class="text-sm text-muted-foreground">
    {t().gallery.choices.activityText}
  </TabsPanel>
  <TabsPanel value="files" class="text-sm text-muted-foreground">
    {t().gallery.choices.filesText}
  </TabsPanel>
</Tabs>
```
