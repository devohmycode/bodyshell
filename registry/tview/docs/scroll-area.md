# Scroll area

A column of primitives that scrolls (Scroll), the content of a page, which tview does not have: it draws the lines in view and cuts what falls outside its box, and keeps the control that has the focus in view with its group; the wheel scrolls it, and ↑ ↓, Home and End while none of its controls has the focus.

## Installing

```bash
npx create-bodyshell add scroll-area                 # in a project made by create-bodyshell (tview)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/tview/scroll-area.json   # in any github.com/rivo/tview v0.42.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `internal/components/scroll.go`
- `internal/components/scroll_test.go`
- the components it uses: [button](button.md)

## Example

From `internal/ui/gallery.go`, line 83:

```go
b := components.NewScroll(th).Add(g.title).Space().Add(g.intro)
section := func(control tview.Primitive) *components.Scroll {
	heading := components.NewText(th, theme.RoleTitle, "").FocusWith(control.HasFocus)
	g.headings = append(g.headings, heading)
	return b.Group().Space().Group().Add(heading)
}
section(g.list).AddLines(g.list, len(galleryItems)).Add(g.listNote)
section(g.table).AddLines(g.table, 5)
section(g.field).Add(g.fieldLabel).Add(g.field).Add(g.fieldNote)
section(g.checkbox).Add(g.checkbox)
section(g.tabs).Add(g.tabs)
section(g.ask).Add(g.ask).Add(g.askNote)
section(g.progress).Add(g.progress).Add(g.barNote)
section(g.spinner).Add(g.spinner)
section(g.notify).Add(g.notify)
g.body = b
```
