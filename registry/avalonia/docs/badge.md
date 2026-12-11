# Badge

A small pill for a label or a count: a Border with class badge, neutral, or accent, success, warning or danger.

## Installing

```bash
npx create-bodyshell add badge                 # in a project made by create-bodyshell (avalonia)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/avalonia/badge.json   # in any Avalonia [12.1.4,13.0.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Styles/Badge.axaml`
- `<StyleInclude Source="avares://{pascal}/Styles/Badge.axaml" />` in `App.axaml`

## Example

From `src/Bodyshell/Views/Pages/ComponentsPage.axaml`, line 436:

```axaml
<Border Grid.Column="2" Classes="card">
  <StackPanel Spacing="12">
    <TextBlock Classes="label" Text="{DynamicResource components.name.badge}" />
    <WrapPanel>
      <Border Classes="badge" Margin="0,0,6,6"><TextBlock Text="{DynamicResource components.badge.draft}" /></Border>
      <Border Classes="badge accent" Margin="0,0,6,6"><TextBlock Text="{DynamicResource components.badge.new}" /></Border>
      <Border Classes="badge success" Margin="0,0,6,6"><TextBlock Text="{DynamicResource components.badge.done}" /></Border>
      <Border Classes="badge warning" Margin="0,0,6,6"><TextBlock Text="{DynamicResource components.badge.waiting}" /></Border>
      <Border Classes="badge danger" Margin="0,0,6,6"><TextBlock Text="{DynamicResource components.badge.failed}" /></Border>
      <Border Classes="badge accent" Margin="0,0,6,6"><TextBlock Text="12" /></Border>
    </WrapPanel>
  </StackPanel>
</Border>
```
