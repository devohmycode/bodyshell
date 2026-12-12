# Table

A table in a titled box with a header row, on Terminal.Gui's TableView (DataTable): ↑ ↓ (k j), Home and End move the selected row, a click selects the row under it.

## Installing

```bash
npx create-bodyshell add table                 # in a project made by create-bodyshell (terminalgui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/terminalgui/table.json   # in any Terminal.Gui [2.6.0,2.7.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Components/DataTable.cs`

## Example

From `src/Bodyshell/Pages/ComponentsPage.cs`, line 56:

```csharp
Table = Control(new DataTable(
    Theme,
    I18n.T("gallery.table.title"),
    [I18n.T("gallery.table.file"), I18n.T("gallery.table.lines"), I18n.T("gallery.table.kind")],
    Files));
Append(Table, height: Files.Length + 4, width: 48);
```
