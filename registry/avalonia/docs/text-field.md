# Text field

A TextBox under a Label whose click focuses it, with a placeholder, a hint, an error from INotifyDataErrorInfo shown under the field in the danger colour, and a disabled state.

## Installing

```bash
npx create-bodyshell add text-field                 # in a project made by create-bodyshell (avalonia)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/avalonia/text-field.json   # in any Avalonia [12.1.4,13.0.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings


## Example

From `src/Bodyshell/Views/Pages/ComponentsPage.axaml`, line 54:

```axaml
<Border Classes="card">
  <StackPanel Spacing="12">
    <TextBlock Classes="label" Text="{DynamicResource components.name.text_field}" />
    <StackPanel Spacing="4">
      <Label x:Name="NameLabel" Classes="field" Target="{Binding #NameBox}" Content="{DynamicResource components.field.name}" />
      <TextBox x:Name="NameBox" Text="{Binding Name}" PlaceholderText="{DynamicResource components.field.name_placeholder}"
               AutomationProperties.LabeledBy="{Binding #NameLabel}" AutomationProperties.HelpText="{DynamicResource components.field.name_hint}" />
      <TextBlock Classes="caption" TextWrapping="Wrap" Text="{DynamicResource components.field.name_hint}" />
    </StackPanel>
    <StackPanel Spacing="4">
      <Label x:Name="EmailLabel" Classes="field" Target="{Binding #EmailBox}" Content="{DynamicResource components.field.email}" />
      <!-- The error comes from the view model (INotifyDataErrorInfo) and shows under the field. -->
      <TextBox x:Name="EmailBox" Text="{Binding Email}" PlaceholderText="{DynamicResource components.field.email_placeholder}"
               AutomationProperties.LabeledBy="{Binding #EmailLabel}" />
      <TextBlock Classes="caption" TextWrapping="Wrap" Text="{DynamicResource components.field.email_hint}" IsVisible="{Binding !HasEmailError}" />
    </StackPanel>
    <StackPanel Spacing="4">
      <Label x:Name="TeamLabel" Classes="field" Target="{Binding #TeamBox}" Content="{DynamicResource components.field.team}" />
      <TextBox x:Name="TeamBox" IsEnabled="False" Text="{DynamicResource components.field.team_value}" AutomationProperties.LabeledBy="{Binding #TeamLabel}" />
    </StackPanel>
  </StackPanel>
</Border>
```
