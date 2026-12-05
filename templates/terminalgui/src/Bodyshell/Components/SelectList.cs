using System.Collections.ObjectModel;
using Bodyshell.Theming;
using Terminal.Gui.Drawing;
using Terminal.Gui.Input;
using Terminal.Gui.Views;

namespace Bodyshell.Components;

/// <summary>
/// A list in a titled box, on Terminal.Gui's <see cref="ListView"/>: ↑ ↓ (or k j), Home and End move, Enter or Space
/// picks the row, a click picks the row under it.
/// </summary>
public sealed class SelectList : ListView, IControl
{
    private readonly Action<int>? _picked;

    /// <param name="picked">Called with the row Enter picks.</param>
    public SelectList(Theme theme, string title, IEnumerable<string> items, Action<int>? picked = null)
    {
        _picked = picked;
        ObservableCollection<string> rows = [.. items];
        SetSource(rows);
        SelectedItem = rows.Count > 0 ? 0 : null;
        Box.Frame(this, theme.Page, title);
        Padding.Thickness = new Thickness(1, 0, 1, 0);
        Height = rows.Count + 2;
        // Letters are the shell's keys (q, ?, the digits), not a search in the list.
        KeystrokeNavigator = null;
        KeyBindings.Add(Key.K, Command.Up);
        KeyBindings.Add(Key.J, Command.Down);
    }

    public ControlKind Kind => ControlKind.List;

    /// <summary>The row under the pointer.</summary>
    public int Row => SelectedItem ?? 0;

    protected override bool OnKeyDown(Key key)
    {
        if (TextTools.IsPress(key))
        {
            _picked?.Invoke(Row);
            return true;
        }

        return base.OnKeyDown(key);
    }
}
