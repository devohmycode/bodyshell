# Toast

A notification (Toast): a short message in a box on the theme's surface, its border in the colour of its kind, that goes away by itself after three seconds; a new one replaces the one on screen.

## Installing

```bash
npx create-bodyshell add toast                 # in a project made by create-bodyshell (bubbletea)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/bubbletea/toast.json   # in any charm.land/bubbletea/v2 v2.2.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `internal/components/toast.go`
- `internal/components/toast_test.go`

## Example

From `internal/ui/gallery.go`, line 147:

```go
return c.Notify(c.T("gallery.toast.text"), components.Info), true
```
