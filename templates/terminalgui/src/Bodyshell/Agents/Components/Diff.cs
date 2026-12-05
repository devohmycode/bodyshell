using System.Globalization;
using Bodyshell.Components;
using Bodyshell.Theming;
using Attribute = Terminal.Gui.Drawing.Attribute;

namespace Bodyshell.Agents;

/// <summary>
/// Diff: a change to a file: its path and its counts (<c>+2 -1</c>), then the lines with their numbers, <c>+</c> for
/// an added line and <c>-</c> for a removed one. The signs carry the meaning, so it reads the same without colour. A
/// line longer than the width is cut with an ellipsis.
/// </summary>
public sealed class Diff : LinesView
{
    private DiffData _diff;
    private readonly bool _counts;
    private readonly int? _most;

    /// <param name="counts">Whether the path is followed by the counts; a tool call shows them on its own line instead.</param>
    /// <param name="most">How many lines show at most (a tool's result); all of them when null.</param>
    public Diff(Theme theme, DiffData diff, bool counts = true, int? most = null)
        : base(theme)
    {
        _diff = diff;
        _counts = counts;
        _most = most;
    }

    /// <summary>Shows another change.</summary>
    public void Show(DiffData diff)
    {
        if (ReferenceEquals(diff, _diff))
        {
            return;
        }

        _diff = diff;
        Changed();
    }

    /// <summary>The counts of a change, in their colours: <c>+2</c> in the success colour, <c>-1</c> in the danger one.</summary>
    public static Span[] Counts(Theme.Ground ground, DiffData diff) =>
    [
        new Span("+" + diff.Added.ToString(CultureInfo.InvariantCulture), ground.Success),
        new Span(" ", ground.Text),
        new Span("-" + diff.Removed.ToString(CultureInfo.InvariantCulture), ground.Danger),
    ];

    /// <summary>The lines of a change at a width: what a tool call unfolds draws them too.</summary>
    public static List<StyledLine> Rows(Theme theme, DiffData diff, int width, bool counts = true, int? most = null)
    {
        Theme.Ground ground = theme.Page;
        string ellipsis = theme.Symbols.Ellipsis;
        int hidden = most is { } max && diff.Lines.Count > max ? diff.Lines.Count - max : 0;
        List<DiffLine> shown = [.. diff.Lines.Take(diff.Lines.Count - hidden)];
        int digits = Math.Max(1, shown.Count == 0 ? 1 : shown.Max(line => line.Number.ToString(CultureInfo.InvariantCulture).Length));
        int room = Math.Max(1, width - digits - 3);

        List<Span> head = [];
        Span[] tail = counts ? [new Span("  ", ground.Text), .. Counts(ground, diff)] : [];
        head.Add(new Span(Wrapped.Fit(diff.Path, Math.Max(1, width - AgentText.Width(tail)), ellipsis), ground.Text));
        head.AddRange(tail);
        List<StyledLine> lines = [new StyledLine(head)];
        foreach (DiffLine line in shown)
        {
            (string sign, Attribute look) = line.Kind switch
            {
                DiffKind.Add => ("+", ground.Success),
                DiffKind.Remove => ("-", ground.Danger),
                _ => (" ", ground.Text),
            };
            lines.Add(new StyledLine(
                new Span(line.Number.ToString(CultureInfo.InvariantCulture).PadLeft(digits), ground.Muted),
                new Span($" {sign} ", look),
                new Span(TextTools.Truncate(line.Text, room, ellipsis), look)));
        }

        if (hidden > 0)
        {
            lines.Add(new StyledLine(new Span(AgentText.MoreLines(ellipsis, hidden), ground.Muted)));
        }

        return lines;
    }

    protected override IReadOnlyList<StyledLine> Render(int width) => Rows(Theme, _diff, width, _counts, _most);
}
