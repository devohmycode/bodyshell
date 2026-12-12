# Selectable list

A selectable list, tview's List in the app's look (List): ↑ ↓ (k j), Home and End move the cursor, Enter, Space or a click chooses the item under it; the cursor's row is in the accent while the list has the focus.

## Installing

```bash
npx create-bodyshell add list                 # in a project made by create-bodyshell (tview)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/tview/list.json   # in any github.com/rivo/tview v0.42.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `internal/components/list.go`
- `internal/components/list_test.go`

## Example

From `internal/ui/gallery.go`, line 167:

```go
g.list.SetItems(items)
g.listNote.SetText(c.T("gallery.list.none"))
if n := g.list.Chosen(); n >= 0 {
	g.listNote.SetText(c.Tf("gallery.list.chosen", items[n]))
}
```
