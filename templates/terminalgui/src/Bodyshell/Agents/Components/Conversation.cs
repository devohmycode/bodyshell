using Bodyshell.Components;
using Bodyshell.Localization;
using Bodyshell.Theming;
using Terminal.Gui.Drawing;
using Terminal.Gui.Input;
using Terminal.Gui.ViewBase;
using Attribute = Terminal.Gui.Drawing.Attribute;

namespace Bodyshell.Agents;

/// <summary>
/// Conversation: the turns, in a window of <see cref="Rows"/> rows that scrolls. It follows the latest line while the
/// reader is at the bottom; scrolling up lets go, and a <c>↓ new</c> mark shows in the bottom right corner when
/// something arrives meanwhile; End (or PgDn down to the bottom) follows again. With the focus, ↑ ↓ (or k j) choose
/// among the blocks that fold (reasoning, tool calls), Enter or Space folds or unfolds the chosen one, and Esc stops
/// the answer in progress. While the approval's card has the keys (<see cref="ApprovalFocused"/>), it takes them.
/// </summary>
public sealed class Conversation : View, IFlowItem, IControl
{
    private readonly Theme _theme;
    private readonly List<Message> _messages = [];
    private readonly List<int> _starts = [];
    private readonly NewMark _mark;
    private Chat _chat = new();
    private TimeSpan _now;
    private int _width;
    private int _rows = 10;
    private int _top;
    private bool _following = true;
    private bool _unseen;
    private bool _approvalFocused;
    private bool _reveal;
    private (int Turn, int Block)? _chosen;

    public Conversation(Theme theme)
    {
        _theme = theme;
        CanFocus = true;
        Width = 1;
        Height = 1;
        SetScheme(theme.Page.Scheme);
        _mark = new NewMark(theme) { Visible = false };
        Add(_mark);
    }

    public ControlKind Kind => ControlKind.List;

    /// <summary>How many rows the window shows: the page gives it the room above the composer.</summary>
    public int Rows
    {
        get => _rows;
        set => _rows = Math.Max(1, value);
    }

    /// <summary>The first row of the conversation in the window.</summary>
    public int Top => _top;

    /// <summary>How many rows the whole conversation takes.</summary>
    public int Total { get; private set; }

    /// <summary>Whether the window follows the latest line.</summary>
    public bool Following => _following;

    /// <summary>Whether the <c>↓ new</c> mark shows: something arrived below the window.</summary>
    public bool Unseen => _unseen && !_following;

    /// <summary>Whether the approval's card has the keys (it does while the conversation has the focus).</summary>
    public bool ApprovalFocused
    {
        get => _approvalFocused && _chat.Asking() is not null;
        set
        {
            _approvalFocused = value;
            Render();
        }
    }

    /// <summary>The block chosen with ↑ ↓, as (turn, block), while the conversation has the focus and the card does not.</summary>
    public (int Turn, int Block)? Selected => HasFocus && !ApprovalFocused ? Chosen() : null;

    /// <summary>The messages, one per turn.</summary>
    public IReadOnlyList<Message> Messages => _messages;

    /// <summary>Enter or Space on a block that folds.</summary>
    public event Action<(int Turn, int Block)>? Folded;

    /// <summary>The person answered the approval: the id of its tool call and the answer.</summary>
    public event Action<string, Decision>? Answered;

    /// <summary>Esc while the agent answers.</summary>
    public event Action? Stopped;

    /// <summary>Shows the conversation: the turns already there are updated, the new ones added.</summary>
    /// <param name="now">The clock's time, for how long the model has thought so far.</param>
    public void Show(Chat chat, TimeSpan now)
    {
        if (chat.Version != _chat.Version && !_following)
        {
            _unseen = true;
        }

        _chat = chat;
        _now = now;
        Render();
    }

    /// <summary>Scrolls by a number of rows; reaching the bottom follows the latest line again.</summary>
    public void ScrollBy(int rows)
    {
        int max = Math.Max(0, Total - _rows);
        int top = Math.Clamp(_top + rows, 0, max);
        if (top >= max)
        {
            Latest();
            return;
        }

        _following = false;
        _top = top;
        Place();
    }

    /// <summary>Scrolls by windows (PgUp, PgDn), one row less than the window so that a line stays in view.</summary>
    public void ScrollPage(int pages) => ScrollBy(pages * Math.Max(1, _rows - 1));

    /// <summary>Goes to the latest line and follows it again.</summary>
    public void Latest()
    {
        _following = true;
        _unseen = false;
        Place();
    }

    public int Fit(int width)
    {
        _width = Math.Max(1, width);
        _starts.Clear();
        int y = 0;
        for (int i = 0; i < _messages.Count; i++)
        {
            // A blank row between two turns.
            y += i > 0 ? 1 : 0;
            _starts.Add(y);
            y += _messages[i].Fit(_width);
        }

        Total = y;
        Width = _width;
        Height = _rows;
        Place();
        return _rows;
    }

