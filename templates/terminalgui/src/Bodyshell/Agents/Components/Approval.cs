using Bodyshell.Components;
using Bodyshell.Localization;
using Bodyshell.Theming;
using Terminal.Gui.Input;
using Attribute = Terminal.Gui.Drawing.Attribute;

namespace Bodyshell.Agents;

/// <summary>
/// Approval: a card where the agent asks before a tool runs: the tool, what it would touch, the risk (low, medium,
/// high) and three choices, Allow once, Always allow and Deny. ← → (or h l) then Enter answer, or y, a and n at once.
/// Once answered, the card gives way to a note on the tool's line. In the conversation, the conversation passes it its
/// keys (<see cref="Press"/>); alone, it takes them itself when it can have the focus.
/// </summary>
public sealed class Approval : LinesView
{
    /// <summary>The card is no wider than this, in a wide terminal.</summary>
    public const int MostWidth = 52;

    private static readonly Decision[] Choices = [Decision.Once, Decision.Always, Decision.Deny];

    private ApprovalRequest _request;
    private bool _focused;

    public Approval(Theme theme, ApprovalRequest request, bool focused = false)
        : base(theme)
    {
        _request = request;
        _focused = focused;
    }

    /// <summary>The choice under the pointer: 0 Allow once, 1 Always allow, 2 Deny.</summary>
    public int Choice { get; private set; }

    /// <summary>The person answered.</summary>
    public event Action<Decision>? Answered;

    /// <summary>Shows the request; <paramref name="focused"/> while the card has the keys (its choice is drawn as a selection).</summary>
    public void Show(ApprovalRequest request, bool focused)
    {
        if (request == _request && focused == _focused)
        {
            return;
        }

        _request = request;
        _focused = focused;
        Changed();
    }

    /// <summary>A key for the card: true when it took it.</summary>
    public bool Press(Key key)
    {
        if (key == Key.CursorLeft || TextTools.IsChar(key, 'h'))
        {
            Choose(Choice - 1);
        }
        else if (key == Key.CursorRight || TextTools.IsChar(key, 'l'))
        {
            Choose(Choice + 1);
        }
        else if (TextTools.IsPress(key))
        {
            Answered?.Invoke(Choices[Choice]);
        }
        else if (TextTools.IsChar(key, 'y'))
        {
            Answered?.Invoke(Decision.Once);
        }
        else if (TextTools.IsChar(key, 'a'))
        {
            Answered?.Invoke(Decision.Always);
        }
        else if (TextTools.IsChar(key, 'n'))
        {
            Answered?.Invoke(Decision.Deny);
        }
        else
        {
            return false;
        }

        return true;
    }

    protected override bool OnKeyDown(Key key) => Press(key) || base.OnKeyDown(key);

    protected override void OnHasFocusChanged(bool newHasFocus, Terminal.Gui.ViewBase.View? previousFocusedView, Terminal.Gui.ViewBase.View? focusedView)
    {
        base.OnHasFocusChanged(newHasFocus, previousFocusedView, focusedView);
        Show(_request, newHasFocus);
    }

    protected override IReadOnlyList<StyledLine> Render(int width)
    {
        Theme.Ground ground = Theme.Page;
        Glyphs glyphs = new(Theme);
        string ellipsis = Theme.Symbols.Ellipsis;
        int card = Math.Max(8, Math.Min(MostWidth, width));
        int inner = card - 4;
        Attribute frame = ground.Warning;

        // ┌ Allow edit_file? ───────── low risk ─┐
        string risk = _request.Risk switch
        {
            Risk.High => I18n.T("agent.risk.high"),
            Risk.Medium => I18n.T("agent.risk.medium"),
            _ => I18n.T("agent.risk.low"),
        };
        string title = TextTools.Truncate(I18n.T("agent.allow-title", ("tool", _request.Tool)), Math.Max(1, card - TextTools.Width(risk) - 9), ellipsis);
        int fill = Math.Max(1, card - TextTools.Width(title) - TextTools.Width(risk) - 7);
        List<StyledLine> lines =
        [
            new StyledLine(
                new Span(glyphs.TopLeft + " ", frame),
                new Span(title, ground.Bold),
                new Span(" " + string.Concat(Enumerable.Repeat(glyphs.Line, fill)) + " ", frame),
                new Span(risk, _request.Risk == Risk.High ? ground.Danger : frame),
                new Span(" " + glyphs.Line + glyphs.TopRight, frame)),
            Row(glyphs, [new Span(TextTools.Truncate(_request.Touches, inner, ellipsis), ground.Text)], inner),
        ];

        // [ Allow once ]  [ Always allow ]  [ Deny ], on as many rows as they need.
        string[] labels = [I18n.T("agent.allow-once"), I18n.T("agent.allow-always"), I18n.T("agent.deny")];
        List<Span> row = [];
        for (int i = 0; i < labels.Length; i++)
        {
            string button = TextTools.Truncate($"[ {labels[i]} ]", inner, ellipsis);
            int used = AgentText.Width(row);
            if (used > 0 && used + 2 + TextTools.Width(button) > inner)
            {
                lines.Add(Row(glyphs, row, inner));
                row = [];
            }

            if (row.Count > 0)
            {
                row.Add(new Span("  ", ground.Text));
            }

            Attribute look = i != Choice ? ground.Text : _focused ? ground.Selected(true) : ground.Accent;
            row.Add(new Span(button, look));
        }

        lines.Add(Row(glyphs, row, inner));
        lines.Add(new StyledLine(new Span(glyphs.BottomLeft + string.Concat(Enumerable.Repeat(glyphs.Line, card - 2)) + glyphs.BottomRight, frame)));
        return lines;
    }

    // │ what it holds, then spaces up to the right side │
    private StyledLine Row(Glyphs glyphs, List<Span> spans, int inner)
    {
        Attribute frame = Theme.Page.Warning;
        return new StyledLine(
        [
            new Span(glyphs.Side + " ", frame),
            .. spans,
            new Span(Wrapped.Pad(inner - AgentText.Width(spans)), Theme.Page.Text),
            new Span(" " + glyphs.Side, frame),
        ]);
    }

    private void Choose(int choice)
    {
        int next = Math.Clamp(choice, 0, Choices.Length - 1);
        if (next != Choice)
        {
            Choice = next;
            Changed();
        }
    }

    // The box's characters, from the glyphs Terminal.Gui draws boxes with: single lines, or + - | in ASCII.
    private readonly record struct Glyphs(string TopLeft, string TopRight, string BottomLeft, string BottomRight, string Line, string Side)
    {
        public Glyphs(Theme theme)
            : this(
                theme.Symbols.Glyphs.ULCorner.ToString(),
                theme.Symbols.Glyphs.URCorner.ToString(),
                theme.Symbols.Glyphs.LLCorner.ToString(),
                theme.Symbols.Glyphs.LRCorner.ToString(),
                theme.Symbols.Glyphs.HLine.ToString(),
                theme.Symbols.Glyphs.VLine.ToString())
        {
        }
    }
}
