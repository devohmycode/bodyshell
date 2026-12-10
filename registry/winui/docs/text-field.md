# Text field

One line of text: WinUI's TextBox with its Header, a placeholder and a Description that holds the hint, or the error in the critical colour.

## Installing

```bash
npx create-bodyshell add text-field                 # in a project made by create-bodyshell (winui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/winui/text-field.json   # in any Microsoft.WindowsAppSDK [2.7.0,3.0.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings


## Example

From `src/Bodyshell/Views/Pages/ComponentsPage.xaml`, line 64:

```xaml
<Grid ColumnSpacing="24">
    <Grid.ColumnDefinitions>
        <ColumnDefinition />
        <ColumnDefinition />
        <ColumnDefinition />
    </Grid.ColumnDefinitions>
    <TextBox
        VerticalAlignment="Top"
        Description="{x:Bind Loc.Get('gallery.text_field.name_hint')}"
        Header="{x:Bind Loc.Get('gallery.text_field.name')}"
        PlaceholderText="{x:Bind Loc.Get('gallery.text_field.name_placeholder')}" />
    <!-- An error replaces the hint under the field, in the critical colour, until the text is right. -->
    <TextBox
        x:Name="EmailField"
        Grid.Column="1"
        VerticalAlignment="Top"
        Header="{x:Bind Loc.Get('gallery.text_field.email')}"
        InputScope="EmailSmtpAddress"
        PlaceholderText="{x:Bind Loc.Get('gallery.text_field.email_placeholder')}"
        Text="{x:Bind Loc.Get('gallery.text_field.email_value')}"
        TextChanged="EmailField_TextChanged">
        <TextBox.Description>
            <StackPanel>
                <TextBlock x:Name="EmailHint" Text="{x:Bind Loc.Get('gallery.text_field.email_hint')}" TextWrapping="Wrap" />
                <StackPanel x:Name="EmailError" Orientation="Horizontal" Spacing="6" Visibility="Collapsed">
                    <FontIcon FontSize="14" Foreground="{ThemeResource SystemFillColorCriticalBrush}" Glyph="&#xE783;" />
                    <TextBlock Foreground="{ThemeResource SystemFillColorCriticalBrush}" Text="{x:Bind Loc.Get('gallery.text_field.email_error')}" TextWrapping="Wrap" />
                </StackPanel>
            </StackPanel>
        </TextBox.Description>
    </TextBox>
    <TextBox
        Grid.Column="2"
        VerticalAlignment="Top"
        Header="{x:Bind Loc.Get('gallery.text_field.disabled')}"
        IsEnabled="False"
        Text="{x:Bind Loc.Get('gallery.text_field.disabled_value')}" />
</Grid>
```
