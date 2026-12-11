# Toast

Toast.Show puts a notification in the window's corner through Avalonia's WindowNotificationManager: info, success, warning or error, an optional action, gone after a few seconds unless hovered, never focused, a live region.

## Installing

```bash
npx create-bodyshell add toast                 # in a project made by create-bodyshell (avalonia)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/avalonia/toast.json   # in any Avalonia [12.1.4,13.0.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Controls/Toast.axaml`
- `Controls/Toast.axaml.cs`
- `Styles/Toast.axaml`
- the components it uses: [alert](alert.md)
- `<StyleInclude Source="avares://{pascal}/Styles/Toast.axaml" />` in `App.axaml`

## Example

From `src/Bodyshell/Views/Pages/ComponentsPage.axaml`, line 421:

```axaml
<Border Classes="card">
  <StackPanel Spacing="12">
    <TextBlock Classes="label" Text="{DynamicResource components.name.toast}" />
    <!-- Toast.Show: bottom right, gone after 5 seconds unless hovered, never takes the focus. -->
    <WrapPanel>
      <Button Margin="0,0,8,8" Content="{DynamicResource components.toast.show_info}" Command="{Binding ShowToastCommand}" CommandParameter="info" />
      <Button Margin="0,0,8,8" Content="{DynamicResource components.toast.show_success}" Command="{Binding ShowToastCommand}" CommandParameter="success" />
      <Button Margin="0,0,8,8" Content="{DynamicResource components.toast.show_warning}" Command="{Binding ShowToastCommand}" CommandParameter="warning" />
      <Button Margin="0,0,8,8" Content="{DynamicResource components.toast.show_error}" Command="{Binding ShowToastCommand}" CommandParameter="error" />
    </WrapPanel>
  </StackPanel>
</Border>
```
