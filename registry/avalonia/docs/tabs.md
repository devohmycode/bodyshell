# Tabs

Avalonia's TabControl with body-sized headers and an accent pill under the chosen tab; the tab row is one tab stop and the arrows move between tabs.

## Installing

```bash
npx create-bodyshell add tabs                 # in a project made by create-bodyshell (avalonia)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/avalonia/tabs.json   # in any Avalonia [12.1.4,13.0.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Styles/Tabs.axaml`
- `<StyleInclude Source="avares://{pascal}/Styles/Tabs.axaml" />` in `App.axaml`

## Example

From `src/Bodyshell/Views/Pages/ComponentsPage.axaml`, line 191:

```axaml
<Border Grid.Column="2" Classes="card">
  <StackPanel Spacing="8">
    <TextBlock Classes="label" Text="{DynamicResource components.name.tabs}" />
    <!-- The tab row is one tab stop; the arrows move between tabs. -->
    <TabControl x:Name="ProjectTabs" AutomationProperties.Name="{DynamicResource components.tabs.label}">
      <TabItem Header="{DynamicResource components.tabs.overview}">
        <TextBlock Classes="muted" Margin="2,10,0,0" TextWrapping="Wrap" Text="{DynamicResource components.tabs.overview_text}" />
      </TabItem>
      <TabItem Header="{DynamicResource components.tabs.members}">
        <TextBlock Classes="muted" Margin="2,10,0,0" TextWrapping="Wrap" Text="{DynamicResource components.tabs.members_text}" />
      </TabItem>
      <TabItem Header="{DynamicResource components.tabs.history}">
        <TextBlock Classes="muted" Margin="2,10,0,0" TextWrapping="Wrap" Text="{DynamicResource components.tabs.history_text}" />
      </TabItem>
    </TabControl>
  </StackPanel>
</Border>
```
