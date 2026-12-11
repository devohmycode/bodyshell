# Switch

Avalonia's ToggleSwitch for a setting applied at once: its header is its content, so a click on it toggles too and names it, On and Off are in words (translated); Space toggles it.

## Installing

```bash
npx create-bodyshell add switch                 # in a project made by create-bodyshell (avalonia)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/avalonia/switch.json   # in any Avalonia [12.1.4,13.0.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Styles/Switch.axaml`
- 2 texts in `Assets/i18n/en.json`
- 2 texts in `Assets/i18n/fr.json`
- `<StyleInclude Source="avares://{pascal}/Styles/Switch.axaml" />` in `App.axaml`

## Example

From `src/Bodyshell/Views/Pages/ComponentsPage.axaml`, line 120:

```axaml
<Border Grid.Column="2" Classes="card">
  <StackPanel Spacing="12">
    <TextBlock Classes="label" Text="{DynamicResource components.name.switch}" />
    <!-- The header is the switch's own content: a click on it toggles too, and it names the switch. On and Off are
         in words beside the knob. -->
    <StackPanel Spacing="2">
      <ToggleSwitch x:Name="NotificationsSwitch" IsChecked="{Binding Notifications}" Content="{DynamicResource components.switch.notifications}" />
      <TextBlock Classes="caption" TextWrapping="Wrap" Text="{DynamicResource components.switch.notifications_hint}" />
    </StackPanel>
    <ToggleSwitch IsEnabled="False" IsChecked="True" Content="{DynamicResource components.switch.disabled}" />
  </StackPanel>
</Border>
```
