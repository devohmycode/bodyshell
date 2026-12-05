using Bodyshell.Components;
using Bodyshell.Localization;
using Bodyshell.Pages;
using Bodyshell.Theming;
using Terminal.Gui.Drawing;
using Terminal.Gui.Input;
using Terminal.Gui.ViewBase;

namespace Bodyshell.Shell;

/// <summary>
/// The navigation pane: the pages, the current one marked with the pointer and the accent colour. ↑ ↓ (or k j) move,
/// Enter or Space opens the page under the pointer, a click opens the page under it.
/// </summary>
public sealed class NavPane : View
{
    private readonly AppShell _shell;

    public NavPane(AppShell shell)
    {
        _shell = shell;
        CanFocus = true;
        Box.Frame(this, shell.Theme.Page, I18n.T("pane.title"), offset: 1);
        Padding.Thickness = new Thickness(0, 1, 0, 0);
        Pointed = PageList.IndexOf(shell.Current);
    }

    /// <summary>The row under the pointer while the pane has the focus.</summary>
    public int Pointed { get; set; }

    protected override bool OnKeyDown(Key key)
    {
        int last = PageList.All.Count - 1;
        if (TextTools.IsUp(key))
        {
            Pointed = Math.Max(0, Pointed - 1);
        }
        else if (TextTools.IsDown(key))
        {
            Pointed = Math.Min(last, Pointed + 1);
        }
        else if (key == Key.Home)
        {
            Pointed = 0;
        }
        else if (key == Key.End)
        {
            Pointed = last;
        }
        else if (TextTools.IsPress(key))
        {
            _shell.Open(PageList.All[Math.Clamp(Pointed, 0, last)]);
        }
        else
        {
            return base.OnKeyDown(key);
        }

        SetNeedsDraw();
        return true;
    }

    protected override bool OnMouseEvent(Mouse mouse)
    {
        if (mouse.Flags.HasFlag(MouseFlags.LeftButtonClicked) && mouse.Position is { } at)
        {
            SetFocus();
            if (at.Y >= 0 && at.Y < PageList.All.Count)
            {
                _shell.Open(PageList.All[at.Y]);
            }

            return true;
        }

        return base.OnMouseEvent(mouse);
    }

    protected override void OnHasFocusChanged(bool newHasFocus, View? previousFocusedView, View? focusedView)
    {
        base.OnHasFocusChanged(newHasFocus, previousFocusedView, focusedView);
        SetNeedsDraw();
    }

    protected override bool OnDrawingContent(DrawContext? context)
    {
        Theme theme = _shell.Theme;
        Theme.Ground ground = theme.Page;
        int width = Viewport.Width;
        for (int i = 0; i < PageList.All.Count && i < Viewport.Height; i++)
        {
            PageId page = PageList.All[i];
            bool current = page == _shell.Current;
            string row = $" {(current ? theme.Symbols.Pointer : " ")} {PageList.Title(page)}";
            SetAttribute(HasFocus && i == Pointed
                ? ground.Selected(true)
                : current ? ground.Accent with { Style = ground.Accent.Style | TextStyle.Bold } : ground.Text);
            Move(0, i);
            AddStr(TextTools.Pad(TextTools.Truncate(row, width, theme.Symbols.Ellipsis), width));
        }

        return true;
    }
}
