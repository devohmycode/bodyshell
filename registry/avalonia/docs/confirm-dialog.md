# Confirm dialog

A modal dialog that asks before a destructive action: the focus starts on Cancel, the confirm button is in the danger colour, Escape cancels.

## Installing

```bash
npx create-bodyshell add confirm-dialog                 # in a project made by create-bodyshell (avalonia)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/avalonia/confirm-dialog.json   # in any Avalonia [12.1.4,13.0.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Views/ConfirmDialog.axaml`
- `Views/ConfirmDialog.axaml.cs`
- the components it uses: [button](button.md)
- 2 texts in `Assets/i18n/en.json`
- 2 texts in `Assets/i18n/fr.json`
- 2 texts in `Assets/i18n/gallery.en.json`
- 2 texts in `Assets/i18n/gallery.fr.json`

## Example

From `src/Bodyshell/Views/Pages/ComponentsPage.axaml`, line 318:

```axaml
<Border Grid.Column="2" Classes="card">
  <StackPanel Spacing="12">
    <TextBlock Classes="label" Text="{DynamicResource components.name.confirm_dialog}" />
    <!-- ConfirmDialog: the focus starts on Cancel, Delete is in the danger colour, Escape cancels. -->
    <Button x:Name="OpenDialogButton" Classes="danger" HorizontalAlignment="Left" Content="{DynamicResource components.dialog.open}" Command="{Binding OpenDialogCommand}" />
    <TextBlock Classes="caption" TextWrapping="Wrap" Text="{Binding LastAction}" />
  </StackPanel>
</Border>
```
