# Progress bar

Avalonia's ProgressBar (class soft), a thin rounded bar with its value shown beside its label, or indeterminate when the total is unknown.

## Installing

```bash
npx create-bodyshell add progress-bar                 # in a project made by create-bodyshell (avalonia)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/avalonia/progress-bar.json   # in any Avalonia [12.1.4,13.0.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Styles/ProgressBar.axaml`
- `<StyleInclude Source="avares://{pascal}/Styles/ProgressBar.axaml" />` in `App.axaml`

## Example

From `src/Bodyshell/Views/Pages/ComponentsPage.axaml`, line 382:

```axaml
<Border Classes="card">
  <StackPanel Spacing="12">
    <TextBlock Classes="label" Text="{DynamicResource components.name.progress_bar}" />
    <StackPanel Spacing="4">
      <DockPanel>
        <TextBlock DockPanel.Dock="Right" FontWeight="SemiBold" Text="{Binding Volume, StringFormat={}{0:0} %}" />
        <TextBlock Classes="caption" Text="{DynamicResource components.progress.upload}" />
      </DockPanel>
      <ProgressBar Classes="soft" Maximum="100" Value="{Binding Volume}" AutomationProperties.Name="{DynamicResource components.progress.upload}" />
    </StackPanel>
    <StackPanel Spacing="4">
      <TextBlock Classes="caption" Text="{DynamicResource components.progress.preparing}" />
      <ProgressBar Classes="soft" IsIndeterminate="True" AutomationProperties.Name="{DynamicResource components.progress.preparing}" />
    </StackPanel>
  </StackPanel>
</Border>
```
