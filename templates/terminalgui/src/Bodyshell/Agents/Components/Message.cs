using Bodyshell.Components;
using Bodyshell.Localization;
using Bodyshell.Theming;
using Terminal.Gui.ViewBase;

namespace Bodyshell.Agents;

/// <summary>
/// Message: one turn: who speaks on a line of its own (<c>You</c>, <c>Assistant</c>), then its blocks in the order they
/// came, indented by two columns: text (with the code blocks of an answer), reasoning, the plan, tool calls and their
/// approvals, and the note that closes a turn that did not end well.
/// </summary>
public sealed class Message : View, IFlowItem
{
    private readonly Theme _theme;
    private readonly Paragraph _who;
    private readonly List<Part> _parts = [];
    private Turn _turn = new(Who.User, []);
    private string? _asking;
    private int _width;

    /// <param name="answered">Told the person's answer to the approval the turn shows, with the id of its tool call.</param>
    public Message(Theme theme, Turn turn, Action<string, Decision>? answered = null)
    {
        _theme = theme;
        Answered = answered;
        CanFocus = false;
        Width = 1;
        Height = 1;
        _who = turn.Who == Who.User
            ? new Paragraph(I18n.T("agent.you"), theme.Page, theme.Page.Accent)
            : new Paragraph(I18n.T("agent.assistant"), theme.Page, theme.Page.Bold);
        Add(_who);
        Show(turn);
    }

    private enum Kind
    {
        Text,
        Code,
        Reasoning,
        Plan,
        Tool,
        Approval,
        Note,
    }

    /// <summary>The turn shown.</summary>
    public Turn Turn => _turn;

    /// <summary>The card of the approval the turn waits for, if it shows one.</summary>
    public Approval? Card => _parts.Select(part => part.View).OfType<Approval>().FirstOrDefault();

    private Action<string, Decision>? Answered { get; }

    /// <summary>Shows a turn.</summary>
    /// <param name="now">The clock's time, for how long the model has thought so far.</param>
    /// <param name="selected">The block chosen in the focused conversation, by its place in the turn.</param>
    /// <param name="approvalFocused">Whether the approval's card has the keys.</param>
    public void Show(Turn turn, TimeSpan now = default, int? selected = null, bool approvalFocused = false)
    {
        _turn = turn;
        int index = 0;
        for (int b = 0; b < turn.Blocks.Count; b++)
        {
            bool chosen = selected == b;
            switch (turn.Blocks[b])
            {
                case TextBlock text:
                    IReadOnlyList<AgentText.Segment> segments = AgentText.SplitFences(text.Text);
                    if (segments.Count == 0 && text.Streaming)
                    {
                        segments = [new AgentText.Segment(false, string.Empty)];
                    }

                    for (int s = 0; s < segments.Count; s++)
                    {
                        AgentText.Segment segment = segments[s];
                        bool last = text.Streaming && s == segments.Count - 1;
                        if (segment.Code)
                        {
                            CodeData code = new(segment.Language, segment.Text);
                            Sync(index++, b, Kind.Code, 2, () => new CodeBlock(_theme, code, last && !segment.Closed), view => ((CodeBlock)view).Show(code, last && !segment.Closed));
                        }
                        else
                        {
                            Sync(index++, b, Kind.Text, 0, () => new StreamingText(_theme, segment.Text, last), view => ((StreamingText)view).Show(segment.Text, last));
                        }
                    }

                    break;
                case ReasoningBlock reasoning:
                    int elapsed = (int)Math.Max(0, Math.Floor((now - reasoning.Started).TotalSeconds));
                    Sync(index++, b, Kind.Reasoning, 0, () => new Reasoning(_theme, reasoning, elapsed, chosen), view => ((Reasoning)view).Show(reasoning, elapsed, chosen));
                    break;
                case PlanBlock plan:
                    Sync(index++, b, Kind.Plan, 0, () => new Plan(_theme, plan.Tasks), view => ((Plan)view).Show(plan.Tasks));
                    break;
                case ToolBlock { Asking: true, Approval: { } request } tool:
                    _asking = tool.Id;
                    Sync(index++, b, Kind.Approval, 0, () => NewCard(request, approvalFocused), view => ((Approval)view).Show(request, approvalFocused));
                    break;
                case ToolBlock tool:
                    Sync(index++, b, Kind.Tool, 0, () => new ToolCall(_theme, tool, chosen), view => ((ToolCall)view).Show(tool, chosen));
                    break;
                case NoteBlock note:
                    string words = note.Kind == NoteKind.Error ? I18n.T("agent.error-note", ("message", note.Message)) : I18n.T("agent.stopped-note");
                    Terminal.Gui.Drawing.Attribute look = note.Kind == NoteKind.Error ? _theme.Page.Danger : _theme.Page.Muted;
                    Sync(index++, b, Kind.Note, 0, () => new Paragraph(words, _theme.Page, look), view =>
                    {
                        ((Paragraph)view).Content = words;
                        ((Paragraph)view).Paint(look);
                    });
                    break;
            }
        }

        while (_parts.Count > index)
        {
            Drop(_parts.Count - 1);
        }

        if (_width > 0)
        {
            Fit(_width);
        }

        SetNeedsLayout();
        SetNeedsDraw();
    }

    /// <summary>The rows a block takes in the message, from its first row: where the conversation brings it into view.</summary>
    public (int Y, int Height)? RowsOf(int block)
    {
        List<Part> parts = [.. _parts.Where(part => part.Block == block)];
        if (parts.Count == 0)
        {
            return null;
        }

        int top = parts.Min(part => part.Y);
        int bottom = parts.Max(part => part.Y + part.Height);
        return (top, bottom - top);
    }

    public int Fit(int width)
    {
        _width = Math.Max(1, width);
        _who.X = 0;
        _who.Y = 0;
        int y = _who.Fit(_width);
        for (int i = 0; i < _parts.Count; i++)
        {
            Part part = _parts[i];
            int indent = 2 + part.Indent;
            part.View.X = indent;
            part.View.Y = y;
            int height = ((IFlowItem)part.View).Fit(Math.Max(1, _width - indent));
            _parts[i] = part with { Y = y, Height = height };
            y += height;
        }

        Width = _width;
        Height = y;
        return y;
    }

    private Approval NewCard(ApprovalRequest request, bool focused)
    {
        Approval card = new(_theme, request, focused);
        card.Answered += decision =>
        {
            if (_asking is { } id)
            {
                Answered?.Invoke(id, decision);
            }
        };
        return card;
    }

    // Keeps the view at `index` when it is of the same kind, updated; else puts a new one in its place.
    private void Sync(int index, int block, Kind kind, int indent, Func<View> make, Action<View> update)
    {
        if (index < _parts.Count && _parts[index].Kind == kind)
        {
            _parts[index] = _parts[index] with { Block = block, Indent = indent };
            update(_parts[index].View);
            return;
        }

        while (_parts.Count > index)
        {
            Drop(_parts.Count - 1);
        }

        View view = make();
        _parts.Add(new Part(block, kind, indent, view, 0, 0));
        Add(view);
    }

    private void Drop(int index)
    {
        View view = _parts[index].View;
        _parts.RemoveAt(index);
        Remove(view);
        view.Dispose();
    }

    protected override void Dispose(bool disposing)
    {
        if (disposing)
        {
            foreach (Part part in _parts)
            {
                Remove(part.View);
                part.View.Dispose();
            }

            _parts.Clear();
        }

        base.Dispose(disposing);
    }

    private sealed record Part(int Block, Kind Kind, int Indent, View View, int Y, int Height);
}
