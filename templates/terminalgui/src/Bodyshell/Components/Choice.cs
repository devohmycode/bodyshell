using Bodyshell.Theming;
using Terminal.Gui.Input;
using Terminal.Gui.ViewBase;

namespace Bodyshell.Components;

/// <summary>
/// Radio buttons on one row, <c>( ) System   (•) Dark   ( ) Light</c>: ← → choose the option before or after, Enter
/// and Space the next one, a click the option under it.
/// </summary>
public sealed class Choice : View, IControl, IFixedWidth
{
    private readonly Theme _theme;
    private readonly IReadOnlyList<string> _options;
    private readonly Action<int> _changed;
    private int _gap;

    /// <param name="gap">The columns between two options.</param>
    /// <param name="changed">Called with the option chosen, when it changes.</param>
    public Choice(Theme theme, IReadOnlyList<string> options, int selected, Action<int> changed, int gap = 3)
    {
        _theme = theme;
        _options = options;
        _gap = gap;
        _changed = changed;
        Selected = Math.Clamp(selected, 0, Math.Max(0, options.Count - 1));
        CanFocus = true;
        Height = 1;
        Width = Columns;
    }

    public ControlKind Kind => ControlKind.Choice;

    /// <summary>The columns the row of options takes.</summary>
    public int Columns => Places().LastOrDefault().End;

    /// <summary>The columns between two options.</summary>
    public int Gap
    {
        get => _gap;
        set
        {
            _gap = value;
            Width = Columns;
            SetNeedsDraw();
        }
    }

    /// <summary>The option chosen.</summary>
    public int Selected { get; private set; }

    /// <summary>Chooses an option, and says so when it changed.</summary>
    public void Select(int option)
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
        if (key == Key.CursorLeft || TextTools.IsChar(key, 'h'))
        {
            Select(Selected - 1);
        }
        else if (key == Key.CursorRight || TextTools.IsChar(key, 'l'))
        {
            Select(Selected + 1);
        }
        else if (TextTools.IsPress(key))
        {
            Select((Selected + 1) % Math.Max(1, _options.Count));
        }
        else
        {
            return base.OnKeyDown(key);
        }

        return true;
    }

    protected override bool OnMouseEvent(Mouse mouse)
    {
        if (mouse.Flags.HasFlag(MouseFlags.LeftButtonClicked) && mouse.Position is { } at)
        {
            SetFocus();
            List<(int Start, int End)> places = Places();
            int option = places.FindIndex(place => at.X >= place.Start && at.X < place.End);
            if (option >= 0)
            {
                Select(option);
            }

            return true;
        }

        return base.OnMouseEvent(mouse);
    }

    protected override bool OnDrawingContent(DrawContext? context)
    {
        Theme.Ground ground = _theme.Page;
        List<(int Start, int End)> places = Places();
        for (int i = 0; i < _options.Count; i++)
        {
            bool chosen = i == Selected;
            SetAttribute(chosen ? (HasFocus ? ground.Focus : ground.Accent) : ground.Text);
            Move(places[i].Start, 0);
            AddStr(Label(i));
        }

        return true;
    }

    private string Label(int option) =>
        $"{(option == Selected ? _theme.Symbols.RadioOn : _theme.Symbols.RadioOff)} {_options[option]}";

    // The columns where each option starts and ends.
    private List<(int Start, int End)> Places()
    {
        List<(int Start, int End)> places = [];
        int x = 0;
        for (int i = 0; i < _options.Count; i++)
        {
            int width = TextTools.Width(Label(i));
            places.Add((x, x + width));
            x += width + _gap;
        }

        return places;
    }
}
