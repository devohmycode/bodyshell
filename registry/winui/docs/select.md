# Select

One choice from a drop-down list: WinUI's ComboBox, opened with Enter, Space or Alt+Down and closed with Escape.

## Installing

```bash
npx create-bodyshell add select                 # in a project made by create-bodyshell (winui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/winui/select.json   # in any Microsoft.WindowsAppSDK [2.7.0,3.0.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings


## Example

From `src/Bodyshell/Views/Pages/ComponentsPage.xaml`, line 189:

```xaml
<ComboBox MinWidth="200" Header="{x:Bind Loc.Get('gallery.density.title')}" SelectedIndex="1">
    <ComboBoxItem Content="{x:Bind Loc.Get('gallery.density.compact')}" />
    <ComboBoxItem Content="{x:Bind Loc.Get('gallery.density.comfortable')}" />
    <ComboBoxItem Content="{x:Bind Loc.Get('gallery.density.spacious')}" />
</ComboBox>
```
