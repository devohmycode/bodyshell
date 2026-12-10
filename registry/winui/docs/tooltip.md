# Tooltip

A short text about a control: WinUI's ToolTipService.ToolTip, shown on hover and on keyboard focus after a short delay.

## Installing

```bash
npx create-bodyshell add tooltip                 # in a project made by create-bodyshell (winui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/winui/tooltip.json   # in any Microsoft.WindowsAppSDK [2.7.0,3.0.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings


## Example

From `src/Bodyshell/Views/Pages/ComponentsPage.xaml`, line 341:

```xaml
<!-- Shows on hover and on keyboard focus, after a short delay; Escape hides it. -->
<Button Content="{x:Bind Loc.Get('gallery.tooltip.button')}" ToolTipService.ToolTip="{x:Bind Loc.Get('gallery.tooltip.text')}" />
```
