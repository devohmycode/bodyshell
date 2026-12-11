# Card

A framed group: a Border with class card, on the theme's surface with its soft shadow and corners, holding a title, content and optional actions.

## Installing

```bash
npx create-bodyshell add card                 # in a project made by create-bodyshell (avalonia)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/avalonia/card.json   # in any Avalonia [12.1.4,13.0.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Styles/Card.axaml`
- `<StyleInclude Source="avares://{pascal}/Styles/Card.axaml" />` in `App.axaml`

## Example

From `src/Bodyshell/Views/Pages/ComponentsPage.axaml`, line 493:

```axaml
<Border Classes="card">
  <StackPanel Spacing="8">
    <TextBlock Classes="label" Text="{DynamicResource components.name.card}" />
    <TextBlock Classes="h2" Text="{DynamicResource components.card.title}" />
    <TextBlock Classes="muted" TextWrapping="Wrap" Text="{DynamicResource components.card.text}" />
    <StackPanel Orientation="Horizontal" Spacing="8" HorizontalAlignment="Right" Margin="0,8,0,0">
      <Button Classes="ghost" Content="{DynamicResource components.card.share}" Command="{Binding ActCommand}" CommandParameter="components.card.share" />
      <Button Classes="accent" Content="{DynamicResource components.card.open}" Command="{Binding ActCommand}" CommandParameter="components.card.open" />
    </StackPanel>
  </StackPanel>
</Border>
```
