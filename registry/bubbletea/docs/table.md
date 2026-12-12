# Table

A table with a header row and a cursor row, on Bubbles' table (Table): ↑ ↓ (k j), Home, End, PgUp and PgDn move the cursor; its titles and cells are given when it is drawn, so that they follow the language.

## Installing

```bash
npx create-bodyshell add table                 # in a project made by create-bodyshell (bubbletea)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/bubbletea/table.json   # in any charm.land/bubbletea/v2 v2.2.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `internal/components/table.go`
- `internal/components/table_test.go`
- the Go module `charm.land/bubbles/v2` v2.2.2

## Example

From `internal/ui/gallery.go`, line 231:

```go
name := max(8, min(16, w-26))
g.table.SetRows([]components.Column{
	{Title: c.T("gallery.col.name"), Width: name}, {Title: c.T("gallery.col.size"), Width: 8},
	{Title: c.T("gallery.col.modified"), Width: 12},
}, []components.Row{
	{"notes.md", "4 KB", c.T("gallery.when.today")},
	{"report.pdf", "1.2 MB", c.T("gallery.when.yesterday")},
	{"photo.png", "860 KB", c.Tf("gallery.when.days", 3)},
	{"budget.xlsx", "38 KB", c.Tf("gallery.when.days", 5)},
	{"talk.mp4", "48 MB", c.Tf("gallery.when.days", 9)},
	{"README.md", "2 KB", c.Tf("gallery.when.days", 12)},
})
section(gTable, c.T("gallery.table"), strings.Split(g.table.View(t, g.focus == gTable), "\n"), "")
```
