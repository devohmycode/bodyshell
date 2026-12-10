# Radio group

One choice among a few, all in sight: WinUI's RadioButtons, one tab stop, moved and chosen with the arrows.

## Installing

```bash
npx create-bodyshell add radio-group                 # in a project made by create-bodyshell (winui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/winui/radio-group.json   # in any Microsoft.WindowsAppSDK [2.7.0,3.0.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings


## Example

From `src/Bodyshell/Views/Pages/ComponentsPage.xaml`, line 178:

```xaml
<RadioButtons Header="{x:Bind Loc.Get('gallery.sync.title')}" SelectedIndex="1">
    <RadioButton Content="{x:Bind Loc.Get('gallery.sync.always')}" />
    <RadioButton Content="{x:Bind Loc.Get('gallery.sync.wifi')}" />
    <RadioButton Content="{x:Bind Loc.Get('gallery.sync.never')}" />
</RadioButtons>
```
