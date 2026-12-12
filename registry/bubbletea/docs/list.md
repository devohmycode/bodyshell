# Selectable list

A selectable list, on Bubbles' list (List): ↑ ↓ (k j), Home and End move the cursor, Enter or Space chooses the item under it; the cursor's row is in the accent while the list has the focus.

## Installing

```bash
npx create-bodyshell add list                 # in a project made by create-bodyshell (bubbletea)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/bubbletea/list.json   # in any charm.land/bubbletea/v2 v2.2.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `internal/components/list.go`
- `internal/components/list_test.go`
- the Go module `charm.land/bubbles/v2` v2.2.2

## Example

From `internal/ui/gallery.go`, line 223:

```go
note := c.T("gallery.list.none")
if n := g.list.Chosen(); n >= 0 {
	note = c.Tf("gallery.list.chosen", c.T(galleryItems[n]))
}
section(gList, c.T("gallery.list"), strings.Split(g.list.View(t, min(w, 30), g.focus == gList, c.T), "\n"), note)
```
