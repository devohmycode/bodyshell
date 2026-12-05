using System.Text;
using Bodyshell.Theming;
using Terminal.Gui.Input;
using Terminal.Gui.Views;

namespace Bodyshell.Components;

/// <summary>A checkbox, <c>[✓] Send me a weekly summary</c>: Space or Enter ticks it, and so does a click.</summary>
public sealed class Tick : CheckBox, IControl
{
    private readonly Symbols? _symbols;

    public Tick(Theme theme, string text, bool ticked = false)
    {
        _symbols = theme.Symbols;
        // No hot key: an underscore in the text is an underscore.
        HotKeySpecifier = new Rune(0xffff);
        Text = text;
        Value = ticked ? CheckState.Checked : CheckState.UnChecked;
        UpdateTextFormatterText();
    }

    public ControlKind Kind => ControlKind.Check;

    public bool Ticked => Value == CheckState.Checked;

    // Terminal.Gui draws one glyph before the text; the shell's mark is a box: [✓] or [x].
    protected override void UpdateTextFormatterText()
    {
        base.UpdateTextFormatterText();
        if (_symbols is not null)
        {
            TextFormatter.Text = $"{(Ticked ? _symbols.CheckOn : _symbols.CheckOff)} {Text}";
        }
    }

    protected override bool OnKeyDown(Key key)
    {
        if (key == Key.Enter)
        {
            AdvanceCheckState();
            return true;
        }

        return base.OnKeyDown(key);
    }
}
