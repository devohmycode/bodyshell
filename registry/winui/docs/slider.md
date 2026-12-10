# Slider

A value within a range: WinUI's Slider with a step and its value beside it; the gallery adds Page Up and Page Down (VolumeSlider_PreviewKeyDown).

## Installing

```bash
npx create-bodyshell add slider                 # in a project made by create-bodyshell (winui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/winui/slider.json   # in any Microsoft.WindowsAppSDK [2.7.0,3.0.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings


## Example

From `src/Bodyshell/Views/Pages/ComponentsPage.xaml`, line 200:

```xaml
<StackPanel Orientation="Horizontal" Spacing="16">
    <Slider
        x:Name="VolumeSlider"
        Width="280"
        Header="{x:Bind Loc.Get('gallery.volume')}"
        LargeChange="20"
        Maximum="100"
        PreviewKeyDown="VolumeSlider_PreviewKeyDown"
        SmallChange="5"
        StepFrequency="5"
        TickFrequency="10"
        TickPlacement="Outside"
        Value="40" />
    <TextBlock Margin="0,0,0,8" VerticalAlignment="Bottom" Text="{x:Bind Percent(VolumeSlider.Value), Mode=OneWay}" />
</StackPanel>
```
