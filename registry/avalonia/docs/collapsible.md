# Collapsible

Avalonia's Expander, dressed by the theme: a click, Enter or Space opens and closes it, and its automation peer tells whether it is open.

## Installing

```bash
npx create-bodyshell add collapsible                 # in a project made by create-bodyshell (avalonia)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/avalonia/collapsible.json   # in any Avalonia [12.1.4,13.0.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Styles/Collapsible.axaml`
- `<StyleInclude Source="avares://{pascal}/Styles/Collapsible.axaml" />` in `App.axaml`

## Example

From `src/Bodyshell/Views/Pages/ComponentsPage.axaml`, line 526:

```axaml
<Border Classes="card">
  <StackPanel Spacing="8">
    <TextBlock Classes="label" Text="{DynamicResource components.name.collapsible}" />
    <!-- A click, Enter or Space opens and closes it; assistive technology hears whether it is open. -->
    <Expander Header="{DynamicResource components.collapsible.details}" IsExpanded="True"
              AutomationProperties.Name="{DynamicResource components.collapsible.details}">
      <TextBlock TextWrapping="Wrap" Text="{DynamicResource components.collapsible.details_text}" />
    </Expander>
    <Expander Header="{DynamicResource components.collapsible.advanced}" AutomationProperties.Name="{DynamicResource components.collapsible.advanced}">
      <TextBlock TextWrapping="Wrap" Text="{DynamicResource components.collapsible.advanced_text}" />
    </Expander>
  </StackPanel>
</Border>
```
