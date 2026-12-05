using Bodyshell.Theming;

namespace Bodyshell.Agents;

/// <summary>
/// Code block: code with the name of its language above it and line numbers. A line longer than the width is cut
/// with an ellipsis (nothing scrolls sideways); with a most, the first lines show, then how many more there are.
/// </summary>
public sealed class CodeBlock : LinesView
{
    private CodeData _code;
    private bool _streaming;
    private readonly int? _most;

    /// <param name="most">How many lines show at most (a tool's result); all of them when null.</param>
    public CodeBlock(Theme theme, CodeData code, bool streaming = false, int? most = null)
        : base(theme)
    {
        _code = code;
        _streaming = streaming;
        _most = most;
    }

    /// <summary>Shows other code; <paramref name="streaming"/> while it is still arriving (the mark ends its last line).</summary>
    public void Show(CodeData code, bool streaming)
    {
        if (code == _code && streaming == _streaming)
        {
            return;
        }

        _code = code;
        _streaming = streaming;
        Changed();
    }

    /// <summary>The lines of code at a width: what a tool call unfolds draws them too.</summary>
    public static List<StyledLine> Rows(Theme theme, CodeData code, int width, bool streaming = false, int? most = null)
    {
        Theme.Ground ground = theme.Page;
        AgentMarks marks = AgentMarks.For(theme);
        string ellipsis = theme.Symbols.Ellipsis;
        List<string> all = [.. Wrapped.Untab(code.Text).Split('\n')];
        if (!streaming && all.Count > 1 && all[^1].Length == 0)
        {
            all.RemoveAt(all.Count - 1);
        }

        int hidden = most is { } max && all.Count > max ? all.Count - max : 0;
        List<string> shown = hidden > 0 ? all.GetRange(0, all.Count - hidden) : all;
        int digits = shown.Count.ToString(System.Globalization.CultureInfo.InvariantCulture).Length;
        int room = Math.Max(1, width - digits - 2);
        List<StyledLine> lines = [];
        if (code.Language.Length > 0)
        {
            lines.Add(new StyledLine(new Span(Wrapped.Fit(code.Language, width, ellipsis), ground.Muted)));
        }

        for (int i = 0; i < shown.Count; i++)
        {
            bool last = streaming && i == shown.Count - 1 && hidden == 0;
            string number = (i + 1).ToString(System.Globalization.CultureInfo.InvariantCulture).PadLeft(digits);
            List<Span> spans = [new Span(number, ground.Muted), new Span("  ", ground.Text), new Span(Wrapped.Fit(shown[i], last ? room - 1 : room, ellipsis), ground.Text)];
            if (last)
            {
                spans.Add(new Span(marks.Streaming, ground.Accent));
            }

            lines.Add(new StyledLine(spans));
        }

        if (hidden > 0)
        {
            lines.Add(new StyledLine(new Span(AgentText.MoreLines(ellipsis, hidden), ground.Muted)));
        }

        return lines;
    }

    protected override IReadOnlyList<StyledLine> Render(int width) => Rows(Theme, _code, width, _streaming, _most);
}
