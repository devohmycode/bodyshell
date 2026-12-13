# Dialog

A dialog drawn over the screen and sized on its text (Dialog): a title, paragraphs or rows of a key and what it does, and buttons; ← → or Tab move between the buttons, Enter, Space or a click presses one, Esc closes it without a choice, and the button of a dialog that deletes something is in the danger colour.

## Installing

```bash
npx create-bodyshell add dialog                 # in a project made by create-bodyshell (tview)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/tview/dialog.json   # in any github.com/rivo/tview v0.42.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `internal/components/dialog.go`
- `internal/components/dialog_test.go`
- the components it uses: [button](button.md)

## Example

From `internal/ui/gallery.go`, line 104:

```go
g.ask.SetSelectedFunc(func() {
	d := components.NewDialog(th, 56).SetTitle(c.T("gallery.dialog.title")).SetText(c.T("gallery.dialog.text")).
		SetButtons([]string{c.T("dialog.cancel"), c.T("gallery.dialog.confirm")}, 0, true)
	c.Ask(d, func(button int) {
		g.verdict = i18n.Key("gallery.dialog.kept")
		if button == 1 {
			g.verdict = i18n.Key("gallery.dialog.deleted")
		}
		g.Refresh(c)
	})
})
```
