# Dialog

AppDialog, a modal window with a heading, a body and two actions: the focus stays inside, Escape closes it and AppDialog.Show gives the focus back to what opened it.

## Installing

```bash
npx create-bodyshell add dialog                 # in a project made by create-bodyshell (avalonia)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/avalonia/dialog.json   # in any Avalonia [12.1.4,13.0.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Views/AppDialog.axaml`
- `Views/AppDialog.axaml.cs`

## Example

From `src/Bodyshell/Views/Pages/ComponentsPage.axaml`, line 307:

```axaml
<Border Classes="card">
  <StackPanel Spacing="12">
    <TextBlock Classes="label" Text="{DynamicResource components.name.dialog}" />
    <!-- A modal window (AppDialog): the focus stays inside, Escape closes it, and the focus comes back here. -->
    <Button x:Name="RenameButton" Classes="accent" HorizontalAlignment="Left" Content="{DynamicResource components.rename.open}" Click="OnRename" />
    <TextBlock Classes="caption" TextWrapping="Wrap" Text="{Binding DialogStatus}" />
  </StackPanel>
</Border>
```
