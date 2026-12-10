# Button

Runs an action: WinUI's Button, primary (AccentButtonStyle), secondary, quiet (SubtleButtonStyle) or danger (DangerButtonStyle, Styles/Button.xaml), with an icon and text or an icon alone.

## Installing

```bash
npx create-bodyshell add button                 # in a project made by create-bodyshell (winui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/winui/button.json   # in any Microsoft.WindowsAppSDK [2.7.0,3.0.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Styles/Button.xaml`
- `<ResourceDictionary Source="Styles/Button.xaml" />` in `App.xaml`

## Example

From `src/Bodyshell/Views/Pages/ComponentsPage.xaml`, line 37:

```xaml
<StackPanel Spacing="12">
    <StackPanel Orientation="Horizontal" Spacing="8">
        <Button Content="{x:Bind Loc.Get('gallery.button.primary')}" Style="{StaticResource AccentButtonStyle}" />
        <Button Content="{x:Bind Loc.Get('gallery.button.secondary')}" />
        <Button Content="{x:Bind Loc.Get('gallery.button.quiet')}" Style="{StaticResource SubtleButtonStyle}" />
        <Button Content="{x:Bind Loc.Get('gallery.button.danger')}" Style="{StaticResource DangerButtonStyle}" />
        <Button Content="{x:Bind Loc.Get('gallery.button.disabled')}" IsEnabled="False" />
    </StackPanel>
    <StackPanel Orientation="Horizontal" Spacing="8">
        <Button>
            <StackPanel Orientation="Horizontal" Spacing="8">
                <FontIcon FontSize="16" Glyph="&#xE710;" />
                <TextBlock Text="{x:Bind Loc.Get('gallery.button.with_icon')}" />
            </StackPanel>
        </Button>
        <!-- An icon alone: its name is for assistive technology, its tooltip for the eye. -->
        <Button AutomationProperties.Name="{x:Bind Loc.Get('gallery.button.icon_only')}" ToolTipService.ToolTip="{x:Bind Loc.Get('gallery.button.icon_only')}">
            <FontIcon FontSize="16" Glyph="&#xE713;" />
        </Button>
    </StackPanel>
</StackPanel>
```
