using Bodyshell.Components;
using Bodyshell.Theming;
using Attribute = Terminal.Gui.Drawing.Attribute;

namespace Bodyshell.Agents;

/// <summary>Streaming text: text that arrives in pieces, wrapped at the width, with a <c>▍</c> mark at its end while it comes.</summary>
public sealed class StreamingText : LinesView
{
    private string _text;
    private bool _streaming;

    public StreamingText(Theme theme, string text = "", bool streaming = false)
        : base(theme)
    {
        _text = text;
        _streaming = streaming;
    }

    /// <summary>The text shown.</summary>
    public string Content => _text;

    /// <summary>Shows a text; <paramref name="streaming"/> while more is coming.</summary>
    public void Show(string text, bool streaming)
    {
        if (text == _text && streaming == _streaming)
        {
            return;
        }

        _text = text;
        _streaming = streaming;
        Changed();
    }

    protected override IReadOnlyList<StyledLine> Render(int width)
    {
        Attribute look = Theme.Page.Text;
        List<StyledLine> lines = _text.Length == 0 && _streaming ? [] : Wrapped.Lines(_text, width, look);
        if (!_streaming)
        {
            return lines;
        }

        Span mark = new(Marks.Streaming, Theme.Page.Accent);
        if (lines.Count > 0 && TextTools.Width(lines[^1].Text) + TextTools.Width(Marks.Streaming) <= width)
        {
            lines[^1] = lines[^1] with { Spans = [.. lines[^1].Spans, mark] };
        }
        else
        {
            lines.Add(new StyledLine(mark));
        }

        return lines;
    }
}
