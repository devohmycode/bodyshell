using System.Text;
using Bodyshell.Components;
using Bodyshell.Theming;
using Terminal.Gui.Drawing;
using Terminal.Gui.Input;
using Terminal.Gui.Text;
using Terminal.Gui.ViewBase;
using Attribute = Terminal.Gui.Drawing.Attribute;

namespace Bodyshell.Agents;

/// <summary>
/// Composer: the field where a message is written, after its prompt mark <c>&gt;</c>, with a placeholder while it is
/// empty. It grows from one line to five. Enter sends; Ctrl+J, or Alt+Enter where the terminal reports it, adds a
/// line; ↑ in an empty composer brings back the last message sent; ← → ↑ ↓, Home, End, Backspace and Delete edit.
/// While the agent answers it takes no text, and says why when there is a reason to give (<see cref="Notice"/>); Esc
/// then stops the answer. It takes every printable key, <c>q</c> and <c>?</c> included, while it takes text.
/// </summary>
public sealed class Composer : View, IFlowItem, IControl
{
    /// <summary>The composer grows to this many lines, then scrolls.</summary>
    public const int MostLines = 5;

    private readonly Theme _theme;
    private readonly string _placeholder;
    private List<Rune> _text = [];
    private int _cursor;
    private bool _busy;
    private string? _notice;
    private int _width;

    public Composer(Theme theme, string placeholder)
    {
        _theme = theme;
        _placeholder = placeholder;
        CanFocus = true;
        Width = 1;
        Height = 1;
        SetScheme(theme.Page.Scheme);
    }

    public ControlKind Kind => ControlKind.Field;

    /// <summary>What is written.</summary>
    public string Draft
    {
        get => string.Concat(_text);
        set
        {
            _text = [.. value.EnumerateRunes()];
            _cursor = _text.Count;
            Edited(notify: false);
        }
    }

    /// <summary>Where the cursor stands, in characters from the start.</summary>
    public int Caret => _cursor;

    /// <summary>The agent answers: the composer takes no text.</summary>
    public bool Busy
    {
        get => _busy;
        set
        {
            if (_busy != value)
            {
                _busy = value;
                Edited(notify: false);
            }
        }
    }

    /// <summary>What it says in place of the text while the agent is busy (<c>Waiting for your answer…</c>).</summary>
    public string? Notice
    {
        get => _notice;
        set
        {
            if (_notice != value)
            {
                _notice = value;
                SetNeedsDraw();
            }
        }
    }

    /// <summary>The last message sent, which ↑ brings back into an empty composer.</summary>
    public string? Recall { get; set; }

    /// <summary>Enter, with something written.</summary>
    public event Action<string>? Submitted;

    /// <summary>The text changed.</summary>
    public event Action<string>? DraftChanged;

    /// <summary>Esc while the agent answers.</summary>
    public event Action? Stopped;

    /// <summary>PgUp (-1) or PgDn (+1): the conversation scrolls.</summary>
    public event Action<int>? Scrolled;

    /// <summary>The rows the composer takes at a width: one while it is busy or empty, up to five as the text grows.</summary>
    public int RowsFor(int width) => _busy || _text.Count == 0 ? 1 : Math.Min(MostLines, Wrap(Math.Max(1, width - 2)).Rows.Count);

    public int Fit(int width)
    {
        _width = Math.Max(1, width);
        Width = _width;
        Height = RowsFor(_width);
        SetNeedsDraw();
        return RowsFor(_width);
    }

    protected override bool OnKeyDown(Key key)
    {
        if (key == Key.PageUp || key == Key.PageDown)
        {
            Scrolled?.Invoke(key == Key.PageUp ? -1 : 1);
            return true;
        }

        if (key == Key.Esc)
        {
            if (!_busy)
            {
                return base.OnKeyDown(key);
            }

            Stopped?.Invoke();
            return true;
        }

        if (_busy)
        {
            // No text while the agent answers; the help (?) and the keys with Ctrl still work.
            return !TextTools.IsChar(key, '?') && !key.IsCtrl;
        }

        int room = Math.Max(1, (_width > 0 ? _width : 40) - 2);
        if (key == Key.Enter)
        {
            if (Draft.Trim().Length > 0)
            {
                Submitted?.Invoke(Draft);
            }
        }
        else if (key == Key.J.WithCtrl || key == Key.Enter.WithAlt)
        {
            Insert(new Rune('\n'));
        }
        else if (key == Key.CursorUp && _text.Count == 0 && !string.IsNullOrEmpty(Recall))
        {
            Draft = Recall;
            DraftChanged?.Invoke(Draft);
        }
        else if (key == Key.CursorUp || key == Key.CursorDown)
        {
            (List<string> rows, int row, int column, List<int> starts) = Wrap(room);
            int target = row + (key == Key.CursorUp ? -1 : 1);
            if (target >= 0 && target < rows.Count)
            {
                int length = rows[target].EnumerateRunes().Count();
                // On a row cut by the width, the cursor stays on it rather than at the start of the next.
                bool cut = length > 0 && target + 1 < starts.Count && starts[target + 1] == starts[target] + length;
                _cursor = starts[target] + Math.Min(column, cut ? length - 1 : length);
                Edited(notify: false);
            }
        }
        else if (key == Key.CursorLeft || key == Key.CursorRight)
        {
            _cursor = Math.Clamp(_cursor + (key == Key.CursorLeft ? -1 : 1), 0, _text.Count);
            Edited(notify: false);
        }
        else if (key == Key.Home || key == Key.End)
        {
            int home = _cursor;
            while (home > 0 && _text[home - 1].Value != '\n')
            {
                home--;
            }

            int end = _cursor;
            while (end < _text.Count && _text[end].Value != '\n')
            {
                end++;
            }

            _cursor = key == Key.Home ? home : end;
            Edited(notify: false);
        }
        else if (key == Key.Backspace)
        {
            if (_cursor > 0)
            {
                _text.RemoveAt(--_cursor);
                Edited(notify: true);
            }
        }
        else if (key == Key.Delete || key == Key.DeleteChar)
        {
            if (_cursor < _text.Count)
            {
                _text.RemoveAt(_cursor);
                Edited(notify: true);
            }
        }
        else if (!key.IsCtrl && !key.IsAlt && key.AsRune.Value >= ' ' && !Rune.IsControl(key.AsRune))
        {
            Insert(key.AsRune);
        }
        else
        {
            return base.OnKeyDown(key);
        }

        return true;
    }

