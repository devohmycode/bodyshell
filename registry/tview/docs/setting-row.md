# Setting row

A setting (Field): a label and, beside it, the control that sets it or the text that shows it, the control going under the label when the two do not fit side by side; the label takes the focus style while its control has the focus.

## Installing

```bash
npx create-bodyshell add setting-row                 # in a project made by create-bodyshell (tview)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/tview/setting-row.json   # in any github.com/rivo/tview v0.42.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `internal/components/field.go`
- `internal/components/field_test.go`
- the components it uses: [radio-group](radio-group.md)

## Example

From `internal/ui/appearance.go`, line 64:

```go
column := labelColumn(func() []string { return a.labels })
for _, body := range []tview.Primitive{a.theme, a.language, a.symbols, a.colours, a.file} {
	a.fields = append(a.fields, components.NewField(th, body, column))
	a.hints = append(a.hints, components.NewText(th, theme.RoleMuted, "").SetIndent(2))
}
a.fields[4].SetNeed(10) // a path is cut on its left rather than wrapped
```
