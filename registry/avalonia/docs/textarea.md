# Text area

A TextBox on several lines (AcceptsReturn) that grows with its text up to MaxHeight and then scrolls, with the same label, hint and error as the text field.

## Installing

```bash
npx create-bodyshell add textarea                 # in a project made by create-bodyshell (avalonia)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/avalonia/textarea.json   # in any Avalonia [12.1.4,13.0.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings


## Example

From `src/Bodyshell/Views/Pages/ComponentsPage.axaml`, line 79:

```axaml
<Border Grid.Column="2" Classes="card">
  <StackPanel Spacing="12">
    <TextBlock Classes="label" Text="{DynamicResource components.name.textarea}" />
    <StackPanel Spacing="4">
      <Label x:Name="NotesLabel" Classes="field" Target="{Binding #NotesBox}" Content="{DynamicResource components.textarea.label}" />
      <!-- Grows with its text up to MaxHeight, then scrolls. -->
      <TextBox x:Name="NotesBox" Text="{Binding Notes}" AcceptsReturn="True" TextWrapping="Wrap" MinHeight="76" MaxHeight="150"
               PlaceholderText="{DynamicResource components.textarea.placeholder}" AutomationProperties.LabeledBy="{Binding #NotesLabel}" />
      <TextBlock Classes="caption" Text="{Binding NotesHint}" IsVisible="{Binding !HasNotesError}" />
    </StackPanel>
    <StackPanel Spacing="4">
      <Label x:Name="ArchiveLabel" Classes="field" Target="{Binding #ArchiveBox}" Content="{DynamicResource components.textarea.disabled}" />
      <TextBox x:Name="ArchiveBox" IsEnabled="False" AcceptsReturn="True" TextWrapping="Wrap" MinHeight="60"
               Text="{DynamicResource components.textarea.disabled_value}" AutomationProperties.LabeledBy="{Binding #ArchiveLabel}" />
    </StackPanel>
  </StackPanel>
</Border>
```
