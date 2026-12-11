# Radio group

RadioButtons in a panel with RadioGroup.IsEnabled: one tab stop, the checked button's, and the arrows move and choose, wrapping at the ends; Avalonia leaves that keyboard out.

## Installing

```bash
npx create-bodyshell add radio-group                 # in a project made by create-bodyshell (avalonia)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/avalonia/radio-group.json   # in any Avalonia [12.1.4,13.0.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Controls/RadioGroup.cs`

## Example

From `src/Bodyshell/Views/Pages/ComponentsPage.axaml`, line 137:

```axaml
<Border Classes="card">
  <StackPanel Spacing="8">
    <TextBlock Classes="label" Text="{DynamicResource components.name.radio_group}" />
    <!-- One tab stop for the group; the arrows move and choose (RadioGroup.cs). -->
    <StackPanel c:RadioGroup.IsEnabled="True" Spacing="6" AutomationProperties.Name="{DynamicResource components.radio.label}"
                AutomationProperties.AccessibilityView="Content" AutomationProperties.ControlTypeOverride="Group">
      <TextBlock Classes="caption" Text="{DynamicResource components.radio.label}" />
      <RadioButton GroupName="Density" IsChecked="{Binding DensityCompact}" Content="{DynamicResource components.radio.compact}" />
      <RadioButton GroupName="Density" IsChecked="{Binding DensityComfortable}" Content="{DynamicResource components.radio.comfortable}" />
      <RadioButton GroupName="Density" IsChecked="{Binding DensitySpacious}" Content="{DynamicResource components.radio.spacious}" />
    </StackPanel>
  </StackPanel>
</Border>
```
