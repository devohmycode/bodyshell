using System.Text;
using Bodyshell.Theming;
using Terminal.Gui.ViewBase;
using Attribute = Terminal.Gui.Drawing.Attribute;

namespace Bodyshell.Components;

/// <summary>A text wrapped to the width it is given, in one attribute of the theme.</summary>
public sealed class Paragraph : View, IFlowItem
{
    private readonly Theme.Ground _ground;
    private readonly string _prefix;
    private string _content;
    private int _width;

    /// <param name="prefix">What stands before the first line (a step's number); the other lines start under the text.</param>
    public Paragraph(string text, Theme.Ground ground, Attribute attribute, string prefix = "")
    {
        _ground = ground;
        _content = text;
        _prefix = prefix;
        CanFocus = false;
        Height = 1;
        Width = Math.Max(1, TextTools.Width(prefix + text));
        // No hot key: an underscore in the text is an underscore.
        TextFormatter.HotKeySpecifier = new Rune(0xffff);
        SetScheme(ground.Only(attribute));
        Text = prefix + text;
    }

    /// <summary>The text shown. Changing it lays the page out again, since the text may take more rows, or fewer.</summary>
    public string Content
    {
        get => _content;
        set
        {
            if (_content == value)
            {
                return;
            }

            _content = value;
            if (_width > 0)
            {
                Fit(_width);
            }
            else
            {
                Text = _prefix + value;
            }

            SetNeedsLayout();
            SetNeedsDraw();
        }
    }

    /// <summary>Draws the text in another attribute of the theme.</summary>
    public void Paint(Attribute attribute)
    {
        SetScheme(_ground.Only(attribute));
        SetNeedsDraw();
    }

    public int Fit(int width)
    {
        _width = Math.Max(1, width);
        int indent = TextTools.Width(_prefix);
        List<string> lines = TextTools.Wrap(_content, Math.Max(1, _width - indent));
        if (indent > 0)
        {
            lines = [.. lines.Select((line, i) => (i == 0 ? _prefix : new string(' ', indent)) + line)];
        }

        Text = string.Join('\n', lines);
        Width = _width;
        Height = lines.Count;
        return lines.Count;
    }
}

/// <summary>A horizontal rule across the width.</summary>
public sealed class Rule : View, IFlowItem
{
    private readonly string _glyph;

    public Rule(Theme theme)
    {
        _glyph = theme.Symbols.Rule;
        CanFocus = false;
        Height = 1;
        TextFormatter.HotKeySpecifier = new Rune(0xffff);
        SetScheme(theme.Page.Only(theme.Page.Border(false)));
    }

    public int Fit(int width)
    {
        Width = Math.Max(1, width);
        Text = string.Concat(Enumerable.Repeat(_glyph, Math.Max(1, width)));
        return 1;
    }
}
