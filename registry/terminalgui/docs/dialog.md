# Confirmation dialog

A confirmation in the middle of the screen, on the theme's surface (ConfirmDialog, over Modal, a dialog that opens without a loop of its own): ← → or Tab choose a button, Enter presses it, Esc cancels; a dialog that deletes something starts on Cancel.

## Installing

```bash
npx create-bodyshell add dialog                 # in a project made by create-bodyshell (terminalgui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/terminalgui/dialog.json   # in any Terminal.Gui [2.6.0,2.7.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Components/Modal.cs`
- the components it uses: [button](button.md)

## Example

From `src/Bodyshell/Shell/AppShell.cs`, line 204:

```csharp
/// <summary>Asks for a confirmation in a dialog; <paramref name="answered"/> is told whether it was given.</summary>
/// <param name="danger">The confirmation deletes or loses something: the dialog starts on "Cancel".</param>
public void Confirm(string title, string message, string confirm, bool danger, Action<bool> answered)
{
    if (_app is null || _modal is not null)
    {
        return;
    }

    OpenModal(new ConfirmDialog(Theme, title, message, confirm, I18n.T("dialog.cancel"), danger, answered, Viewport.Width));
}
```