    protected override void OnHasFocusChanged(bool newHasFocus, View? previousFocusedView, View? focusedView)
    {
        base.OnHasFocusChanged(newHasFocus, previousFocusedView, focusedView);
        SetNeedsDraw();
    }

    protected override bool OnDrawingContent(DrawContext? context)
    {
        Theme.Ground ground = _theme.Page;
        int width = Viewport.Width;
        int room = Math.Max(1, width - 2);
        Attribute cursor = ground.Text with { Style = TextStyle.Reverse };
        bool showCursor = HasFocus && !_busy;
        if (_busy || _text.Count == 0)
        {
            string shown = _busy ? _notice ?? string.Empty : _placeholder;
            Write(0, 0, "> ", ground.Accent);
            string fitted = TextTools.Truncate(shown, room, _theme.Symbols.Ellipsis);
            Write(2, 0, fitted, ground.Muted);
            if (showCursor)
            {
                // The cursor stands on the placeholder's first letter.
                Write(2, 0, fitted.Length > 0 ? char.ConvertFromUtf32(fitted.EnumerateRunes().First().Value) : " ", cursor);
            }

            return true;
        }

        (List<string> rows, int row, int column, _) = Wrap(room);
        int height = Math.Min(MostLines, rows.Count);
        int first = Math.Clamp(row - height + 1, 0, Math.Max(0, rows.Count - height));
        for (int i = 0; i < height && first + i < rows.Count; i++)
        {
            int index = first + i;
            Write(0, i, index == 0 ? "> " : "  ", ground.Accent);
            Write(2, i, rows[index], ground.Text);
            if (showCursor && index == row)
            {
                List<Rune> runes = [.. rows[index].EnumerateRunes()];
                Write(2 + TextTools.Width(string.Concat(runes.Take(column))), i, column < runes.Count ? runes[column].ToString() : " ", cursor);
            }
        }

        return true;
    }

    private void Write(int x, int y, string text, Attribute look)
    {
        SetAttribute(look);
        Move(x, y);
        AddStr(text);
    }

    internal void LineBreak() => Insert(new Rune('\n'));

    private void Insert(Rune rune)
    {
        _text.Insert(_cursor++, rune);
        Edited(notify: true);
    }

    // The text changed or the cursor moved: drawn again, and the page laid out again when the composer grows or shrinks.
    private void Edited(bool notify)
    {
        if (_width > 0 && Frame.Height != RowsFor(_width))
        {
            Fit(_width);
            SetNeedsLayout();
        }

        SetNeedsDraw();
        if (notify)
        {
            DraftChanged?.Invoke(Draft);
        }
    }

    // The rows the text takes once cut at `room` columns, where each row starts, and the row and column of the cursor.
    private (List<string> Rows, int Row, int Column, List<int> Starts) Wrap(int room)
    {
        List<string> rows = [];
        List<int> starts = [];
        StringBuilder current = new();
        int used = 0;
        int rowStart = 0;
        for (int i = 0; i < _text.Count; i++)
        {
            Rune rune = _text[i];
            if (rune.Value == '\n')
            {
                rows.Add(current.ToString());
                starts.Add(rowStart);
                current.Clear();
                used = 0;
                rowStart = i + 1;
                continue;
            }

            int columns = Math.Max(1, rune.GetColumns());
            if (used > 0 && used + columns > room)
            {
                rows.Add(current.ToString());
                starts.Add(rowStart);
                current.Clear();
                used = 0;
                rowStart = i;
            }

            current.Append(rune.ToString());
            used += columns;
        }

        rows.Add(current.ToString());
        starts.Add(rowStart);
        int row = starts.FindLastIndex(start => start <= _cursor);
        int column = _cursor - starts[row];
        if (TextTools.Width(rows[row]) >= room && column >= rows[row].EnumerateRunes().Count())
        {
            // At the end of a full row, the cursor starts a row of its own.
            rows.Insert(row + 1, string.Empty);
            starts.Insert(row + 1, _cursor);
            row++;
            column = 0;
        }

        return (rows, row, column, starts);
    }
}
