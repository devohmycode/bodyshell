# Checkbox

A yes or no applied later, as in a form: WinUI's CheckBox, on, off or mixed (IsThreeState).

## Installing

```bash
npx create-bodyshell add checkbox                 # in a project made by create-bodyshell (winui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/winui/checkbox.json   # in any Microsoft.WindowsAppSDK [2.7.0,3.0.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings


## Example

From `src/Bodyshell/Views/Pages/ComponentsPage.xaml`, line 140:

```xaml
<!-- The first box is mixed while some of the boxes under it are on. -->
<StackPanel>
    <CheckBox
        x:Name="AllAlerts"
        Click="AllAlerts_Click"
        Content="{x:Bind Loc.Get('gallery.checkbox.all')}"
        IsChecked="{x:Null}"
        IsThreeState="True" />
    <StackPanel Margin="28,0,0,0">
        <CheckBox x:Name="MessageAlerts" Click="AlertOption_Click" Content="{x:Bind Loc.Get('gallery.checkbox.messages')}" IsChecked="True" />
        <CheckBox x:Name="MentionAlerts" Click="AlertOption_Click" Content="{x:Bind Loc.Get('gallery.checkbox.mentions')}" />
    </StackPanel>
    <CheckBox Content="{x:Bind Loc.Get('gallery.checkbox.disabled')}" IsChecked="True" IsEnabled="False" />
</StackPanel>
```
