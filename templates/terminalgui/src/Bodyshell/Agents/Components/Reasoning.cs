using Bodyshell.Components;
using Bodyshell.Localization;
using Bodyshell.Theming;
using Attribute = Terminal.Gui.Drawing.Attribute;

namespace Bodyshell.Agents;

/// <summary>
/// Reasoning: <c>Thinking… 3 s</c> and the thought as it grows while the model thinks, then folded as
/// <c>▸ Thought for 4 s</c>; unfolded (<c>▾</c>), its text. The conversation folds and unfolds it with Enter or Space.
/// </summary>
public sealed class Reasoning : LinesView
{
    private ReasoningBlock _block;
    private int _elapsed;
    private bool _selected;

    public Reasoning(Theme theme, ReasoningBlock block, int elapsed = 0, bool selected = false)
        : base(theme)
    {
        _block = block;
        _elapsed = elapsed;
        _selected = selected;
    }

    /// <summary>Shows the block; <paramref name="elapsed"/> is how long the model has thought so far, while it thinks.</summary>
    /// <param name="selected">Chosen in the focused conversation: its header stands out.</param>
    public void Show(ReasoningBlock block, int elapsed, bool selected)
    {
        if (block == _block && elapsed == _elapsed && selected == _selected)
        {
            return;
        }

        _block = block;
        _elapsed = elapsed;
        _selected = selected;
        Changed();
    }

    protected override IReadOnlyList<StyledLine> Render(int width)
    {
        Theme.Ground ground = Theme.Page;
        string ellipsis = Theme.Symbols.Ellipsis;
        string header = _block.Running
            ? I18n.T("agent.thinking", ("ellipsis", ellipsis), ("seconds", _elapsed))
            : $"{(_block.Folded ? Marks.Folded : Marks.Unfolded)} {I18n.T("agent.thought", ("seconds", _block.Seconds))}";
        Attribute look = _selected ? ground.Selected(true) : ground.Muted;
        List<StyledLine> lines = [new StyledLine([new Span(TextTools.Truncate(header, width, ellipsis), look)], _selected ? look : null)];
        if ((_block.Running || !_block.Folded) && _block.Text.Length > 0)
        {
            lines.AddRange(Wrapped.Lines(_block.Text, width - 2, ground.Muted).Select(line => line.Indent(2, ground.Text)));
        }

        return lines;
    }
}
