# Tabs

A row of tabs, one open at a time, with the text of the open one under it (Tabs): ← → open the tab before or after, round the row, a click opens the one under the pointer; the open one is underlined, in the focus style while the tabs have the focus.

## Installing

```bash
npx create-bodyshell add tabs                 # in a project made by create-bodyshell (tview)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/tview/tabs.json   # in any github.com/rivo/tview v0.42.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `internal/components/tabs.go`
- `internal/components/tabs_test.go`

## Example

From `internal/ui/gallery.go`, line 201:

```go
labels, texts := make([]string, len(galleryTabs)), make([]string, len(galleryTabs))
for i, tab := range galleryTabs {
	labels[i], texts[i] = c.T(tab[0]), c.T(tab[1])
}
g.tabs.SetTabs(labels, texts)
```
