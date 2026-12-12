# Button

A button, `[ Restore the defaults ]`, on Terminal.Gui's Button with no shadow and no hot key (AppButton): Enter, Space or a click presses it.

## Installing

```bash
npx create-bodyshell add button                 # in a project made by create-bodyshell (terminalgui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/terminalgui/button.json   # in any Terminal.Gui [2.6.0,2.7.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Components/AppButton.cs`

## Example

From `src/Bodyshell/Pages/AppearancePage.cs`, line 72:

```csharp
Append(Control(new AppButton(I18n.T("appearance.restore"), AskToRestore)), gap: 1);
```
