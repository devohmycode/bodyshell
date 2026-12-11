# Checkbox

Avalonia's CheckBox for a yes or no applied later: on, off and mixed (an "all" box over its items), its label part of the box so a click on it toggles too; Space toggles it.

## Installing

```bash
npx create-bodyshell add checkbox                 # in a project made by create-bodyshell (avalonia)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/avalonia/checkbox.json   # in any Avalonia [12.1.4,13.0.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Styles/CheckBox.axaml`
- `<StyleInclude Source="avares://{pascal}/Styles/CheckBox.axaml" />` in `App.axaml`

## Example

From `src/Bodyshell/Views/Pages/ComponentsPage.axaml`, line 104:

```axaml
<Border Classes="card">
  <StackPanel Spacing="8">
    <TextBlock Classes="label" Text="{DynamicResource components.name.checkbox}" />
    <!-- On, off or mixed: mixed while only some formats are on. The label is part of the box, so it toggles it too. -->
    <CheckBox IsChecked="{Binding AllFormats}" Content="{DynamicResource components.checkbox.all}" />
    <StackPanel Margin="28,0,0,0" Spacing="4">
      <CheckBox IsChecked="{Binding ExportPng}" Content="PNG" />
      <CheckBox IsChecked="{Binding ExportJpg}" Content="JPG" />
      <CheckBox IsChecked="{Binding ExportPdf}" Content="PDF" />
    </StackPanel>
    <CheckBox IsEnabled="False" IsChecked="True" Content="{DynamicResource components.checkbox.disabled}" />
  </StackPanel>
</Border>
```
