# Spinner

A spinner, on Bubbles' spinner (Spinner), one frame every tenth of a second while it turns, braille dots or `| / - \` in ASCII: Enter or Space starts and stops it.

## Installing

```bash
npx create-bodyshell add spinner                 # in a project made by create-bodyshell (bubbletea)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/bubbletea/spinner.json   # in any charm.land/bubbletea/v2 v2.2.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `internal/components/spinner.go`
- `internal/components/spinner_test.go`
- the Go module `charm.land/bubbles/v2` v2.2.2

## Example

From `internal/ui/gallery.go`, line 286:

```go
state := c.T("gallery.spinner.stopped")
if g.spinner.Running() {
	state = c.T("gallery.spinner.running") + t.Sym.Ellipsis
}
section(gSpinner, c.T("gallery.spinner"), []string{g.spinner.View(t) + " " + t.Text.Render(state)}, "")
```
