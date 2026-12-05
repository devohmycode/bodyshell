using Bodyshell.Theming;
using Terminal.Gui.Input;
using Terminal.Gui.ViewBase;
using Terminal.Gui.Views;

namespace Bodyshell.Components;

/// <summary>
/// A progress bar with its percentage, <c>████████          50%</c> (<c>########</c> in ASCII), on Terminal.Gui's
/// <see cref="ProgressBar"/>: ← → change it by a tenth, Enter fills it little by little, or stops it.
/// </summary>
public sealed class Progress : View, IControl, IFlowItem
{
    /// <summary>How often a running bar grows, by 2 %.</summary>
    public static readonly TimeSpan Step = TimeSpan.FromMilliseconds(100);

    private readonly Theme _theme;
    private readonly ProgressBar _bar;
    private readonly View _percent;
    private object? _timeout;

    public Progress(Theme theme, int percent = 0)
    {
        _theme = theme;
        CanFocus = true;
        Height = 1;
        _bar = new ProgressBar
        {
            ProgressBarStyle = ProgressBarStyle.Continuous,
            ProgressBarFormat = ProgressBarFormat.Simple,
            Height = 1,
        };
        _bar.SetScheme(theme.Page.Only(theme.Page.Meter));
        _percent = new View { CanFocus = false, Height = 1, Width = 5 };
        _percent.TextFormatter.HotKeySpecifier = new System.Text.Rune(0xffff);
        Add(_bar, _percent);
        Percent = Math.Clamp(percent, 0, 100);
        Show();
    }

    public ControlKind Kind => ControlKind.Progress;

    /// <summary>From 0 to 100.</summary>
    public int Percent { get; private set; }

    /// <summary>Whether the bar fills by itself.</summary>
    public bool Running => _timeout is not null;

    public int Fit(int width)
    {
        int total = Math.Max(10, Math.Min(40, width));
        Width = total;
        _bar.Width = total - 6;
        _percent.X = total - 5;
        return 1;
    }

    /// <summary>Sets the bar, from 0 to 100.</summary>
    public void Set(int percent)
    {
        Percent = Math.Clamp(percent, 0, 100);
        Show();
    }

    /// <summary>Starts filling the bar little by little, or stops it; a full bar starts again from nothing.</summary>
    public void Toggle()
    {
        if (Running)
        {
            Stop();
            return;
        }

        if (Percent >= 100)
        {
            Set(0);
        }

        _timeout = App?.AddTimeout(Step, Grow);
    }

    protected override bool OnKeyDown(Key key)
    {
        if (key == Key.CursorLeft || TextTools.IsChar(key, 'h'))
        {
            Set(Percent - 10);
        }
        else if (key == Key.CursorRight || TextTools.IsChar(key, 'l'))
        {
            Set(Percent + 10);
        }
        else if (TextTools.IsPress(key))
        {
            Toggle();
        }
        else
        {
            return base.OnKeyDown(key);
        }

        return true;
    }

    protected override void OnHasFocusChanged(bool newHasFocus, View? previousFocusedView, View? focusedView)
    {
        base.OnHasFocusChanged(newHasFocus, previousFocusedView, focusedView);
        Show();
    }

    protected override void Dispose(bool disposing)
    {
        if (disposing)
        {
            Stop();
        }

        base.Dispose(disposing);
    }

    // Two percent further; the timer goes on until the bar is full.
    private bool Grow()
    {
        if (!Running)
        {
            return false;
        }

        Set(Percent + 2);
        if (Percent < 100)
        {
            return true;
        }

        _timeout = null;
        return false;
    }

    private void Stop()
    {
        if (_timeout is not null)
        {
            App?.RemoveTimeout(_timeout);
            _timeout = null;
        }
    }

    private void Show()
    {
        _bar.Fraction = Percent / 100f;
        _percent.Text = $"{Percent,3}%";
        _percent.SetScheme(_theme.Page.Only(HasFocus ? _theme.Page.Focus : _theme.Page.Text));
        _bar.SetNeedsDraw();
        _percent.SetNeedsDraw();
    }
}
