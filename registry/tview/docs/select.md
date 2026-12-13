# Select

A dropdown, tview's DropDown in the app's look (Select), `[ English              ▾ ]`: Enter or Space opens its list, where ↑ ↓ move and Enter chooses, and ← → change the choice without opening it; letters stay the shell's, where tview would search the list.

## Installing

```bash
npx create-bodyshell add select                 # in a project made by create-bodyshell (tview)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/tview/select.json   # in any github.com/rivo/tview v0.42.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `internal/components/select.go`
- `internal/components/select_test.go`

## Example

From `internal/ui/appearance.go`, line 90:

```go
a.language.SetChangedFunc(func(i int) {
	c.Change(func(s *settings.Settings) { s.Language = languageChoices[i][0] })
})
```
