# Checkbox

A checkbox, tview's Checkbox in the app's look (Checkbox), `[✓] Send me a weekly summary` (`[x]` in ASCII): Enter, Space or a click ticks and unticks it.

## Installing

```bash
npx create-bodyshell add checkbox                 # in a project made by create-bodyshell (tview)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/tview/checkbox.json   # in any github.com/rivo/tview v0.42.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `internal/components/checkbox.go`
- `internal/components/checkbox_test.go`

## Example

From `internal/ui/gallery.go`, line 197:

```go
g.checkbox.SetText(c.T("gallery.checkbox.label"))
```
