# Button

A button, tview's Button in the app's look (Button), `[ Label ]`, on the accent while it has the focus (in reverse video without colours): Enter, Space or a click presses it.

## Installing

```bash
npx create-bodyshell add button                 # in a project made by create-bodyshell (tview)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/tview/button.json   # in any github.com/rivo/tview v0.42.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `internal/components/button.go`
- `internal/components/button_test.go`

## Example

From `internal/ui/appearance.go`, line 98:

```go
a.restore.SetSelectedFunc(func() {
	c.Change(func(s *settings.Settings) {
		d := settings.Defaults()
		s.Theme, s.Symbols = d.Theme, d.Symbols
	})
	c.Notify(c.T("appearance.restored"), components.Success)
})
```
