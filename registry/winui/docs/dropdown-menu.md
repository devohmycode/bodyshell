# Dropdown menu

A menu opened from a button: WinUI's DropDownButton with a MenuFlyout of items, separators, a checked item, a disabled item and shortcuts.

## Installing

```bash
npx create-bodyshell add dropdown-menu                 # in a project made by create-bodyshell (winui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/winui/dropdown-menu.json   # in any Microsoft.WindowsAppSDK [2.7.0,3.0.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings


## Example

From `src/Bodyshell/Views/Pages/ComponentsPage.xaml`, line 297:

```xaml
<StackPanel Orientation="Horizontal" Spacing="16">
    <DropDownButton Content="{x:Bind Loc.Get('gallery.more')}">
        <DropDownButton.Flyout>
            <MenuFlyout Placement="Bottom">
                <MenuFlyoutItem Click="MenuItem_Click" Text="{x:Bind Loc.Get('gallery.menu.rename')}">
                    <MenuFlyoutItem.Icon>
                        <FontIcon Glyph="&#xE8AC;" />
                    </MenuFlyoutItem.Icon>
                    <MenuFlyoutItem.KeyboardAccelerators>
                        <KeyboardAccelerator Key="R" Modifiers="Control" />
                    </MenuFlyoutItem.KeyboardAccelerators>
                </MenuFlyoutItem>
                <MenuFlyoutItem Click="MenuItem_Click" Text="{x:Bind Loc.Get('gallery.menu.duplicate')}">
                    <MenuFlyoutItem.Icon>
                        <FontIcon Glyph="&#xE8C8;" />
                    </MenuFlyoutItem.Icon>
                    <MenuFlyoutItem.KeyboardAccelerators>
                        <KeyboardAccelerator Key="D" Modifiers="Control" />
                    </MenuFlyoutItem.KeyboardAccelerators>
                </MenuFlyoutItem>
                <MenuFlyoutItem IsEnabled="False" Text="{x:Bind Loc.Get('gallery.menu.share')}">
                    <MenuFlyoutItem.Icon>
                        <FontIcon Glyph="&#xE72D;" />
                    </MenuFlyoutItem.Icon>
                </MenuFlyoutItem>
                <MenuFlyoutSeparator />
                <ToggleMenuFlyoutItem Click="MenuItem_Click" IsChecked="True" Text="{x:Bind Loc.Get('gallery.menu.pin')}" />
                <MenuFlyoutSeparator />
                <MenuFlyoutItem Click="MenuItem_Click" Text="{x:Bind Loc.Get('common.delete')}">
                    <MenuFlyoutItem.Icon>
                        <FontIcon Glyph="&#xE74D;" />
                    </MenuFlyoutItem.Icon>
                </MenuFlyoutItem>
            </MenuFlyout>
        </DropDownButton.Flyout>
    </DropDownButton>
    <TextBlock x:Name="MenuResult" VerticalAlignment="Center" Style="{StaticResource HintTextStyle}" />
</StackPanel>
```
