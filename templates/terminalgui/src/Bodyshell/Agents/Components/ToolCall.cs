using Bodyshell.Components;
using Bodyshell.Localization;
using Bodyshell.Theming;
using Attribute = Terminal.Gui.Drawing.Attribute;

namespace Bodyshell.Agents;

/// <summary>
/// Tool call: one line with the mark of its state, the tool's name, a summary of its arguments and, on the right, the
/// answer its approval got and its duration. Unfolded: its arguments and its result (a text, a diff or code), twelve
/// lines at most, then how many more. A line too long for the width is cut with an ellipsis; the summary gives way
/// first, so that the counts stay whole.
/// </summary>
public sealed class ToolCall : LinesView
{
    private ToolBlock _block;
    private bool _selected;

    public ToolCall(Theme theme, ToolBlock block, bool selected = false)
        : base(theme)
    {
        _block = block;
        _selected = selected;
    }

    /// <summary>Shows the call.</summary>
    /// <param name="selected">Chosen in the focused conversation: its line stands out.</param>
    public void Show(ToolBlock block, bool selected)
    {
        if (block == _block && selected == _selected)
        {
            return;
        }

        _block = block;
        _selected = selected;
        Changed();
    }

    /// <summary>The note an answered approval leaves on the line.</summary>
    public static string Note(Decision decision) => decision switch
    {
        Decision.Once => I18n.T("agent.allowed-once"),
        Decision.Always => I18n.T("agent.always-allowed"),
        _ => I18n.T("agent.denied"),
    };

    protected override IReadOnlyList<StyledLine> Render(int width)
    {
        Theme.Ground ground = Theme.Page;
        string ellipsis = Theme.Symbols.Ellipsis;
        ToolBlock tool = _block;
        List<string> notes = [];
        if (tool.Approval?.Answer is { } answer)
        {
            notes.Add(Note(answer));
        }

        if (tool.State is TaskState.Done or TaskState.Failed && tool.Seconds is { } seconds)
        {
            notes.Add(AgentText.Seconds(seconds));
        }

        string right = string.Join($" {Theme.Symbols.Dot} ", notes);
        List<Span> pieces =
        [
            new Span(Marks.Of(tool.State), AgentMarks.Tone(ground, tool.State)),
            new Span(" ", ground.Text),
            new Span(tool.Name, ground.Text),
            new Span(tool.Summary.Length > 0 ? "  " + tool.Summary : string.Empty, ground.Text),
        ];
        if (tool.Result is DiffResult diff)
        {
            pieces.Add(new Span("  ", ground.Text));
            pieces.AddRange(Diff.Counts(ground, diff.Diff));
        }

        int rightWidth = TextTools.Width(right);
        IReadOnlyList<Span> left = AgentText.Cut(pieces, Math.Max(1, width - (rightWidth > 0 ? rightWidth + 1 : 0)), ellipsis, elastic: 3);
        int gap = Math.Max(rightWidth > 0 ? 1 : 0, width - AgentText.Width(left) - rightWidth);
        List<Span> line = [.. left, new Span(Wrapped.Pad(gap), ground.Text), new Span(right, ground.Muted)];
        if (_selected)
        {
            // The chosen line, from edge to edge, in the selection's colours; the signs keep their meaning.
            Attribute chosen = ground.Selected(true);
            line = [.. line.Select(span => span with { Look = chosen })];
        }

        List<StyledLine> lines = [new StyledLine(line, _selected ? ground.Selected(true) : null)];
        if (tool.Folded)
        {
            return lines;
        }

        int inner = Math.Max(1, width - 4);
        if (tool.Arguments.Length > 0)
        {
            lines.Add(new StyledLine(new Span(Wrapped.Fit(tool.Arguments, inner, ellipsis), ground.Muted)).Indent(4, ground.Text));
        }

        IEnumerable<StyledLine> result = tool.Result switch
        {
            TextResult text => TextLines(text.Text, inner),
            DiffResult changes => Diff.Rows(Theme, changes.Diff, inner, counts: false, most: AgentText.MaxResultLines),
            CodeResult code => CodeBlock.Rows(Theme, code.Code, inner, most: AgentText.MaxResultLines),
            _ => [],
        };
        lines.AddRange(result.Select(row => row.Indent(4, ground.Text)));
        return lines;
    }

    // A text result: its lines cut to the width, twelve at most, then how many more.
    private List<StyledLine> TextLines(string text, int width)
    {
        Theme.Ground ground = Theme.Page;
        string ellipsis = Theme.Symbols.Ellipsis;
        string[] all = Wrapped.Untab(text).Split('\n');
        int hidden = Math.Max(0, all.Length - AgentText.MaxResultLines);
        List<StyledLine> lines = [.. all.Take(all.Length - hidden).Select(line => new StyledLine(new Span(Wrapped.Fit(line, width, ellipsis), ground.Text)))];
        if (hidden > 0)
        {
            lines.Add(new StyledLine(new Span(AgentText.MoreLines(ellipsis, hidden), ground.Muted)));
        }

        return lines;
    }
}
