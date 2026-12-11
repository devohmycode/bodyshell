# Slider

Avalonia's Slider with a step (TickFrequency, IsSnapToTickEnabled) and its value shown beside its label; the arrows, Page Up and Page Down, Home and End move it.

## Installing

```bash
npx create-bodyshell add slider                 # in a project made by create-bodyshell (avalonia)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/avalonia/slider.json   # in any Avalonia [12.1.4,13.0.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Styles/Slider.axaml`
- `<StyleInclude Source="avares://{pascal}/Styles/Slider.axaml" />` in `App.axaml`

## Example

From `src/Bodyshell/Views/Pages/ComponentsPage.axaml`, line 176:

```axaml
<Border Classes="card">
  <StackPanel Spacing="8">
    <TextBlock Classes="label" Text="{DynamicResource components.name.slider}" />
    <!-- Steps of 5; the arrows move a step, Page Up and Page Down 20, Home and End to the ends. -->
    <DockPanel>
      <TextBlock DockPanel.Dock="Right" FontWeight="SemiBold" Text="{Binding Volume, StringFormat={}{0:0}}" />
      <Label Classes="field" Target="{Binding #VolumeSlider}" Content="{DynamicResource components.slider.volume}" />
    </DockPanel>
    <Slider x:Name="VolumeSlider" Minimum="0" Maximum="100" SmallChange="5" LargeChange="20" TickFrequency="5" IsSnapToTickEnabled="True"
            Value="{Binding Volume}" AutomationProperties.Name="{DynamicResource components.slider.volume}" />
  </StackPanel>
</Border>
```
