// Toast: a notification that goes away by itself (Toast.axaml). Toast.Show(anchor, kind, title, text) puts one in the
// bottom corner of anchor's window, through Avalonia's WindowNotificationManager (at most three at a time, the oldest
// leaves first). It goes after a few seconds, but only counts them while the pointer is away: a hovered toast stays.
// It never takes the focus, and assistive technology hears it as a live region (polite, assertive for an error).

using System.Runtime.CompilerServices;
using Avalonia;
using Avalonia.Automation;
using Avalonia.Controls;
using Avalonia.Controls.Notifications;
using Avalonia.Interactivity;
using Avalonia.Threading;
using Avalonia.VisualTree;

namespace Bodyshell.Controls;

public partial class Toast : UserControl
{
    /// <summary>How long a toast stays while nobody hovers it.</summary>
    public static readonly TimeSpan DefaultDuration = TimeSpan.FromSeconds(5);

    private static readonly ConditionalWeakTable<TopLevel, WindowNotificationManager> Managers = new();
    private static readonly TimeSpan Tick = TimeSpan.FromMilliseconds(100);

    private readonly Action? _action;
    private readonly TimeSpan _duration;
    private readonly DispatcherTimer _timer = new() { Interval = Tick };
    private TimeSpan _shown;
    private NotificationCard? _card;

    /// <summary>For the XAML previewer; use <see cref="Show"/>.</summary>
    public Toast() : this(AlertKind.Info, "", "", null, null, DefaultDuration)
    {
    }

    private Toast(AlertKind kind, string title, string text, string? actionText, Action? action, TimeSpan duration)
    {
        InitializeComponent();
        _action = action;
        _duration = duration;
        PseudoClasses.Set(":success", kind == AlertKind.Success);
        PseudoClasses.Set(":warning", kind == AlertKind.Warning);
        PseudoClasses.Set(":error", kind == AlertKind.Error);
        TitleText.Text = title;
        TitleText.IsVisible = title.Length > 0;
        BodyText.Text = text;
        BodyText.IsVisible = text.Length > 0;
        if (actionText is not null)
        {
            ActionButton.Content = actionText;
            ActionButton.IsVisible = true;
        }
        AutomationProperties.SetName(this, text.Length > 0 ? $"{title}. {text}" : title);
        AutomationProperties.SetLiveSetting(this, kind == AlertKind.Error ? AutomationLiveSetting.Assertive : AutomationLiveSetting.Polite);
        _timer.Tick += OnTick;
    }

    /// <summary>The toast area of a window. Asking for it early (when a page loads) lets the first toast show at once.</summary>
    public static WindowNotificationManager For(TopLevel top) =>
        Managers.GetValue(top, t => new WindowNotificationManager(t) { Position = NotificationPosition.BottomRight, MaxItems = 3 });

    /// <summary>Shows a toast in the corner of <paramref name="anchor"/>'s window, with an optional action button.</summary>
    public static void Show(Visual anchor, AlertKind kind, string title, string text, string? actionText = null,
        Action? action = null, TimeSpan? duration = null)
    {
        if (TopLevel.GetTopLevel(anchor) is not { } top)
            return;
        var type = kind switch
        {
            AlertKind.Success => NotificationType.Success,
            AlertKind.Warning => NotificationType.Warning,
            AlertKind.Error => NotificationType.Error,
            _ => NotificationType.Information,
        };
        // TimeSpan.Zero: the card stays until closed; this toast closes it itself, so it can wait while hovered.
        For(top).Show(new Toast(kind, title, text, actionText, action, duration ?? DefaultDuration), type, TimeSpan.Zero);
    }

    protected override void OnAttachedToVisualTree(VisualTreeAttachmentEventArgs e)
    {
        base.OnAttachedToVisualTree(e);
        _card = this.FindAncestorOfType<NotificationCard>();
        _timer.Start();
    }

    protected override void OnDetachedFromVisualTree(VisualTreeAttachmentEventArgs e)
    {
        _timer.Stop();
        base.OnDetachedFromVisualTree(e);
    }

    private void OnTick(object? sender, EventArgs e)
    {
        if (_card is null || _card.IsPointerOver)
            return;
        _shown += Tick;
        if (_shown < _duration)
            return;
        _timer.Stop();
        _card.Close();
    }

    private void OnAction(object? sender, RoutedEventArgs e)
    {
        _action?.Invoke();
        _timer.Stop();
        _card?.Close();
    }
}
