# List

A list of items, one or several selected: WinUI's ListView in Extended mode; the gallery adds Enter, double click and typing to open and find items.

## Installing

```bash
npx create-bodyshell add list                 # in a project made by create-bodyshell (winui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/winui/list.json   # in any Microsoft.WindowsAppSDK [2.7.0,3.0.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings


## Example

From `src/Bodyshell/Views/Pages/ComponentsPage.xaml`, line 235:

```xaml
<!-- Ctrl and Shift select several; Enter or a double click opens the item. -->
<StackPanel Orientation="Horizontal" Spacing="24">
    <ListView
        x:Name="MailList"
        Width="280"
        AutomationProperties.Name="{x:Bind Loc.Get('gallery.list.label')}"
        CharacterReceived="MailList_CharacterReceived"
        DoubleTapped="MailList_DoubleTapped"
        PreviewKeyDown="MailList_PreviewKeyDown"
        SelectedIndex="0"
        SelectionMode="Extended">
        <ListViewItem Content="{x:Bind Loc.Get('gallery.list.inbox')}" />
        <ListViewItem Content="{x:Bind Loc.Get('gallery.list.drafts')}" />
        <ListViewItem Content="{x:Bind Loc.Get('gallery.list.sent')}" />
        <ListViewItem Content="{x:Bind Loc.Get('gallery.list.archive')}" />
        <ListViewItem Content="{x:Bind Loc.Get('gallery.list.junk')}" />
        <ListViewItem Content="{x:Bind Loc.Get('gallery.list.outbox')}" />
    </ListView>
    <TextBlock x:Name="ListOpened" MaxWidth="320" Style="{StaticResource HintTextStyle}" Text="{x:Bind Loc.Get('gallery.list.hint')}" />
</StackPanel>
```
