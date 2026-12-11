# Empty state

What a page or a list shows while it has nothing yet: an icon in a soft disc, a title, a text and optional actions, centred.

## Installing

```bash
npx create-bodyshell add empty-state                 # in a project made by create-bodyshell (avalonia)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/avalonia/empty-state.json   # in any Avalonia [12.1.4,13.0.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Controls/EmptyState.axaml`
- `Controls/EmptyState.axaml.cs`

## Example

From `src/Bodyshell/Views/Pages/ComponentsPage.axaml`, line 474:

```axaml
<Border Grid.Column="2" Classes="card">
  <StackPanel Spacing="12">
    <TextBlock Classes="label" Text="{DynamicResource components.name.empty_state}" />
    <c:EmptyState VerticalAlignment="Center" Icon="{StaticResource Icon.Folder}"
                  Title="{DynamicResource components.empty.title}" Text="{DynamicResource components.empty.text}">
      <c:EmptyState.Actions>
        <Button Classes="accent" Content="{DynamicResource components.empty.action}" Command="{Binding ActCommand}" CommandParameter="components.empty.action" />
      </c:EmptyState.Actions>
    </c:EmptyState>
  </StackPanel>
</Border>
```
