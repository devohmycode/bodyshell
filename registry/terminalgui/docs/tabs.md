# Tabs

Tabs, each showing a text, on Terminal.Gui's Tabs (TabBar): ← → (h l) open the tab before or after, a click the tab under it; the open one stands out, the others are muted.

## Installing

```bash
npx create-bodyshell add tabs                 # in a project made by create-bodyshell (terminalgui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/terminalgui/tabs.json   # in any Terminal.Gui [2.6.0,2.7.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Components/TabBar.cs`

## Example

From `src/Bodyshell/Pages/ComponentsPage.cs`, line 81:

```csharp
string[] tabs = [I18n.T("gallery.tabs.general"), I18n.T("gallery.tabs.display"), I18n.T("gallery.tabs.advanced")];
Tabs = Control(new TabBar(Theme, [.. tabs.Select(tab => (tab, I18n.T("gallery.tabs.open", ("tab", tab))))]));
Append(Tabs, height: 5, width: 48);
```
