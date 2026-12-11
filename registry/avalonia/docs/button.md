# Button

Avalonia's Button, dressed by the theme: primary (accent), secondary, quiet (ghost) and danger looks, disabled, an icon with text or an icon alone with an accessible name; Enter and Space press it.

## Installing

```bash
npx create-bodyshell add button                 # in a project made by create-bodyshell (avalonia)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/avalonia/button.json   # in any Avalonia [12.1.4,13.0.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Styles/Button.axaml`
- `<StyleInclude Source="avares://{pascal}/Styles/Button.axaml" />` in `App.axaml`

## Example

From `src/Bodyshell/Views/Pages/ComponentsPage.axaml`, line 26:

```axaml
<Border Classes="card">
  <StackPanel Spacing="12">
    <TextBlock Classes="label" Text="{DynamicResource components.name.button}" />
    <WrapPanel>
      <Button x:Name="AccentButton" Classes="accent" Margin="0,0,8,8" Content="{DynamicResource components.button.accent}" Command="{Binding ClickCommand}" />
      <Button Margin="0,0,8,8" Content="{DynamicResource components.button.default}" Command="{Binding ClickCommand}" />
      <Button Classes="ghost" Margin="0,0,8,8" Content="{DynamicResource components.button.ghost}" Command="{Binding ClickCommand}" />
      <Button Classes="danger" Margin="0,0,8,8" Content="{DynamicResource components.button.danger}" Command="{Binding ClickCommand}" />
      <Button Margin="0,0,8,8" IsEnabled="False" Content="{DynamicResource components.button.disabled}" />
      <!-- A button whose content is a panel names itself for assistive technology (else it reads the panel's type). -->
      <Button Margin="0,0,8,8" Command="{Binding ClickCommand}" AutomationProperties.Name="{DynamicResource components.button.download}">
        <StackPanel Orientation="Horizontal" Spacing="8">
          <PathIcon Width="14" Height="14" Data="{StaticResource Icon.Download}" />
          <TextBlock Text="{DynamicResource components.button.download}" />
        </StackPanel>
      </Button>
      <Button Classes="icon" Margin="0,0,8,8" Command="{Binding ClickCommand}" c:FocusToolTip.IsEnabled="True"
              ToolTip.Tip="{DynamicResource components.button.icon}" AutomationProperties.Name="{DynamicResource components.button.icon}">
        <PathIcon Width="16" Height="16" Data="{StaticResource Icon.Plus}" />
      </Button>
    </WrapPanel>
    <TextBlock Classes="caption" Text="{Binding ClickText}" />
  </StackPanel>
</Border>
```
