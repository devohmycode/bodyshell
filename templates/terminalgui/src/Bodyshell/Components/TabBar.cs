using Bodyshell.Theming;
using Terminal.Gui.Drawing;
using Terminal.Gui.Input;
using Terminal.Gui.ViewBase;
using Terminal.Gui.Views;

namespace Bodyshell.Components;

/// <summary>
/// Tabs, on Terminal.Gui's <see cref="Tabs"/>: ← → (or h l) open the tab before or after, round; a click opens the
/// tab under it. Each tab shows a text.
/// </summary>
public sealed class TabBar : Tabs, IControl
{
    private readonly Theme _theme;
    private readonly List<View> _tabs = [];

    /// <param name="tabs">Each tab's title and the text it shows.</param>
    /// <param name="changed">Called with the tab that opens.</param>
    public TabBar(Theme theme, IReadOnlyList<(string Title, string Text)> tabs, Action<int>? changed = null)
    {
        _theme = theme;
        TabLineStyle = LineStyle.Single;
        Width = Dim.Fill();
        // The tabs' row and its two lines, a row of text, the bottom line.
        Height = 5;
        foreach ((string title, string text) in tabs)
        {
            View tab = new() { Title = title, CanFocus = true };
            tab.Add(new Paragraph(text, theme.Page, theme.Page.Text) { X = 1, Width = Dim.Fill(1) });
            _tabs.Add(tab);
            Add(tab);
        }

        Paint();
        ValueChanged += (_, _) => changed?.Invoke(Selected);
        HasFocusChanged += (_, _) => Paint();
        // ↑ ↓ go to the control before or after, as everywhere on a page.
        KeyBindings.Remove(Key.CursorUp);
        KeyBindings.Remove(Key.CursorDown);
        KeyBindings.Add(Key.H, Command.Left);
        KeyBindings.Add(Key.L, Command.Right);
    }

    public ControlKind Kind => ControlKind.Tabs;

    /// <summary>The tab that is open, from 0.</summary>
    public int Selected => Value is { } tab ? Math.Max(0, _tabs.IndexOf(tab)) : 0;

    // The open tab stands out: the selection's colours with the focus, the accent without; the others are muted.
    private void Paint()
    {
        Theme.Ground ground = _theme.Page;
        Scheme scheme = new(ground.Scheme)
        {
            Normal = ground.Muted,
            Focus = HasFocus ? ground.Selected(true) : ground.Accent with { Style = ground.Accent.Style | TextStyle.Bold },
        };
        foreach (View tab in _tabs)
        {
            tab.SetScheme(scheme);
            tab.SetNeedsDraw();
        }

        SetNeedsDraw();
    }
}
