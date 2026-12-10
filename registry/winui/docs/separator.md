# Separator

A line between groups: a Rectangle with HorizontalSeparatorStyle or VerticalSeparatorStyle (Styles/Separator.xaml).

## Installing

```bash
npx create-bodyshell add separator                 # in a project made by create-bodyshell (winui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/winui/separator.json   # in any Microsoft.WindowsAppSDK [2.7.0,3.0.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Styles/Separator.xaml`
- `<ResourceDictionary Source="Styles/Separator.xaml" />` in `App.xaml`

## Example

From `src/Bodyshell/Views/Pages/ComponentsPage.xaml`, line 474:

```xaml
<StackPanel Spacing="12">
    <TextBlock Text="{x:Bind Loc.Get('gallery.separator.account')}" />
    <Rectangle Style="{StaticResource HorizontalSeparatorStyle}" />
    <TextBlock Text="{x:Bind Loc.Get('gallery.separator.privacy')}" />
    <StackPanel Margin="0,12,0,0" Orientation="Horizontal" Spacing="12">
        <TextBlock Text="{x:Bind Loc.Get('gallery.separator.edit')}" />
        <Rectangle Style="{StaticResource VerticalSeparatorStyle}" />
        <TextBlock Text="{x:Bind Loc.Get('gallery.separator.view')}" />
        <Rectangle Style="{StaticResource VerticalSeparatorStyle}" />
        <TextBlock Text="{x:Bind Loc.Get('gallery.separator.help')}" />
    </StackPanel>
</StackPanel>
```
