# Progress bar

How far a task has gone: WinUI's ProgressBar with its value beside it, or indeterminate when the total is unknown.

## Installing

```bash
npx create-bodyshell add progress-bar                 # in a project made by create-bodyshell (winui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/winui/progress-bar.json   # in any Microsoft.WindowsAppSDK [2.7.0,3.0.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings


## Example

From `src/Bodyshell/Views/Pages/ComponentsPage.xaml`, line 352:

```xaml
<StackPanel MaxWidth="480" HorizontalAlignment="Left" Spacing="8">
    <Grid>
        <TextBlock Text="{x:Bind Loc.Get('gallery.progress.copying')}" />
        <TextBlock HorizontalAlignment="Right" Text="{x:Bind Percent(CopyBar.Value), Mode=OneWay}" />
    </Grid>
    <ProgressBar x:Name="CopyBar" Width="480" AutomationProperties.Name="{x:Bind Loc.Get('gallery.progress.copying')}" Value="62" />
    <!-- Indeterminate: the total is not known. -->
    <TextBlock Margin="0,8,0,0" Text="{x:Bind Loc.Get('gallery.progress.checking')}" />
    <ProgressBar Width="480" AutomationProperties.Name="{x:Bind Loc.Get('gallery.progress.checking')}" IsIndeterminate="True" />
</StackPanel>
```
