# Alert

A message inside the page: info, success, warning or error, each with its icon and tint, holding a title, a text and optional action buttons.

## Installing

```bash
npx create-bodyshell add alert                 # in a project made by create-bodyshell (avalonia)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/avalonia/alert.json   # in any Avalonia [12.1.4,13.0.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Controls/Alert.axaml`
- `Controls/Alert.axaml.cs`

## Example

From `src/Bodyshell/Views/Pages/ComponentsPage.axaml`, line 454:

```axaml
<Border Classes="card">
  <StackPanel Spacing="10">
    <TextBlock Classes="label" Text="{DynamicResource components.name.alert}" />
    <c:Alert Kind="Info" Title="{DynamicResource components.alert.info_title}" Text="{DynamicResource components.alert.info_text}" />
    <c:Alert Kind="Success" Title="{DynamicResource components.alert.success_title}" Text="{DynamicResource components.alert.success_text}" />
    <c:Alert Kind="Warning" Title="{DynamicResource components.alert.warning_title}" Text="{DynamicResource components.alert.warning_text}">
      <c:Alert.Actions>
        <Button Classes="ghost" Content="{DynamicResource components.alert.review}" Command="{Binding ActCommand}" CommandParameter="components.alert.review" />
      </c:Alert.Actions>
    </c:Alert>
    <c:Alert Kind="Error" Title="{DynamicResource components.alert.error_title}" Text="{DynamicResource components.alert.error_text}">
      <c:Alert.Actions>
        <Button Classes="ghost" Content="{DynamicResource components.alert.retry}" Command="{Binding ActCommand}" CommandParameter="components.alert.retry" />
      </c:Alert.Actions>
    </c:Alert>
  </StackPanel>
</Border>
```
