# Select

Avalonia's ComboBox, dressed by the theme: Enter, Space or Alt+Down open it, the arrows and the first letters move, Escape closes it without changing the value.

## Installing

```bash
npx create-bodyshell add select                 # in a project made by create-bodyshell (avalonia)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/avalonia/select.json   # in any Avalonia [12.1.4,13.0.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Styles/Select.axaml`
- `<StyleInclude Source="avares://{pascal}/Styles/Select.axaml" />` in `App.axaml`

## Example

From `src/Bodyshell/Views/Pages/ComponentsPage.axaml`, line 153:

```axaml
<Border Grid.Column="2" Classes="card">
  <StackPanel Spacing="12">
    <TextBlock Classes="label" Text="{DynamicResource components.name.select}" />
    <!-- Enter, Space or Alt+Down open it; the arrows and the first letters move; Escape closes it unchanged. -->
    <StackPanel Spacing="4">
      <Label x:Name="FormatLabel" Classes="field" Target="{Binding #FormatBox}" Content="{DynamicResource components.field.format}" />
      <ComboBox x:Name="FormatBox" HorizontalAlignment="Stretch" ItemsSource="{Binding Formats}" SelectedItem="{Binding SelectedFormat}"
                AutomationProperties.LabeledBy="{Binding #FormatLabel}" />
    </StackPanel>
    <StackPanel Spacing="4">
      <Label x:Name="QualityLabel" Classes="field" Target="{Binding #QualityBox}" Content="{DynamicResource components.select.disabled}" />
      <ComboBox x:Name="QualityBox" HorizontalAlignment="Stretch" IsEnabled="False" SelectedIndex="0"
                AutomationProperties.LabeledBy="{Binding #QualityLabel}">
        <ComboBoxItem Content="{DynamicResource components.select.quality_high}" />
      </ComboBox>
    </StackPanel>
  </StackPanel>
</Border>
```
