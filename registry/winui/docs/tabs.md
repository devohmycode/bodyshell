# Tabs

Switches between panels of one page: WinUI's SelectorBar, one tab stop; the gallery opens the tab the arrows move to (FileTabs_GotFocus).

## Installing

```bash
npx create-bodyshell add tabs                 # in a project made by create-bodyshell (winui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/winui/tabs.json   # in any Microsoft.WindowsAppSDK [2.7.0,3.0.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings


## Example

From `src/Bodyshell/Views/Pages/ComponentsPage.xaml`, line 221:

```xaml
<StackPanel Spacing="8">
    <SelectorBar x:Name="FileTabs" GotFocus="FileTabs_GotFocus" SelectionChanged="FileTabs_SelectionChanged">
        <SelectorBarItem x:Name="RecentTab" IsSelected="True" Text="{x:Bind Loc.Get('gallery.tabs.recent')}" />
        <SelectorBarItem x:Name="SharedTab" Text="{x:Bind Loc.Get('gallery.tabs.shared')}" />
        <SelectorBarItem x:Name="FavoriteTab" Text="{x:Bind Loc.Get('gallery.tabs.favorites')}" />
    </SelectorBar>
    <TextBlock x:Name="TabPanel" Margin="8,0" TextWrapping="Wrap" />
</StackPanel>
```
