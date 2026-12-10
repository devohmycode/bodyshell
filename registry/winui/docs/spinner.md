# Spinner

Something is going on, for how long nobody knows: WinUI's ProgressRing with an accessible name, active while the task runs.

## Installing

```bash
npx create-bodyshell add spinner                 # in a project made by create-bodyshell (winui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/winui/spinner.json   # in any Microsoft.WindowsAppSDK [2.7.0,3.0.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings


## Example

From `src/Bodyshell/Views/Pages/ComponentsPage.xaml`, line 368:

```xaml
<!-- Turns while the task runs (ComponentsPage.xaml.cs, Sync_Click), and stops when it ends. -->
<StackPanel Orientation="Horizontal" Spacing="12">
    <Button Click="Sync_Click" Content="{x:Bind Loc.Get('gallery.spinner.start')}" />
    <ProgressRing
        x:Name="SyncRing"
        Width="20"
        Height="20"
        AutomationProperties.Name="{x:Bind Loc.Get('gallery.spinner.label')}"
        IsActive="False"
        Value="25" />
    <TextBlock x:Name="SyncStatus" VerticalAlignment="Center" />
</StackPanel>
```
