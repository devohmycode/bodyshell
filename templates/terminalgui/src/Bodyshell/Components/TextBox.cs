using Bodyshell.Theming;
using Terminal.Gui.Views;

namespace Bodyshell.Components;

/// <summary>
/// A text field in a titled box, on Terminal.Gui's <see cref="TextField"/>. While it has the focus it takes every
/// printable key, <c>q</c> and <c>?</c> included; Enter sends its text, Tab or Esc leaves it.
/// </summary>
public sealed class TextBox : TextField, IControl
{
    /// <param name="submitted">Called with the text when Enter is pressed.</param>
    public TextBox(Theme theme, string title, Action<string>? submitted = null)
    {
        Box.Frame(this, theme.Page, title);
        Padding.Thickness = new Terminal.Gui.Drawing.Thickness(1, 0, 1, 0);
        Height = 3;
        Accepting += (_, e) =>
        {
            e.Handled = true;
            submitted?.Invoke(Text);
        };
    }

    public ControlKind Kind => ControlKind.Field;
}