    protected override bool OnKeyDown(Key key)
    {
        if (ApprovalFocused)
        {
            if (key == Key.Esc)
            {
                Stopped?.Invoke();
                return true;
            }

            if (_messages.Count > 0 && _messages[^1].Card is { } card && card.Press(key))
            {
                return true;
            }

            if (key == Key.PageUp || key == Key.PageDown)
            {
                ScrollPage(key == Key.PageUp ? -1 : 1);
                return true;
            }

            // The rest waits for the answer, but the help (?) and the keys with Ctrl.
            return !TextTools.IsChar(key, '?') && !key.IsCtrl;
        }

        if (key == Key.PageUp || key == Key.PageDown)
        {
            ScrollPage(key == Key.PageUp ? -1 : 1);
        }
        else if (key == Key.End)
        {
            Latest();
        }
        else if (key == Key.Home)
        {
            ScrollBy(-Total);
        }
        else if (TextTools.IsUp(key) || TextTools.IsDown(key))
        {
            Choose(TextTools.IsUp(key) ? -1 : 1);
        }
        else if (TextTools.IsPress(key))
        {
            if (Chosen() is { } chosen)
            {
                _reveal = true;
                Folded?.Invoke(chosen);
            }
        }
        else if (key == Key.Esc && _chat.Busy)
        {
            Stopped?.Invoke();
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
        Render();
    }

    protected override void Dispose(bool disposing)
    {
        if (disposing)
        {
            foreach (Message message in _messages)
            {
                Remove(message);
                message.Dispose();
            }

            _messages.Clear();
        }

        base.Dispose(disposing);
    }

    // The chosen block: the one ↑ ↓ chose while it still folds, else the latest one.
    private (int Turn, int Block)? Chosen()
    {
        IReadOnlyList<(int Turn, int Block)> blocks = _chat.Foldable();
        if (_chosen is { } chosen && blocks.Contains(chosen))
        {
            return chosen;
        }

        return blocks.Count > 0 ? blocks[^1] : null;
    }

    private void Choose(int step)
    {
        IReadOnlyList<(int Turn, int Block)> blocks = _chat.Foldable();
        if (blocks.Count == 0)
        {
            ScrollBy(step);
            return;
        }

        int at = Chosen() is { } chosen ? blocks.ToList().IndexOf(chosen) : blocks.Count - 1;
        _chosen = blocks[Math.Clamp(at + step, 0, blocks.Count - 1)];
        _reveal = true;
        Render();
    }

    // Draws the turns: the messages are updated, added or let go, then laid out again.
    private void Render()
    {
        (int Turn, int Block)? selected = Selected;
        bool cardFocused = HasFocus && ApprovalFocused;
        bool added = false;
        for (int t = 0; t < _chat.Turns.Count; t++)
        {
            Turn turn = _chat.Turns[t];
            int? block = selected is { } s && s.Turn == t ? s.Block : null;
            if (t < _messages.Count && _messages[t].Turn.Who == turn.Who)
            {
                _messages[t].Show(turn, _now, block, cardFocused);
                continue;
            }

            while (_messages.Count > t)
            {
                Drop(_messages.Count - 1);
            }

            Message message = new(_theme, turn, (id, decision) => Answered?.Invoke(id, decision));
            message.Show(turn, _now, block, cardFocused);
            _messages.Add(message);
            Add(message);
            added = true;
        }

        while (_messages.Count > _chat.Turns.Count)
        {
            Drop(_messages.Count - 1);
        }

        if (added)
        {
            // The mark stays over the turns.
            MoveSubViewToEnd(_mark);
        }

        if (_width > 0)
        {
            Fit(_width);
        }

        SetNeedsLayout();
        SetNeedsDraw();
    }

    // Puts the window where it belongs, the turns at their rows in it, and the mark in its corner.
    private void Place()
    {
        int max = Math.Max(0, Total - _rows);
        if (max == 0)
        {
            _following = true;
        }

        _top = _following ? max : Math.Clamp(_top, 0, max);
        if (_reveal && Selected is { } chosen && chosen.Turn < _messages.Count && _messages[chosen.Turn].RowsOf(chosen.Block) is { } rows)
        {
            // The chosen block comes into view: above, down to its top; below, up to its bottom.
            int y = _starts[chosen.Turn] + rows.Y;
            if (y < _top)
            {
                _top = y;
            }
            else if (y + rows.Height > _top + _rows)
            {
                _top = Math.Min(y, y + rows.Height - _rows);
            }

            _following = _top >= max;
        }

        _reveal = false;
        if (_following)
        {
            _unseen = false;
        }

        for (int i = 0; i < _messages.Count && i < _starts.Count; i++)
        {
            _messages[i].X = 0;
            _messages[i].Y = _starts[i] - _top;
        }

        int columns = TextTools.Width(NewMark.Words(_theme));
        _mark.Fit(columns);
        _mark.X = Math.Max(0, _width - columns);
        _mark.Y = _rows - 1;
        _mark.Visible = Unseen;
        SetNeedsLayout();
        SetNeedsDraw();
    }

    private void Drop(int index)
    {
        Message message = _messages[index];
        _messages.RemoveAt(index);
        Remove(message);
        message.Dispose();
    }

    // ↓ new, in the bottom right corner.
    private sealed class NewMark(Theme theme) : LinesView(theme)
    {
        public static string Words(Theme theme) => $" {AgentMarks.For(theme).More} {I18n.T("agent.new")}";

        protected override IReadOnlyList<StyledLine> Render(int width)
        {
            Attribute look = Theme.Page.Accent with { Style = Theme.Page.Accent.Style | TextStyle.Bold };
            return [new StyledLine(new Span(Words(Theme), look))];
        }
    }
}
