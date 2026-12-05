// Tooltip on keyboard focus: Avalonia shows a ToolTip.Tip on hover only. Set FocusToolTip.IsEnabled="True" next to
// ToolTip.Tip and the tip also shows when the control gets the focus from the keyboard (Tab or the arrows), after the
// same ToolTip.ShowDelay, and goes with the focus. Escape hides it, whether the pointer or the keyboard opened it.

using System.Runtime.CompilerServices;
using Avalonia;
using Avalonia.Controls;
using Avalonia.Input;
using Avalonia.Interactivity;
using Avalonia.Threading;

namespace Bodyshell.Controls;

public static class FocusToolTip
{
    public static readonly AttachedProperty<bool> IsEnabledProperty =
        AvaloniaProperty.RegisterAttached<Control, bool>("IsEnabled", typeof(FocusToolTip));

    public static bool GetIsEnabled(Control control) => control.GetValue(IsEnabledProperty);

    public static void SetIsEnabled(Control control, bool value) => control.SetValue(IsEnabledProperty, value);

    // The pending "show" of each control that got the keyboard focus.
    private static readonly ConditionalWeakTable<Control, DispatcherTimer> Pending = new();

    static FocusToolTip()
    {
        IsEnabledProperty.Changed.AddClassHandler<Control>((control, e) =>
        {
            if (e.NewValue is true)
            {
                control.GotFocus += OnGotFocus;
                control.LostFocus += OnLostFocus;
                control.PointerEntered += OnPointerEntered;
                control.PointerExited += OnPointerExited;
            }
            else
            {
                control.GotFocus -= OnGotFocus;
                control.LostFocus -= OnLostFocus;
                control.PointerEntered -= OnPointerEntered;
                control.PointerExited -= OnPointerExited;
                Hide(control);
            }
        });
    }

    private static void OnGotFocus(object? sender, FocusChangedEventArgs e)
    {
        if (sender is not Control control || e.NavigationMethod is not (NavigationMethod.Tab or NavigationMethod.Directional))
            return;
        Watch(control, true);
        var timer = Pending.GetValue(control, _ => new DispatcherTimer());
        timer.Stop();
        timer.Interval = TimeSpan.FromMilliseconds(ToolTip.GetShowDelay(control));
        timer.Tick -= Show;
        timer.Tick += Show;
        timer.Start();

        void Show(object? s, EventArgs a)
        {
            timer.Stop();
            timer.Tick -= Show;
            if (control.IsFocused)
                ToolTip.SetIsOpen(control, true);
        }
    }

    private static void OnLostFocus(object? sender, RoutedEventArgs e)
    {
        if (sender is Control control)
            Hide(control);
    }

    private static void OnPointerEntered(object? sender, PointerEventArgs e)
    {
        if (sender is Control control)
            Watch(control, true);
    }

    private static void OnPointerExited(object? sender, PointerEventArgs e)
    {
        if (sender is Control control && !control.IsFocused)
            Watch(control, false);
    }

    private static void Hide(Control control)
    {
        if (Pending.TryGetValue(control, out var timer))
            timer.Stop();
        ToolTip.SetIsOpen(control, false);
        Watch(control, false);
    }

    // Escape is listened for on the whole window while the control is hovered or focused, since a hovered control
    // does not get the keys.
    private static readonly ConditionalWeakTable<Control, EventHandler<KeyEventArgs>> Watchers = new();

    private static void Watch(Control control, bool on)
    {
        if (TopLevel.GetTopLevel(control) is not { } top)
            return;
        if (Watchers.TryGetValue(control, out var handler))
        {
            top.RemoveHandler(InputElement.KeyDownEvent, handler);
            Watchers.Remove(control);
        }
        if (!on)
            return;
        handler = (_, e) =>
        {
            if (e.Key != Key.Escape || !ToolTip.GetIsOpen(control))
                return;
            ToolTip.SetIsOpen(control, false);
            e.Handled = true;
        };
        Watchers.Add(control, handler);
        top.AddHandler(InputElement.KeyDownEvent, handler, RoutingStrategies.Tunnel);
    }
}
