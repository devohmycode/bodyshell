# Table

A table with a header that stays in place and a cursor row, tview's Table in the app's look (Table): ↑ ↓ (k j), Home and End move the cursor, a click takes a row; its titles and cells are given by the page, so that they follow the language.

## Installing

```bash
npx create-bodyshell add table                 # in a project made by create-bodyshell (tview)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/tview/table.json   # in any github.com/rivo/tview v0.42.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `internal/components/table.go`
- `internal/components/table_test.go`

## Example

From `internal/ui/gallery.go`, line 175:

```go
g.table.SetData(
	[]string{c.T("gallery.col.name"), c.T("gallery.col.size"), c.T("gallery.col.modified")},
	[][]string{
		{"notes.md", "4 KB", c.T("gallery.when.today")},
		{"report.pdf", "1.2 MB", c.T("gallery.when.yesterday")},
		{"photo.png", "860 KB", c.Tf("gallery.when.days", 3)},
		{"budget.xlsx", "38 KB", c.Tf("gallery.when.days", 5)},
		{"talk.mp4", "48 MB", c.Tf("gallery.when.days", 9)},
		{"README.md", "2 KB", c.Tf("gallery.when.days", 12)},
	})
```
