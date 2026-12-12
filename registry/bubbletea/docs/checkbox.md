# Checkbox

A checkbox, `[✓] Send me a weekly summary` (`[x]` in ASCII): Checkbox keeps whether it is ticked, Enter or Space ticks and unticks it.

## Installing

```bash
npx create-bodyshell add checkbox                 # in a project made by create-bodyshell (bubbletea)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/bubbletea/checkbox.json   # in any charm.land/bubbletea/v2 v2.2.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `internal/components/checkbox.go`
- `internal/components/checkbox_test.go`

## Example

From `internal/ui/gallery.go`, line 256:

```go
section(gCheckbox, c.T("gallery.checkbox"), []string{g.checkbox.View(t, c.T("gallery.checkbox.label"), g.focus == gCheckbox)}, "")
```
