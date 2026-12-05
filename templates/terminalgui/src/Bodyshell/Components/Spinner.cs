using Bodyshell.Theming;
using Terminal.Gui.Input;
using Terminal.Gui.ViewBase;

namespace Bodyshell.Components;

/// <summary>
/// A spinner beside a label, <c>⠋ Working…</c> (<c>| Working...</c> in ASCII), one frame every tenth of a second while
/// it turns: Enter or Space starts and stops it. It turns on the app's timers, so that a test can turn it.
/// </summary>
public sealed class Spinner : View, IControl
{
    /// <summary>The time between two frames.</summary>
    public static readonly TimeSpan Step = TimeSpan.FromMilliseconds(100);

    private readonly Theme _theme;
    private readonly Func<bool, string> _label;
    private int _frame;
    private object? _timeout;

    /// <param name="label">The text beside the spinner, by whether it turns.</param>
    public Spinner(Theme theme, Func<bool, string> label)
    {
        _theme = theme;
        _label = label;
        CanFocus = true;
        Height = 1;
        Width = Dim.Fill();
    }

    public ControlKind Kind => ControlKind.Toggle;

    /// <summary>Whether the spinner turns.</summary>
    public bool Turning { get; private set; }

    /// <summary>Starts the spinner, or stops it.</summary>
    public void Toggle()
    {
        Turning = !Turning;
        if (Turning)
        {
            _timeout = App?.AddTimeout(Step, Turn);
        }
        else
        {
            Stop();
            _frame = 0;
        }

        SetNeedsDraw();
    }

    protected override bool OnKeyDown(Key key)
    {
        if (TextTools.IsPress(key))
        {
            Toggle();
            return true;
        }

        return base.OnKeyDown(key);
    }

    protected override bool OnMouseEvent(Mouse mouse)
    {
        if (mouse.Flags.HasFlag(MouseFlags.LeftButtonClicked))
        {
            SetFocus();
            Toggle();
            return true;
        }

        return base.OnMouseEvent(mouse);
    }

    protected override void OnHasFocusChanged(bool newHasFocus, View? previousFocusedView, View? focusedView)
    {
        base.OnHasFocusChanged(newHasFocus, previousFocusedView, focusedView);
        SetNeedsDraw();
    }

    protected override bool OnDrawingContent(DrawContext? context)
    {
        Theme.Ground ground = _theme.Page;
        IReadOnlyList<string> frames = _theme.Symbols.Spinner;
        string frame = frames[_frame % frames.Count];
        SetAttribute(Turning ? ground.Accent : ground.Muted);
        Move(0, 0);
        AddStr(frame);
        SetAttribute(HasFocus ? ground.Focus : ground.Text);
        Move(TextTools.Width(frame) + 1, 0);
        AddStr(_label(Turning));
        return true;
    }

    protected override void Dispose(bool disposing)
    {
        if (disposing)
        {
            Stop();
        }

        base.Dispose(disposing);
    }

    // One frame further; the timer goes on while the spinner turns.
    private bool Turn()
    {
        if (!Turning)
        {
            return false;
        }

        _frame++;
        SetNeedsDraw();
        return true;
    }

    private void Stop()
    {
        if (_timeout is not null)
        {
            App?.RemoveTimeout(_timeout);
            _timeout = null;
        }
    }
}
