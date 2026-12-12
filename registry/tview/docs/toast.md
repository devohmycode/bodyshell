# Toast

A notification (Toast): a short message in a box over the bottom right corner of the screen, its border in the colour of its kind, that goes away by itself after three seconds; a new one replaces the one on screen, and it never takes the focus.

## Installing

```bash
npx create-bodyshell add toast                 # in a project made by create-bodyshell (tview)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/tview/toast.json   # in any github.com/rivo/tview v0.42.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `internal/components/toast.go`
- `internal/components/toast_test.go`

## Example

From `internal/ui/gallery.go`, line 140:

```go
g.notify.SetSelectedFunc(func() { c.Notify(c.T("gallery.toast.text"), components.Info) })
```
