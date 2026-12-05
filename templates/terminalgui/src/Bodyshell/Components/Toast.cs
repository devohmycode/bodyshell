using Bodyshell.Theming;
using Terminal.Gui.Drawing;
using Terminal.Gui.ViewBase;

namespace Bodyshell.Components;

/// <summary>What a notification tells.</summary>
public enum ToastKind
{
    /// <summary>Something was done.</summary>
    Success,

    /// <summary>Something failed.</summary>
    Danger,
}

/// <summary>
/// A notification: a small box on the theme's surface, its border in the success or the danger colour. The shell
/// shows it at the bottom right of the content and takes it away after <see cref="Life"/>.
/// </summary>
public sealed class Toast : View
{
    /// <summary>How long a notification stays.</summary>
    public static readonly TimeSpan Life = TimeSpan.FromSeconds(3);

    /// <param name="room">The width of the area the notification stands in.</param>
    public Toast(Theme theme, string text, ToastKind kind, int room)
    {
        Message = text;
        Kind = kind;
        CanFocus = false;
        SetScheme(theme.Raised.Scheme);
        Box.Frame(this, theme.Raised, kind == ToastKind.Success ? theme.Raised.Success : theme.Raised.Danger);
        Padding.Thickness = new Thickness(1, 0, 1, 0);

        int most = Math.Max(8, Math.Min(48, room - 2));
        Paragraph body = new(text, theme.Raised, theme.Raised.Text);
        List<string> lines = TextTools.Wrap(text, most - 4);
        int width = Math.Min(most, lines.Max(TextTools.Width) + 4);
        int rows = body.Fit(width - 4);
        Add(body);
        Columns = width;
        Rows = rows + 2;
        Width = Columns;
        Height = Rows;
    }

    public string Message { get; }

    /// <summary>The width of the box.</summary>
    public int Columns { get; }

    /// <summary>The height of the box.</summary>
    public int Rows { get; }

    public ToastKind Kind { get; }
}
