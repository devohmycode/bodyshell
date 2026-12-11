# Separator

Avalonia's Separator as a hairline in the quiet border colour, across by default and down with class vertical.

## Installing

```bash
npx create-bodyshell add separator                 # in a project made by create-bodyshell (avalonia)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/avalonia/separator.json   # in any Avalonia [12.1.4,13.0.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Styles/Separator.axaml`
- `<StyleInclude Source="avares://{pascal}/Styles/Separator.axaml" />` in `App.axaml`

## Example

From `src/Bodyshell/Views/Pages/ComponentsPage.axaml`, line 507:

```axaml
<Border Grid.Column="2" Classes="card">
  <StackPanel Spacing="8">
    <TextBlock Classes="label" Text="{DynamicResource components.name.separator}" />
    <TextBlock Text="{DynamicResource components.separator.first}" />
    <Separator />
    <TextBlock Text="{DynamicResource components.separator.second}" />
    <StackPanel Orientation="Horizontal" Height="24" Margin="0,8,0,0">
      <TextBlock VerticalAlignment="Center" Text="{DynamicResource components.separator.edit}" />
      <Separator Classes="vertical" />
      <TextBlock VerticalAlignment="Center" Text="{DynamicResource components.separator.view}" />
      <Separator Classes="vertical" />
      <TextBlock VerticalAlignment="Center" Text="{DynamicResource components.separator.help}" />
    </StackPanel>
  </StackPanel>
</Border>
```
