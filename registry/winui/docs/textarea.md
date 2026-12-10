# Textarea

Several lines of text: a TextBox with AcceptsReturn and wrapping, which grows with its text up to MaxHeight and then scrolls.

## Installing

```bash
npx create-bodyshell add textarea                 # in a project made by create-bodyshell (winui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/winui/textarea.json   # in any Microsoft.WindowsAppSDK [2.7.0,3.0.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings


## Example

From `src/Bodyshell/Views/Pages/ComponentsPage.xaml`, line 108:

```xaml
<!-- Grows with its text up to MaxHeight, then scrolls. -->
<TextBox
    x:Name="NotesField"
    MaxWidth="560"
    MinHeight="120"
    MaxHeight="240"
    HorizontalAlignment="Left"
    AcceptsReturn="True"
    Header="{x:Bind Loc.Get('gallery.textarea.label')}"
    PlaceholderText="{x:Bind Loc.Get('gallery.textarea.placeholder')}"
    ScrollViewer.VerticalScrollBarVisibility="Auto"
    TextChanged="NotesField_TextChanged"
    TextWrapping="Wrap">
    <TextBox.Description>
        <StackPanel>
            <TextBlock x:Name="NotesHint" Text="{x:Bind Loc.Get('gallery.textarea.hint')}" TextWrapping="Wrap" />
            <StackPanel x:Name="NotesError" Orientation="Horizontal" Spacing="6" Visibility="Collapsed">
                <FontIcon FontSize="14" Foreground="{ThemeResource SystemFillColorCriticalBrush}" Glyph="&#xE783;" />
                <TextBlock Foreground="{ThemeResource SystemFillColorCriticalBrush}" Text="{x:Bind Loc.Get('gallery.textarea.error')}" TextWrapping="Wrap" />
            </StackPanel>
        </StackPanel>
    </TextBox.Description>
</TextBox>
```
