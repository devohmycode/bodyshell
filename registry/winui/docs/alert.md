# Alert

A message inside the page: WinUI's InfoBar, info, success, warning or error with its icon, a title, a text and an optional action.

## Installing

```bash
npx create-bodyshell add alert                 # in a project made by create-bodyshell (winui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/winui/alert.json   # in any Microsoft.WindowsAppSDK [2.7.0,3.0.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings


## Example

From `src/Bodyshell/Views/Pages/ComponentsPage.xaml`, line 399:

```xaml
<StackPanel Spacing="8">
    <InfoBar IsClosable="False" IsOpen="True" Message="{x:Bind Loc.Get('gallery.alert.info_text')}" Severity="Informational" Title="{x:Bind Loc.Get('gallery.alert.info_title')}" />
    <InfoBar IsClosable="False" IsOpen="True" Message="{x:Bind Loc.Get('gallery.alert.success_text')}" Severity="Success" Title="{x:Bind Loc.Get('gallery.alert.success_title')}" />
    <InfoBar IsClosable="False" IsOpen="True" Message="{x:Bind Loc.Get('gallery.alert.warning_text')}" Severity="Warning" Title="{x:Bind Loc.Get('gallery.alert.warning_title')}" />
    <InfoBar IsClosable="False" IsOpen="True" Message="{x:Bind Loc.Get('gallery.alert.error_text')}" Severity="Error" Title="{x:Bind Loc.Get('gallery.alert.error_title')}">
        <InfoBar.ActionButton>
            <Button Content="{x:Bind Loc.Get('gallery.alert.retry')}" />
        </InfoBar.ActionButton>
    </InfoBar>
</StackPanel>
```
