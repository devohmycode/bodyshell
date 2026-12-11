# Spinner

A turning accent arc for a task of unknown length: IsActive starts and stops it, Label names it for assistive technology, and it only breathes in place when animations are reduced.

## Installing

```bash
npx create-bodyshell add spinner                 # in a project made by create-bodyshell (avalonia)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/avalonia/spinner.json   # in any Avalonia [12.1.4,13.0.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Controls/Spinner.axaml`
- `Controls/Spinner.axaml.cs`

## Example

From `src/Bodyshell/Views/Pages/ComponentsPage.axaml`, line 401:

```axaml
<Border Grid.Column="2" Classes="card">
  <StackPanel Spacing="12">
    <TextBlock Classes="label" Text="{DynamicResource components.name.spinner}" />
    <StackPanel Orientation="Horizontal" Spacing="10">
      <c:Spinner Label="{DynamicResource components.spinner.loading}" />
      <TextBlock Classes="muted" VerticalAlignment="Center" Text="{DynamicResource components.spinner.loading}" />
    </StackPanel>
    <!-- Stops when the task ends. -->
    <StackPanel Orientation="Horizontal" Spacing="10">
      <Button Content="{DynamicResource components.spinner.start}" Command="{Binding StartWorkCommand}" />
      <c:Spinner IsActive="{Binding IsWorking}" Label="{DynamicResource components.spinner.working}" />
      <TextBlock Classes="caption" VerticalAlignment="Center" Text="{Binding WorkStatus}" />
    </StackPanel>
  </StackPanel>
</Border>
```
