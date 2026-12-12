# Checkbox

A checkbox, `[✓] Send me a weekly summary` (`[x]` in ASCII), on Terminal.Gui's CheckBox (Tick): Enter, Space or a click ticks and unticks it.

## Installing

```bash
npx create-bodyshell add checkbox                 # in a project made by create-bodyshell (terminalgui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/terminalgui/checkbox.json   # in any Terminal.Gui [2.6.0,2.7.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Components/Tick.cs`

## Example

From `src/Bodyshell/Pages/ComponentsPage.cs`, line 74:

```csharp
Check = Control(new Tick(Theme, I18n.T("gallery.check.label")));
Append(Check);
```
