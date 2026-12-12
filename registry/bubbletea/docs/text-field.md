# Text field

A one-line text field, `[ text ]`, on Bubbles' textinput (TextField), with a placeholder while it is empty: while it has the focus it takes every key but Tab, Esc, Ctrl+B and Ctrl+C, which the shell keeps.

## Installing

```bash
npx create-bodyshell add text-field                 # in a project made by create-bodyshell (bubbletea)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/bubbletea/text-field.json   # in any charm.land/bubbletea/v2 v2.2.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `internal/components/textfield.go`
- `internal/components/textfield_test.go`
- the Go module `charm.land/bubbles/v2` v2.2.2

## Example

From `internal/ui/gallery.go`, line 247:

```go
echo := c.T("gallery.field.empty")
if v := g.field.Value(); v != "" {
	echo = c.Tf("gallery.field.echo", v)
}
field := g.field.View(t, c.T("gallery.field.placeholder"), min(w, 40))
section(gField, c.T("gallery.field"), []string{t.Text.Render(c.T("gallery.field.label")), field}, echo)
```
