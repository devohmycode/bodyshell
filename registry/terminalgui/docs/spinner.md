# Spinner

A spinner beside a label, `⠋ Working…` (`| Working...` in ASCII), one frame every tenth of a second on the app's timers while it turns (Spinner): Enter, Space or a click starts and stops it.

## Installing

```bash
npx create-bodyshell add spinner                 # in a project made by create-bodyshell (terminalgui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/terminalgui/spinner.json   # in any Terminal.Gui [2.6.0,2.7.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Components/Spinner.cs`

## Example

From `src/Bodyshell/Pages/ComponentsPage.cs`, line 117:

```csharp
Spinner = Control(new Spinner(Theme, turning =>
    turning ? I18n.T("gallery.spinner.working") + Theme.Symbols.Ellipsis : I18n.T("gallery.spinner.stopped")));
Append(Spinner);
```
