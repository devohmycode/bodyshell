# Switch

An on or off applied at once, as for a setting: WinUI's ToggleSwitch, which says its state in words.

## Installing

```bash
npx create-bodyshell add switch                 # in a project made by create-bodyshell (winui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/winui/switch.json   # in any Microsoft.WindowsAppSDK [2.7.0,3.0.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings


## Example

From `src/Bodyshell/Views/Pages/ComponentsPage.xaml`, line 160:

```xaml
<StackPanel Orientation="Horizontal" Spacing="48">
    <ToggleSwitch
        Header="{x:Bind Loc.Get('gallery.switch.label')}"
        IsOn="True"
        OffContent="{x:Bind Loc.Get('gallery.switch.off')}"
        OnContent="{x:Bind Loc.Get('gallery.switch.on')}" />
    <ToggleSwitch
        Header="{x:Bind Loc.Get('gallery.switch.disabled')}"
        IsEnabled="False"
        OffContent="{x:Bind Loc.Get('gallery.switch.off')}"
        OnContent="{x:Bind Loc.Get('gallery.switch.on')}" />
</StackPanel>
```
