# Collapsible

A header that shows or hides what is under it: WinUI's Expander, opened with a click, Enter or Space.

## Installing

```bash
npx create-bodyshell add collapsible                 # in a project made by create-bodyshell (winui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/winui/collapsible.json   # in any Microsoft.WindowsAppSDK [2.7.0,3.0.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings


## Example

From `src/Bodyshell/Views/Pages/ComponentsPage.xaml`, line 492:

```xaml
<Expander HorizontalAlignment="Stretch" HorizontalContentAlignment="Left" Header="{x:Bind Loc.Get('gallery.collapsible.header')}">
    <StackPanel>
        <CheckBox Content="{x:Bind Loc.Get('gallery.collapsible.log')}" />
        <CheckBox Content="{x:Bind Loc.Get('gallery.collapsible.reports')}" IsChecked="True" />
    </StackPanel>
</Expander>
```
