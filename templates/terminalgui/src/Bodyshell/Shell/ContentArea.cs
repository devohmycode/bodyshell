using System.Drawing;
using Bodyshell.Components;
using Bodyshell.Pages;
using Bodyshell.Theming;
using Terminal.Gui.Drawing;
using Terminal.Gui.ViewBase;
using Terminal.Gui.Views;

namespace Bodyshell.Shell;

/// <summary>
/// The content area: the page on screen in a box, which scrolls when the page is taller than the area (the shell
/// scrolls it with the wheel and the keys); the control that takes the focus is brought into view.
/// </summary>
public sealed class ContentArea : View
{
    private Page? _page;
    private View? _follow;

    public ContentArea(Theme theme)
    {
        CanFocus = true;
        Box.Frame(this, theme.Page);
        Padding.Thickness = new Thickness(1, 1, 1, 0);
        VerticalScrollBar.VisibilityMode = ScrollBarVisibilityMode.Auto;
    }

    /// <summary>The page on screen.</summary>
    public Page? Page => _page;

    // Whether the shell gave the area its size: a new area is laid out once before it has one.
    private bool Sized => Frame.Width > 4 && Frame.Height > 3;

    /// <summary>Puts a page on screen, from its top. The page it replaces is kept by the shell.</summary>
    public void Show(Page page)
    {
        if (_page is not null)
        {
            Remove(_page);
        }

        _page = page;
        _follow = null;
        Add(page);
        Viewport = Viewport with { Y = 0 };
        SetNeedsLayout();
    }

    /// <summary>Takes the page off, so that the shell can let it go.</summary>
    public void Clear()
    {
        if (_page is not null)
        {
            Remove(_page);
            _page = null;
        }
    }

    /// <summary>Brings a control of the page into view at the next layout.</summary>
    public void Follow(View control)
    {
        _follow = control;
        SetNeedsLayout();
    }

    /// <summary>Scrolls the page by a number of rows, as far as it goes.</summary>
    public void ScrollBy(int rows) => ScrollTo(Viewport.Y + rows);

    /// <summary>Scrolls the page to a row, as far as it goes.</summary>
    public void ScrollTo(int row)
    {
        int last = Math.Max(0, GetContentSize().Height - Viewport.Height);
        int y = Math.Clamp(row, 0, last);
        if (y != Viewport.Y)
        {
            Viewport = Viewport with { Y = y };
        }
    }

    protected override void OnSubViewLayout(LayoutEventArgs args)
    {
        if (_page is not null && Sized)
        {
            // The room inside the border and the padding. A page taller than the area leaves two columns: one to the
            // scroll bar, one between the text and the bar.
            int room = Frame.Width - 4;
            int rows = Frame.Height - 3;
            int width = room;
            int height = Math.Max(1, _page.Arrange(room));
            if (height > rows && room > 2)
            {
                width = room - 1;
                height = Math.Max(1, _page.Arrange(room - 2));
            }

            Size size = new(width, height);
            if (GetContentSize() != size)
            {
                SetContentSize(size);
            }
        }

        base.OnSubViewLayout(args);
    }

    protected override void OnSubViewsLaidOut(LayoutEventArgs args)
    {
        base.OnSubViewsLaidOut(args);
        if (!Sized)
        {
            return;
        }

        if (_follow is { } control && _page is not null)
        {
            _follow = null;
            // The row of the page that holds the control: its label and its hint come into view with it.
            View row = control;
            int y = 0;
            while (row.SuperView is { } parent && parent != _page)
            {
                row = parent;
            }

            if (row.SuperView == _page)
            {
                y = row.Frame.Y;
                int height = row.Frame.Height;
                if (y < Viewport.Y)
                {
                    ScrollTo(y);
                }
                else if (y + height > Viewport.Y + Viewport.Height)
                {
                    ScrollTo(Math.Min(y, y + height - Viewport.Height));
                }
            }
        }

        // A page that got shorter (a list closed, a wider area) must not stay scrolled past its end.
        ScrollTo(Viewport.Y);
    }
}
