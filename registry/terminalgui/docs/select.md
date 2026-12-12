# Dropdown list

A dropdown list, `[ English  ▾ ]` (Select): ← → choose the value before or after, Enter opens the list under the box, where ↑ ↓ move, Enter chooses and Esc closes; the open list pushes the page down.

## Installing

```bash
npx create-bodyshell add select                 # in a project made by create-bodyshell (terminalgui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/terminalgui/select.json   # in any Terminal.Gui [2.6.0,2.7.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Components/Select.cs`

## Example

From `src/Bodyshell/Pages/AppearancePage.cs`, line 45:

```csharp
Select language = Control(new Select(
    Theme,
    [
        I18n.T("appearance.language.system", ("language", I18n.NameOf(shell.Env.Language))),
        I18n.NameOf(Language.English),
        I18n.NameOf(Language.French),
    ],
    (int)settings.Language,
    option => shell.Change(current => current with { Language = (LanguageChoice)option })));
Append(new SettingRow(Theme, labels[1], language, I18n.T("appearance.language.hint"), labelWidth), gap: 1);
```
