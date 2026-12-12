# Toast

A notification: a small box on the theme's surface, its border in the success or the danger colour (Toast), which the app shows at the bottom right of its content for three seconds.

## Installing

```bash
npx create-bodyshell add toast                 # in a project made by create-bodyshell (terminalgui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/terminalgui/toast.json   # in any Terminal.Gui [2.6.0,2.7.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Components/Toast.cs`

## Example

From `src/Bodyshell/Shell/AppShell.cs`, line 185:

```csharp
/// <summary>Shows a notification, which goes away by itself.</summary>
public void Notify(string text, ToastKind kind)
{
    DropToast();
    // The room inside the content area, whose box and padding take four columns.
    int room = Viewport.Width - (PaneShown ? PaneWidth(Viewport.Width) : 0) - 4;
    _toast = new Toast(Theme, text, kind, Math.Max(10, room));
    Add(_toast);
    _toastTimeout = _app?.AddTimeout(Toast.Life, () =>
    {
        _toastTimeout = null;
        DropToast();
        return false;
    });
    SetNeedsLayout();
}
```
