// The Menu key and Shift+F10 open the context menu of the focused control (or of the nearest control round it that
// has one), as a right click does, on every system. The menu opens on the key's release and the release is marked
// handled, so Windows does not open it a second time from its own WM_CONTEXTMENU.

using Avalonia;
using Avalonia.Controls;
using Avalonia.Input;
using Avalonia.Interactivity;
using Avalonia.VisualTree;

namespace Bodyshell.Controls;

public static class ContextMenuKeys
{
    private static bool _registered;

    /// <summary>Whether a key opens a context menu.</summary>
    public static bool Opens(Key key, KeyModifiers modifiers) =>
        (key == Key.Apps && modifiers == KeyModifiers.None) || (key == Key.F10 && modifiers == KeyModifiers.Shift);

    /// <summary>Call once, at start-up.</summary>
    public static void Register()
    {
        if (_registered)
            return;
        _registered = true;
        InputElement.KeyUpEvent.AddClassHandler<TopLevel>(OnKeyUp, RoutingStrategies.Bubble);
    }

    private static void OnKeyUp(TopLevel top, KeyEventArgs e)
    {
        if (e.Handled || !Opens(e.Key, e.KeyModifiers))
            return;
        for (var control = e.Source as Control; control is not null; control = control.GetVisualParent() as Control)
        {
            if (control.ContextMenu is { } menu)
            {
                if (!menu.IsOpen)
                    menu.Open(control);
                e.Handled = true;
                return;
            }
            if (control.ContextFlyout is { } flyout)
            {
                if (!flyout.IsOpen)
                    flyout.ShowAt(control);
                e.Handled = true;
                return;
            }
        }
    }
}
