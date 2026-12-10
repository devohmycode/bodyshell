# Dialog

A window over the app with a title, content and actions: WinUI's ContentDialog, which keeps the focus, closes with Escape and gives the focus back.

## Installing

```bash
npx create-bodyshell add dialog                 # in a project made by create-bodyshell (winui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/winui/dialog.json   # in any Microsoft.WindowsAppSDK [2.7.0,3.0.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings


## Example

From `src/Bodyshell/Views/Pages/ComponentsPage.xaml`, line 275:

```xaml
<!-- The dialog is made in code: ComponentsPage.xaml.cs, OpenDialog_Click. -->
<StackPanel Orientation="Horizontal" Spacing="16">
    <Button Click="OpenDialog_Click" Content="{x:Bind Loc.Get('gallery.dialog.open')}" />
    <TextBlock x:Name="DialogResult" VerticalAlignment="Center" Style="{StaticResource HintTextStyle}" />
</StackPanel>
```
