# Table

Rows and columns under a header that stays in sight, sorted from the header, a row selected with the mouse or the arrows; written on a ListView, as WinUI 3 has no data grid.

## Installing

```bash
npx create-bodyshell add table                 # in a project made by create-bodyshell (winui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/winui/table.json   # in any Microsoft.WindowsAppSDK [2.7.0,3.0.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Controls/DataTable.xaml`
- `Controls/DataTable.xaml.cs`
- 2 texts in `Strings/en-US/Resources.resw`
- 2 texts in `Strings/fr-FR/Resources.resw`

## Example

From `src/Bodyshell/Views/Pages/ComponentsPage.xaml`, line 261:

```xaml
<!-- Columns and rows are set in code: ComponentsPage.xaml.cs, ShowFiles. -->
<StackPanel Spacing="8">
    <controls:DataTable x:Name="FilesTable" Height="280" SelectionChanged="FilesTable_SelectionChanged" />
    <TextBlock x:Name="TableSelection" Style="{StaticResource HintTextStyle}" />
</StackPanel>
```
