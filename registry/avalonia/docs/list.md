# List

Avalonia's ListBox (class soft): one or several items selected in the accent, the arrows, Home, End and the first letters move, Enter or a double click opens the item, a right click opens its menu.

## Installing

```bash
npx create-bodyshell add list                 # in a project made by create-bodyshell (avalonia)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/avalonia/list.json   # in any Avalonia [12.1.4,13.0.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Styles/List.axaml`
- `<StyleInclude Source="avares://{pascal}/Styles/List.axaml" />` in `App.axaml`

## Example

From `src/Bodyshell/Views/Pages/ComponentsPage.axaml`, line 213:

```axaml
<Border Classes="card">
  <StackPanel Spacing="8">
    <TextBlock Classes="label" Text="{DynamicResource components.name.list}" />
    <!-- Ctrl and Shift add to the selection; the arrows, Home, End and the first letters move; Enter or a double
         click opens the item. A right click, the Menu key or Shift+F10 opens the menu of the selected item; its
         actions also answer their keys in the list (F2, Ctrl+D, Delete). The menu keeps the item it was opened
         for: if the selection changed meanwhile, its action does nothing and says why. -->
    <ListBox x:Name="ProjectList" Classes="soft" Height="190" SelectionMode="Multiple" IsTextSearchEnabled="True"
             ItemsSource="{Binding Projects}" SelectedItem="{Binding SelectedProject}" DoubleTapped="OnProjectDoubleTapped"
             AutomationProperties.Name="{DynamicResource components.name.list}">
      <ListBox.KeyBindings>
        <KeyBinding Gesture="Enter" Command="{Binding OpenProjectCommand}" CommandParameter="{Binding #ProjectList.SelectedItem}" />
        <KeyBinding Gesture="F2" Command="{Binding ItemActionCommand}" CommandParameter="components.menu.rename" />
        <KeyBinding Gesture="Ctrl+D" Command="{Binding ItemActionCommand}" CommandParameter="components.menu.duplicate" />
        <KeyBinding Gesture="Delete" Command="{Binding ItemActionCommand}" CommandParameter="components.menu.delete" />
      </ListBox.KeyBindings>
      <ListBox.ContextMenu>
        <ContextMenu x:Name="ProjectMenu" Opened="OnProjectMenuOpened" Closed="OnProjectMenuClosed">
          <MenuItem Header="{DynamicResource components.menu.rename}" InputGesture="F2" Command="{Binding ItemActionCommand}" CommandParameter="components.menu.rename" />
          <MenuItem Header="{DynamicResource components.menu.duplicate}" InputGesture="Ctrl+D" Command="{Binding ItemActionCommand}" CommandParameter="components.menu.duplicate" />
          <Separator />
          <MenuItem Header="{DynamicResource components.menu.delete}" InputGesture="Delete" Command="{Binding ItemActionCommand}" CommandParameter="components.menu.delete" />
        </ContextMenu>
      </ListBox.ContextMenu>
    </ListBox>
    <TextBlock Classes="caption" TextWrapping="Wrap" Text="{Binding ListStatus}" />
  </StackPanel>
</Border>
```
