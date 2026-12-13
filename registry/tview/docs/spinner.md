# Spinner

A spinner with a text beside it (Spinner), braille dots or `| / - \` in ASCII: Enter or Space starts and stops it, its owner turning it at regular times.

## Installing

```bash
npx create-bodyshell add spinner                 # in a project made by create-bodyshell (tview)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/tview/spinner.json   # in any github.com/rivo/tview v0.42.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `internal/components/spinner.go`
- `internal/components/spinner_test.go`

## Example

From `internal/ui/gallery.go`, line 128:

```go
g.spinner.SetToggleFunc(func(running bool) {
	if g.stopSpinner != nil {
		g.stopSpinner()
		g.stopSpinner = nil
	}
	if running {
		g.stopSpinner = c.Every(spinnerEvery, g.spinner.Advance)
	}
	g.Refresh(c)
})
```
