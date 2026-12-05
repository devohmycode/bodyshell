using Bodyshell.Theming;
using Terminal.Gui.Input;
using Terminal.Gui.ViewBase;

namespace Bodyshell.Components;

/// <summary>
/// A dropdown list, <c>[ English              ▾ ]</c>: ← → choose the value before or after; Enter opens the list
/// under the box, where ↑ ↓ move, Enter chooses and Esc closes. The open list pushes the page down.
/// </summary>
public sealed class Select : View, IControl, IFlowItem, IFixedWidth
{
    /// <summary>The width of the box.</summary>
    public const int BoxWidth = 26;

    private readonly Theme _theme;
    private readonly IReadOnlyList<string> _options;
    private readonly Action<int> _changed;
    private int _cursor;

    /// <param name="changed">Called with the value chosen, when it changes.</param>
    public Select(Theme theme, IReadOnlyList<string> options, int selected, Action<int> changed)
    {
        _theme = theme;
        _options = options;
        _changed = changed;
        Selected = Math.Clamp(selected, 0, Math.Max(0, options.Count - 1));
        CanFocus = true;
        Width = BoxWidth;
        Height = 1;
    }

    public ControlKind Kind => ControlKind.Select;

    public bool Expanded => Open;

    public int Columns => BoxWidth;

    /// <summary>The value chosen.</summary>
    public int Selected { get; private set; }

    /// <summary>Whether the list of values is open under the box.</summary>
    public bool Open { get; private set; }

    public int Fit(int width)
    {
        Width = Math.Max(8, Math.Min(BoxWidth, width));
        int rows = 1 + (Open ? _options.Count : 0);
        Height = rows;
        return rows;
    }

    /// <summary>Chooses a value, and says so when it changed.</summary>
    public void Choose(int option)
    {
        option = Math.Clamp(option, 0, Math.Max(0, _options.Count - 1));
        if (option == Selected)
        {
            return;
        }

        Selected = option;
        SetNeedsDraw();
        _changed(option);
    }

    protected override bool OnKeyDown(Key key)
    {
        if (!Open)
        {
            if (key == Key.CursorLeft || TextTools.IsChar(key, 'h'))
            {
                Choose(Selected - 1);
            }
            else if (key == Key.CursorRight || TextTools.IsChar(key, 'l'))
            {
                Choose(Selected + 1);
            }
            else if (TextTools.IsPress(key))
            {
                SetOpen(true);
            }
            else
            {
                return base.OnKeyDown(key);
            }

            return true;
        }

        if (TextTools.IsUp(key))
        {
            _cursor = Math.Max(0, _cursor - 1);
        }
        else if (TextTools.IsDown(key))
        {
            _cursor = Math.Min(_options.Count - 1, _cursor + 1);
        }
        else if (TextTools.IsPress(key))
        {
            int chosen = _cursor;
            SetOpen(false);
            Choose(chosen);
        }
        else if (key == Key.Esc)
        {
            SetOpen(false);
        }
        else if (key != Key.CursorLeft && key != Key.CursorRight)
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
            if (at.Y == 0)
            {
                SetOpen(!Open);
            }
            else if (Open && at.Y - 1 < _options.Count)
            {
                int chosen = at.Y - 1;
                SetOpen(false);
                Choose(chosen);
            }

            return true;
        }

        return base.OnMouseEvent(mouse);
    }

    // The focus leaves: the list closes behind it.
    protected override void OnHasFocusChanged(bool newHasFocus, View? previousFocusedView, View? focusedView)
    {
        base.OnHasFocusChanged(newHasFocus, previousFocusedView, focusedView);
        if (!newHasFocus)
        {
            SetOpen(false);
        }

        SetNeedsDraw();
    }

    protected override bool OnDrawingContent(DrawContext? context)
    {
        Symbols symbols = _theme.Symbols;
        int width = Viewport.Width;
        int inner = Math.Max(1, width - 6);
        string shown = _options.Count == 0 ? string.Empty : _options[Selected];
        SetAttribute(HasFocus ? _theme.Page.Focus : _theme.Page.Text);
        Move(0, 0);
        AddStr($"[ {TextTools.Pad(TextTools.Truncate(shown, inner, symbols.Ellipsis), inner)} {symbols.Dropdown} ]");
        if (!Open)
        {
            return true;
        }

        for (int i = 0; i < _options.Count; i++)
        {
            bool here = i == _cursor;
            SetAttribute(here ? _theme.Raised.Selected(true) : _theme.Raised.Text);
            Move(0, 1 + i);
            string option = TextTools.Truncate(_options[i], Math.Max(1, width - 4), symbols.Ellipsis);
            AddStr(TextTools.Pad($"  {(here ? symbols.Pointer : " ")} {option}", width));
        }

        return true;
    }

    private void SetOpen(bool open)
    {
        if (Open == open)
        {
            return;
        }

        Open = open;
        _cursor = Selected;
        // The page lays itself out again: the list takes rows, or gives them back.
        SetNeedsLayout();
        SetNeedsDraw();
    }
}
