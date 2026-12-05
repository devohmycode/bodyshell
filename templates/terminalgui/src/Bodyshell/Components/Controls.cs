using Bodyshell.Theming;
using Terminal.Gui.Drawing;
using Terminal.Gui.ViewBase;
using Terminal.Gui.Views;

namespace Bodyshell.Components;

/// <summary>What kind of control has the focus: it says which keys the status bar names.</summary>
public enum ControlKind
{
    /// <summary>Radio buttons.</summary>
    Choice,

    /// <summary>A dropdown list.</summary>
    Select,
    Button,
    List,
    Table,

    /// <summary>A text field: it takes every printable key.</summary>
    Field,
    Check,
    Tabs,
    Progress,

    /// <summary>Something Enter starts and stops (the spinner).</summary>
    Toggle,
}

/// <summary>A control of a page. The shell moves the focus from one to the next and names its keys in the status bar.</summary>
public interface IControl
{
    ControlKind Kind { get; }

    /// <summary>Whether the control is open and keeps ↑ ↓ and Esc for itself (a dropdown list showing its values).</summary>
    bool Expanded => false;
}

/// <summary>
/// A view that takes its place in the column of a page: given the width it may use, it sizes itself and says how
/// many rows it takes. Pages are laid out again whenever the content area changes width.
/// </summary>
public interface IFlowItem
{
    int Fit(int width);
}

/// <summary>A view whose width does not depend on the room it is given: a row of options, a dropdown's box.</summary>
public interface IFixedWidth
{
    int Columns { get; }
}

/// <summary>Boxes drawn as in every terminal template of create-bodyshell: a single line, the title on the top line.</summary>
public static class Box
{
    /// <summary>
    /// Gives a view a border in the theme: the border colour, the accent while the view has the focus, and
    /// <paramref name="title"/> on the top line, <paramref name="offset"/> columns after the corner
    /// (<c>┌ Title ───┐</c>, or <c>┌─ Title ──┐</c> with an offset of one).
    /// </summary>
    public static void Frame(View view, Theme.Ground ground, string? title = null, int offset = 0)
    {
        view.BorderStyle = LineStyle.Single;
        // Not the library's own title, which it draws as ┤Title├: a label on the border's top line instead.
        view.Border.Settings = BorderSettings.Default;
        View border = view.Border.GetOrCreateView();
        border.SetScheme(ground.Frame(view.HasFocus));
        if (title is not null)
        {
            Label label = new() { X = 1 + offset, Y = 0, Text = $" {title} " };
            label.SetScheme(ground.Only(ground.Bold));
            border.Add(label);
        }

        view.HasFocusChanged += (_, _) =>
        {
            border.SetScheme(ground.Frame(view.HasFocus));
            border.SetNeedsDraw();
        };
    }

    /// <summary>A border whose lines keep one attribute (a notification's, in the success or the danger colour).</summary>
    public static void Frame(View view, Theme.Ground ground, Terminal.Gui.Drawing.Attribute lines)
    {
        view.BorderStyle = LineStyle.Single;
        view.Border.Settings = BorderSettings.Default;
        view.Border.GetOrCreateView().SetScheme(ground.Only(lines));
    }
}
