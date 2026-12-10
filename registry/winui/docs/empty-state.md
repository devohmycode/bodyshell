# Empty state

What a page shows when it has nothing yet: an icon, a title, a text and an optional action.

## Installing

```bash
npx create-bodyshell add empty-state                 # in a project made by create-bodyshell (winui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/winui/empty-state.json   # in any Microsoft.WindowsAppSDK [2.7.0,3.0.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Controls/EmptyState.xaml`
- `Controls/EmptyState.xaml.cs`

## Example

From `src/Bodyshell/Views/Pages/ComponentsPage.xaml`, line 444:

```xaml
<controls:EmptyState
    ActionClick="EmptyState_ActionClick"
    ActionText="{x:Bind Loc.Get('gallery.empty.action')}"
    Glyph="&#xE8B7;"
    Text="{x:Bind Loc.Get('gallery.empty.text')}"
    Title="{x:Bind Loc.Get('gallery.empty.title')}" />
```
