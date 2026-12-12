# Dialog

A dialog drawn over the screen (Dialog): a title, paragraphs or rows of a key and what it does, and buttons; ← → or Tab move between the buttons, Enter or Space presses one, Esc closes it without a choice, and the last button of a dialog that deletes something is in the danger colour.

## Installing

```bash
npx create-bodyshell add dialog                 # in a project made by create-bodyshell (bubbletea)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/bubbletea/dialog.json   # in any charm.land/bubbletea/v2 v2.2.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `internal/components/dialog.go`
- `internal/components/dialog_test.go`

## Example

From `internal/ui/gallery.go`, line 193:

```go
g.dialog.Title = c.T("gallery.dialog.title")
g.dialog.Text = []string{c.T("gallery.dialog.text")}
g.dialog.Buttons = []string{c.T("dialog.cancel"), c.T("gallery.dialog.confirm")}
return g.dialog.View(c.Theme, min(width, 56), height)
```
