# Tabs

A row of tabs, one open at a time (Tabs): ← → open the tab before or after, round the row; the open one is underlined, in the accent while the tabs have the focus, the others are muted.

## Installing

```bash
npx create-bodyshell add tabs                 # in a project made by create-bodyshell (bubbletea)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/bubbletea/tabs.json   # in any charm.land/bubbletea/v2 v2.2.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `internal/components/tabs.go`
- `internal/components/tabs_test.go`

## Example

From `internal/ui/gallery.go`, line 260:

```go
labels := make([]string, len(galleryTabs))
for i, tab := range galleryTabs {
	labels[i] = c.T(tab[0])
}
tabBody := []string{g.tabs.View(t, labels, g.focus == gTabs)}
tabBody = append(tabBody, components.Style(components.Indent(components.Wrap(c.T(galleryTabs[g.tabs.Active][1]), w-2), 1), t.Text)...)
section(gTabs, c.T("gallery.tabs"), tabBody, "")
```
