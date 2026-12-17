// The toast: a notification that goes away by itself after a few seconds, or stays while the pointer or the focus is
// on it. It has the info, success, warning and error looks of WinUI's InfoBar, and an optional action. It never takes
// the focus, and assistive technology announces it. WinUI has no toast inside a window, so the template writes this
// host, which stacks them; put it over a page, in a corner, and call Show.

using Microsoft.UI.Dispatching;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Input;
using Microsoft.UI.Xaml.Media;

namespace Bodyshell.Controls;

public sealed partial class ToastHost : UserControl
{
    // The slide of a toast coming and going (ToastHost.xaml), left out while animation effects are off in Windows.
    private readonly Microsoft.UI.Xaml.Media.Animation.TransitionCollection _transitions;

    public ToastHost()
    {
        InitializeComponent();
        _transitions = Stack.ChildrenTransitions;
    }

    /// <summary>How long a toast stays when nothing holds it.</summary>
    public TimeSpan Duration { get; set; } = TimeSpan.FromSeconds(5);

    /// <summary>The most toasts on screen; a new one pushes the oldest out.</summary>
    public int MaxToasts { get; set; } = 3;

    /// <summary>Shows a toast. With an action, its button runs it and closes the toast.</summary>
    public void Show(InfoBarSeverity severity, string title, string message, string? actionText = null, Action? action = null)
    {
        Stack.ChildrenTransitions = new Windows.UI.ViewManagement.UISettings().AnimationsEnabled ? _transitions : null;
        var bar = new InfoBar { Severity = severity, Title = title, Message = message, IsClosable = true, IsOpen = true };
        var surface = new Border { Style = (Style)Resources["ToastSurfaceStyle"], Child = bar };
        if (actionText is not null)
        {
            var button = new Button { Content = actionText };
            button.Click += (_, _) =>
            {
                action?.Invoke();
                bar.IsOpen = false;
            };
            bar.ActionButton = button;
        }

        var timer = DispatcherQueue.CreateTimer();
        timer.Interval = Duration;
        timer.IsRepeating = false;
        timer.Tick += (_, _) => bar.IsOpen = false;
        var hovered = false;
        // The pointer or the focus on the toast holds it; it counts down again when both have left.
        void Hold() => timer.Stop();
        void Release()
        {
            if (!hovered && !HasFocusWithin(surface) && bar.IsOpen) timer.Start();
        }
        surface.PointerEntered += (_, _) =>
        {
            hovered = true;
            Hold();
        };
        surface.PointerExited += (_, _) =>
        {
            hovered = false;
            Release();
        };
        surface.GotFocus += (_, _) => Hold();
        // The focus is not settled yet while LostFocus runs: look once it is.
        surface.LostFocus += (_, _) => DispatcherQueue.TryEnqueue(DispatcherQueuePriority.Low, Release);
        bar.Closed += (_, _) =>
        {
            timer.Stop();
            Stack.Children.Remove(surface);
        };

        while (Stack.Children.Count >= MaxToasts)
        {
            var oldest = (Border)Stack.Children[0];
            Stack.Children.RemoveAt(0);
            ((InfoBar)oldest.Child).IsOpen = false;
        }
        Stack.Children.Add(surface);
        timer.Start();
        Announce(string.IsNullOrEmpty(message) ? title : $"{title}. {message}");
    }

    /// <summary>Tells assistive technology, without moving the focus.</summary>
    private void Announce(string text)
    {
        var peer = FrameworkElementAutomationPeer.FromElement(this) ?? FrameworkElementAutomationPeer.CreatePeerForElement(this);
        peer?.RaiseNotificationEvent(
            AutomationNotificationKind.Other,
            AutomationNotificationProcessing.ImportantAll,
            text,
            "toast");
    }

    private bool HasFocusWithin(DependencyObject root)
    {
        for (var element = FocusManager.GetFocusedElement(XamlRoot) as DependencyObject; element is not null; element = VisualTreeHelper.GetParent(element))
        {
            if (element == root) return true;
        }
        return false;
    }
}
