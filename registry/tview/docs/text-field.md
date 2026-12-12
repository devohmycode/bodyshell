# Text field

A one-line text field, tview's InputField in the app's look (TextField), with a placeholder while it is empty: while it has the focus it takes every key but Tab, Esc, ↑ ↓, PgUp, PgDn, Ctrl+B and Ctrl+C, which the shell keeps.

## Installing

```bash
npx create-bodyshell add text-field                 # in a project made by create-bodyshell (tview)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/tview/text-field.json   # in any github.com/rivo/tview v0.42.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `internal/components/textfield.go`
- `internal/components/textfield_test.go`

## Example

From `internal/ui/gallery.go`, line 188:

```go
g.fieldLabel.SetText(c.T("gallery.field.label"))
g.field.SetPlaceholder(c.T("gallery.field.placeholder"))
g.fieldNote.SetText(c.T("gallery.field.empty"))
if v := g.field.GetText(); v != "" {
	g.fieldNote.SetText(c.Tf("gallery.field.echo", v))
}
```
