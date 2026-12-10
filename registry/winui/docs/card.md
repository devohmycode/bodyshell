# Card

A framed group: a Border with CardStyle (Styles/Card.xaml), in the theme's card colours, holding a title, content and actions.

## Installing

```bash
npx create-bodyshell add card                 # in a project made by create-bodyshell (winui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/winui/card.json   # in any Microsoft.WindowsAppSDK [2.7.0,3.0.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Styles/Card.xaml`
- `<ResourceDictionary Source="Styles/Card.xaml" />` in `App.xaml`

## Example

From `src/Bodyshell/Views/Pages/ComponentsPage.xaml`, line 458:

```xaml
<!-- CardStyle (Styles/Card.xaml): the theme's card surface and stroke. -->
<Border MaxWidth="440" HorizontalAlignment="Left" Style="{StaticResource CardStyle}">
    <StackPanel Spacing="8">
        <TextBlock Style="{StaticResource BodyStrongTextBlockStyle}" Text="{x:Bind Loc.Get('gallery.card.title')}" />
        <TextBlock Foreground="{ThemeResource TextFillColorSecondaryBrush}" Text="{x:Bind Loc.Get('gallery.card.text')}" TextWrapping="Wrap" />
        <StackPanel Margin="0,8,0,0" HorizontalAlignment="Right" Orientation="Horizontal" Spacing="8">
            <Button Content="{x:Bind Loc.Get('gallery.card.manage')}" />
            <Button Content="{x:Bind Loc.Get('gallery.card.upgrade')}" Style="{StaticResource AccentButtonStyle}" />
        </StackPanel>
    </StackPanel>
</Border>
```
