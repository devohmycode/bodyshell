using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;
using Bodyshell.Components;
using Bodyshell.Localization;
using Bodyshell.Theming;
using Terminal.Gui.ViewBase;
using Attribute = Terminal.Gui.Drawing.Attribute;

namespace Bodyshell.Agents;

/// <summary>A piece of a line, in one attribute of the theme.</summary>
public readonly record struct Span(string Text, Attribute Look);

/// <summary>A line of pieces; <see cref="Fill"/>, when set, paints the whole row first (a chosen line).</summary>
public sealed record StyledLine(IReadOnlyList<Span> Spans, Attribute? Fill = null)
{
    public StyledLine(params Span[] spans)
        : this((IReadOnlyList<Span>)spans)
    {
    }

    /// <summary>The line's text, without its attributes.</summary>
    public string Text => string.Concat(Spans.Select(span => span.Text));

    /// <summary>The same line moved right by <paramref name="columns"/>.</summary>
    public StyledLine Indent(int columns, Attribute look) =>
        columns <= 0 ? this : this with { Spans = [new Span(new string(' ', columns), look), .. Spans] };
}

/// <summary>
/// A component of the Agent page drawn as lines of styled pieces. It renders its lines for the width it is given
/// (<see cref="Fit"/>, which the page or the component around it calls), takes as many rows as it has lines, and
/// renders again when its data changes.
/// </summary>
public abstract class LinesView : View, IFlowItem
{
    private IReadOnlyList<StyledLine> _lines = [];
    private int _width;

    protected LinesView(Theme theme)
    {
        Theme = theme;
        CanFocus = false;
        Width = 1;
        Height = 0;
        SetScheme(theme.Page.Scheme);
    }

    protected Theme Theme { get; }

    protected AgentMarks Marks => AgentMarks.For(Theme);

    /// <summary>The lines drawn, as they were last rendered.</summary>
    public IReadOnlyList<StyledLine> Lines => _lines;

    public int Fit(int width)
    {
        _width = Math.Max(1, width);
        _lines = Render(_width);
        Width = _width;
        Height = _lines.Count;
        SetNeedsDraw();
        return _lines.Count;
    }

    /// <summary>The lines of the component at a width.</summary>
    protected abstract IReadOnlyList<StyledLine> Render(int width);

    /// <summary>Renders again at the same width, after its data changed, and asks the page to lay itself out again.</summary>
    protected void Changed()
    {
        if (_width > 0)
        {
            Fit(_width);
        }

        SetNeedsLayout();
        SetNeedsDraw();
    }

    protected override bool OnDrawingContent(DrawContext? context)
    {
        int width = Viewport.Width;
        for (int row = 0; row < _lines.Count && row < Viewport.Height; row++)
        {
            StyledLine line = _lines[row];
            if (line.Fill is { } fill)
            {
                SetAttribute(fill);
                Move(0, row);
                AddStr(new string(' ', width));
            }

            int x = 0;
            foreach (Span span in line.Spans)
            {
                if (x >= width)
                {
                    break;
                }

                string text = TextTools.Truncate(span.Text, width - x, string.Empty);
                SetAttribute(span.Look);
                Move(x, row);
                AddStr(text);
                x += TextTools.Width(text);
            }
        }

        return true;
    }
}

/// <summary>What the Agent page's components share: how durations, counts and the rest are written, and lines cut to a width.</summary>
public static partial class AgentText
{
    /// <summary>A tool's result shows twelve lines at most, then how many more there are.</summary>
    public const int MaxResultLines = 12;

    /// <summary>A part of an answer: text, or code between <c>```</c> fences (still arriving while its fence is open).</summary>
    public sealed record Segment(bool Code, string Text, string Language = "", bool Closed = true);

    /// <summary>A duration, one decimal under ten seconds: <c>0.2 s</c>, <c>3.4 s</c>, <c>12 s</c> (<c>0,2 s</c> in French).</summary>
    public static string Seconds(double seconds) =>
        I18n.T("agent.seconds", ("n", Number(seconds, seconds < 10 ? 1 : 0)));

    /// <summary>A count of tokens, in thousands from a thousand: <c>950</c>, <c>12.4k</c>, <c>200k</c>.</summary>
    public static string Tokens(int tokens) =>
        tokens < 1000 ? tokens.ToString(CultureInfo.InvariantCulture) : Number(tokens / 1000.0, Math.Round(tokens / 1000.0, 1) % 1 == 0 ? 0 : 1) + "k";

