# Dropdown menu

A MenuFlyout opened from a Button, with icons, separators, a checked item, a disabled item and the items' shortcuts; the arrows move, Enter chooses, Escape closes it and gives the focus back.

## Installing

```bash
npx create-bodyshell add dropdown-menu                 # in a project made by create-bodyshell (avalonia)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/avalonia/dropdown-menu.json   # in any Avalonia [12.1.4,13.0.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings


## Example

From `src/Bodyshell/Views/Pages/ComponentsPage.axaml`, line 331:

```axaml
<Border Classes="card">
  <StackPanel Spacing="12">
    <TextBlock Classes="label" Text="{DynamicResource components.name.dropdown_menu}" />
    <!-- The arrows move, Enter chooses, Escape closes the menu and gives the focus back to the button. The shortcuts
         on the right are only shown (InputGesture); HotKey would bind them. -->
    <Button x:Name="OpenMenuButton" HorizontalAlignment="Left" Content="{DynamicResource components.menu.open}">
      <Button.Flyout>
        <MenuFlyout Placement="BottomEdgeAlignedLeft">
          <MenuItem Header="{DynamicResource components.menu.rename}" InputGesture="F2" Command="{Binding MenuActionCommand}" CommandParameter="components.menu.rename">
            <MenuItem.Icon><PathIcon Width="14" Height="14" Data="{StaticResource Icon.Pencil}" /></MenuItem.Icon>
          </MenuItem>
          <MenuItem Header="{DynamicResource components.menu.duplicate}" InputGesture="Ctrl+D" Command="{Binding MenuActionCommand}" CommandParameter="components.menu.duplicate">
            <MenuItem.Icon><PathIcon Width="14" Height="14" Data="{StaticResource Icon.Copy}" /></MenuItem.Icon>
          </MenuItem>
          <Separator />
          <MenuItem Header="{DynamicResource components.menu.show_hidden}" ToggleType="CheckBox" IsChecked="{Binding ShowHidden, Mode=TwoWay}" />
          <MenuItem Header="{DynamicResource components.menu.share}" IsEnabled="False" />
          <Separator />
          <MenuItem Header="{DynamicResource components.menu.delete}" InputGesture="Delete" Command="{Binding MenuActionCommand}" CommandParameter="components.menu.delete">
            <MenuItem.Icon><PathIcon Width="14" Height="14" Data="{StaticResource Icon.Delete}" /></MenuItem.Icon>
          </MenuItem>
        </MenuFlyout>
      </Button.Flyout>
    </Button>
    <TextBlock Classes="caption" TextWrapping="Wrap" Text="{Binding MenuStatus}" />
  </StackPanel>
</Border>
```
