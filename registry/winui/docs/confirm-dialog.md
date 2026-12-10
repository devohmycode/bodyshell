# Confirm dialog

A dialog that asks before an action: a ContentDialog whose default is the safe answer and whose destructive answer has DangerButtonStyle.

## Installing

```bash
npx create-bodyshell add confirm-dialog                 # in a project made by create-bodyshell (winui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/winui/confirm-dialog.json   # in any Microsoft.WindowsAppSDK [2.7.0,3.0.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- the components it uses: [button](button.md)

## Example

From `src/Bodyshell/Views/Pages/ComponentsPage.xaml`, line 286:

```xaml
<!-- The dialog is made in code: ComponentsPage.xaml.cs, OpenConfirm_Click. -->
<StackPanel Orientation="Horizontal" Spacing="16">
    <Button Click="OpenConfirm_Click" Content="{x:Bind Loc.Get('gallery.confirm.open')}" />
    <TextBlock x:Name="ConfirmResult" VerticalAlignment="Center" Style="{StaticResource HintTextStyle}" />
</StackPanel>
```
