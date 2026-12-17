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
<!-- Ctrl and Shift select several; Enter or a double click opens the item. A right click, the Menu
     key or Shift+F10 opens the item's menu (MailMenu, below); its actions also answer F2, Ctrl+D and
     Delete in the list. The menu keeps the item it was opened on: if that item is gone or no longer
     selected when an action is chosen, nothing happens and the hint says why. -->
<StackPanel Orientation="Horizontal" Spacing="24">
    <StackPanel.Resources>
        <MenuFlyout x:Name="MailMenu" Closed="MailMenu_Closed" Opening="MailMenu_Opening" ShouldConstrainToRootBounds="False">
            <MenuFlyoutItem Click="MailAction_Click" KeyboardAcceleratorTextOverride="F2" Tag="rename" Text="{x:Bind Loc.Get('gallery.menu.rename')}" />
            <MenuFlyoutItem Click="MailAction_Click" KeyboardAcceleratorTextOverride="Ctrl+D" Tag="duplicate" Text="{x:Bind Loc.Get('gallery.menu.duplicate')}" />
            <MenuFlyoutSeparator />
            <MenuFlyoutItem Click="MailAction_Click" KeyboardAcceleratorTextOverride="Delete" Tag="delete" Text="{x:Bind Loc.Get('common.delete')}" />
        </MenuFlyout>
    </StackPanel.Resources>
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
