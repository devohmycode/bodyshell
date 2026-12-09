# Tabs

Tabs over panels, with a marker that slides to the chosen one: a line under it, or a fill behind it. After the Tabs of beUI (MIT), on Base UI.

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/tabs`, or `npx create-bodyshell add tabs` in a project made by create-bodyshell
- **Import:** `import { Tabs, TabsList, TabsTab, TabsPanel } from "@/components/ui/bodyshell/tabs"`

## Example

```tsx
<Tabs defaultValue="summary">
  <TabsList aria-label={texts.projectViews}>
    <TabsTab value="summary">{texts.views.summary}</TabsTab>
    <TabsTab value="activity">{texts.views.activity}</TabsTab>
    <TabsTab value="files">{texts.views.files}</TabsTab>
    <TabsTab value="archive" disabled>
      {texts.views.archive}
    </TabsTab>
  </TabsList>
  <TabsPanel value="summary" className="text-sm text-muted-foreground">
    {texts.panels.summary}
  </TabsPanel>
  <TabsPanel value="activity" className="text-sm text-muted-foreground">
    {texts.panels.activity}
  </TabsPanel>
  <TabsPanel value="files" className="text-sm text-muted-foreground">
    {texts.panels.files}
  </TabsPanel>
</Tabs>
```

From [`templates/react/src/pages/gallery/MoreSections.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/MoreSections.tsx#L250), where it builds and runs; the names it uses without defining them come from that page.

## Tabs

It takes the props of `TabsPrimitive.Root.Props` (from `@base-ui/react/tabs`).

## TabsList

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `"line" \| "pill"` | `"line"` |  |
| `activateOnFocus` | `TabsPrimitive.List.Props["activateOnFocus"]` | `true` |  |

It also takes the props of `TabsPrimitive.List.Props` (from `@base-ui/react/tabs`).

## TabsTab

It takes the props of `TabsPrimitive.Tab.Props` (from `@base-ui/react/tabs`).

## TabsPanel

It takes the props of `TabsPrimitive.Panel.Props` (from `@base-ui/react/tabs`).