    /// <summary><c>… 8 more lines</c>.</summary>
    public static string MoreLines(string ellipsis, int count) => count == 1
        ? I18n.T("agent.more-line", ("ellipsis", ellipsis))
        : I18n.T("agent.more-lines", ("ellipsis", ellipsis), ("count", count));

    /// <summary>
    /// The parts of an answer: its text, and the code between <c>```</c> fences, with the language named after the
    /// opening one. Nothing else of Markdown is read.
    /// </summary>
    public static IReadOnlyList<Segment> SplitFences(string text)
    {
        List<Segment> parts = [];
        List<string> prose = [];
        List<string>? code = null;
        string language = string.Empty;
        void Flush()
        {
            string joined = string.Join('\n', prose).Trim('\n');
            if (joined.Length > 0)
            {
                parts.Add(new Segment(false, joined));
            }

            prose.Clear();
        }

        foreach (string line in text.Split('\n'))
        {
            Match fence = Fence().Match(line);
            if (fence.Success)
            {
                if (code is not null)
                {
                    parts.Add(new Segment(true, string.Join('\n', code), language));
                    code = null;
                }
                else
                {
                    Flush();
                    code = [];
                    language = fence.Groups[1].Value;
                }

                continue;
            }

            (code ?? prose).Add(line);
        }

        if (code is not null)
        {
            parts.Add(new Segment(true, string.Join('\n', code), language, Closed: false));
        }
        else
        {
            Flush();
        }

        return parts;
    }

    /// <summary>
    /// Pieces of a line cut together to a width with one ellipsis. The piece at <paramref name="elastic"/> gives way
    /// first, so that what follows it (counts, a duration) stays whole.
    /// </summary>
    public static IReadOnlyList<Span> Cut(IReadOnlyList<Span> pieces, int width, string ellipsis, int elastic = -1)
    {
        int total = pieces.Sum(piece => TextTools.Width(piece.Text));
        if (total <= width)
        {
            return pieces;
        }

        int over = total - width;
        if (elastic >= 0 && elastic < pieces.Count && TextTools.Width(pieces[elastic].Text) - over >= TextTools.Width(ellipsis) + 4)
        {
            Span stretch = pieces[elastic];
            return [.. pieces.Select((piece, i) => i == elastic ? stretch with { Text = TextTools.Truncate(stretch.Text, TextTools.Width(stretch.Text) - over, ellipsis) } : piece)];
        }

        List<Span> kept = [];
        int room = Math.Max(0, width - TextTools.Width(ellipsis));
        foreach (Span piece in pieces)
        {
            if (room <= 0)
            {
                break;
            }

            string text = TextTools.Truncate(piece.Text, room, string.Empty);
            kept.Add(piece with { Text = text });
            room -= TextTools.Width(text);
        }

        kept.Add(new Span(ellipsis, kept.Count > 0 ? kept[^1].Look : pieces[0].Look));
        return kept;
    }

    /// <summary>The width a line's pieces take.</summary>
    public static int Width(IEnumerable<Span> pieces) => pieces.Sum(piece => TextTools.Width(piece.Text));

    // A number with a fixed count of decimals, written as the language of the interface writes it.
    private static string Number(double value, int decimals)
    {
        string text = value.ToString(decimals == 0 ? "0" : "0." + new string('0', decimals), CultureInfo.InvariantCulture);
        return I18n.Current == Language.French ? text.Replace('.', ',') : text;
    }

    [GeneratedRegex(@"^```\s*([\w#+.-]*)\s*$")]
    private static partial Regex Fence();
}

/// <summary>Builds the lines of text that wraps, one attribute for all of it.</summary>
internal static class Wrapped
{
    /// <summary>The text wrapped at a width, each line in <paramref name="look"/>.</summary>
    public static List<StyledLine> Lines(string text, int width, Attribute look)
    {
        List<StyledLine> lines = [];
        foreach (string line in TextTools.Wrap(text, Math.Max(1, width)))
        {
            lines.Add(new StyledLine(new Span(line, look)));
        }

        return lines;
    }

    /// <summary>The text cut to the width with an ellipsis when it is longer.</summary>
    public static string Fit(string text, int width, string ellipsis) => TextTools.Truncate(text, Math.Max(0, width), ellipsis);

    /// <summary>Spaces that take a number of columns.</summary>
    public static string Pad(int columns) => new(' ', Math.Max(0, columns));

    /// <summary>The text with its tabs as four spaces.</summary>
    public static string Untab(string text) => new StringBuilder(text).Replace("\t", "    ").ToString();
}
