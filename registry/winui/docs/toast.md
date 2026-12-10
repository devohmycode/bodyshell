# Toast

A notification that goes away by itself: ToastHost stacks InfoBars that stay while hovered or focused, never take the focus and are announced.

## Installing

```bash
npx create-bodyshell add toast                 # in a project made by create-bodyshell (winui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/winui/toast.json   # in any Microsoft.WindowsAppSDK [2.7.0,3.0.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Controls/ToastHost.xaml`
- `Controls/ToastHost.xaml.cs`

## Example

From `src/Bodyshell/Views/Pages/ComponentsPage.xaml`, line 386:

```xaml
<!-- The toasts appear in the ToastHost at the bottom of the page (Toasts, below). -->
<StackPanel Orientation="Horizontal" Spacing="8">
    <Button Click="ShowToast_Click" Content="{x:Bind Loc.Get('gallery.toast.info')}" Tag="info" />
    <Button Click="ShowToast_Click" Content="{x:Bind Loc.Get('gallery.toast.success')}" Tag="success" />
    <Button Click="ShowToast_Click" Content="{x:Bind Loc.Get('gallery.toast.warning')}" Tag="warning" />
    <Button Click="ShowToast_Click" Content="{x:Bind Loc.Get('gallery.toast.error')}" Tag="error" />
</StackPanel>
```
