# Radio group

A choice among a few options side by side, as radio buttons (Choice), `( ) System   (•) Dark   ( ) Light`: ← → move to the option before or after, round the row, Enter or Space to the next one, and a click takes the one under the pointer.

## Installing

```bash
npx create-bodyshell add radio-group                 # in a project made by create-bodyshell (tview)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/tview/radio-group.json   # in any github.com/rivo/tview v0.42.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `internal/components/choice.go`
- `internal/components/choice_test.go`

## Example

From `internal/ui/appearance.go`, line 85:

```go
a.theme.SetChangedFunc(func(i int) {
	c.Change(func(s *settings.Settings) { s.Theme = themeChoices[i][0] })
})
```
