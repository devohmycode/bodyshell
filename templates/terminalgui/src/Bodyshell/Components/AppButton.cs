using System.Text;
using Terminal.Gui.Input;
using Terminal.Gui.Views;

namespace Bodyshell.Components;

/// <summary>A button, <c>[ Restore the defaults ]</c>: Enter or Space presses it, and so does a click.</summary>
public sealed class AppButton : Button, IControl
{
    public AppButton(string text, Action pressed)
    {
        // No hot key: an underscore in the text is an underscore.
        HotKeySpecifier = new Rune(0xffff);
        Text = text;
        // No shadow, and no row and column kept for one.
        ShadowStyle = null;
        Accepting += (_, e) =>
        {
            e.Handled = true;
            pressed();
        };
    }

    public ControlKind Kind => ControlKind.Button;

    protected override bool OnKeyDown(Key key)
    {
        if (key == Key.Space)
        {
            return InvokeCommand(Command.Accept) == true;
        }

        return base.OnKeyDown(key);
    }
}
