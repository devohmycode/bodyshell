# Tooltip

Avalonia's ToolTip.Tip, which shows on hover after ToolTip.ShowDelay; FocusToolTip.IsEnabled also shows it on keyboard focus and lets Escape hide it.

## Installing

```bash
npx create-bodyshell add tooltip                 # in a project made by create-bodyshell (avalonia)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/avalonia/tooltip.json   # in any Avalonia [12.1.4,13.0.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Controls/FocusToolTip.cs`

## Example

From `src/Bodyshell/Views/Pages/ComponentsPage.axaml`, line 361:

```axaml
<Border Grid.Column="2" Classes="card">
  <StackPanel Spacing="12">
    <TextBlock Classes="label" Text="{DynamicResource components.name.tooltip}" />
    <!-- Shows on hover and on keyboard focus after ToolTip.ShowDelay (FocusToolTip.cs); Escape hides it. -->
    <Button x:Name="TooltipButton" Classes="ghost" HorizontalAlignment="Left" ToolTip.Tip="{DynamicResource components.tooltip.text}" ToolTip.ShowDelay="500"
            c:FocusToolTip.IsEnabled="True" AutomationProperties.Name="{DynamicResource components.tooltip.target}">
      <StackPanel Orientation="Horizontal" Spacing="6">
        <PathIcon Width="14" Height="14" Data="{StaticResource Icon.Info}" />
        <TextBlock Text="{DynamicResource components.tooltip.target}" />
      </StackPanel>
    </Button>
  </StackPanel>
</Border>
```
