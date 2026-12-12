# Setting row

A row of a settings page (SettingRow): a label, the control or the value beside it, or under it when there is no room, and a hint under them; the label takes the accent while its control has the focus.

## Installing

```bash
npx create-bodyshell add setting-row                 # in a project made by create-bodyshell (terminalgui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/terminalgui/setting-row.json   # in any Terminal.Gui [2.6.0,2.7.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Components/SettingRow.cs`

## Example

From `src/Bodyshell/Pages/AppearancePage.cs`, line 36:

```csharp
_theme = Control(new Choice(
    Theme,
    [I18n.T("appearance.theme.system"), I18n.T("appearance.theme.dark"), I18n.T("appearance.theme.light")],
    (int)settings.Theme,
    option => shell.Change(current => current with { Theme = (ThemeChoice)option })));
Append(new SettingRow(Theme, labels[0], _theme, I18n.T("appearance.theme.hint"), labelWidth), gap: 1);
```
