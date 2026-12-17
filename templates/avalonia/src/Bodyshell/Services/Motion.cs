// Global "reduce animations" switch. Styles react through the .reduced-motion class on windows;
// custom-drawn controls read Motion.Enabled directly.

using Avalonia.Controls;

namespace Bodyshell.Services;

/// <summary>Whether animations are enabled.</summary>
public static class Motion
{
    private static readonly List<WeakReference<Window>> Windows = [];

    /// <summary>False when the user (or the OS) asked for reduced motion.</summary>
    public static bool Enabled { get; private set; } = true;

    public static event EventHandler? Changed;

    private static bool? _reduceMotion;
    private static Func<bool>? _systemPrefersReduced;

    /// <summary>
    /// The user's choice (null follows the system) and how to read the system's. Following the system, the value is
    /// read again by <see cref="Refresh"/>: a moment when Windows reported animations off (a remote session, waking
    /// from sleep) must not switch them off for good.
    /// </summary>
    public static void Configure(bool? reduceMotion, Func<bool> systemPrefersReduced)
    {
        _reduceMotion = reduceMotion;
        _systemPrefersReduced = systemPrefersReduced;
        Set(!Current());
    }

    /// <summary>Reads the system's setting again when following it (call before showing a window).</summary>
    public static void Refresh()
    {
        if (_reduceMotion is null && _systemPrefersReduced is not null && Enabled == Current())
            Set(!Current());
    }

    private static bool Current()
    {
        try
        {
            return _reduceMotion ?? _systemPrefersReduced?.Invoke() ?? false;
        }
        catch (Exception ex) when (ex is not OutOfMemoryException)
        {
            return false;
        }
    }

    public static void Set(bool enabled)
    {
        Enabled = enabled;
        lock (Windows)
        {
            Windows.RemoveAll(w => !w.TryGetTarget(out _));
            foreach (var weak in Windows)
                if (weak.TryGetTarget(out var window))
                    Apply(window);
        }
        Changed?.Invoke(null, EventArgs.Empty);
    }

    /// <summary>Call once per window so its styles follow the setting.</summary>
    public static void Track(Window window)
    {
        lock (Windows)
        {
            Windows.RemoveAll(w => !w.TryGetTarget(out _)); // the main window is a new one each time it opens
            Windows.Add(new WeakReference<Window>(window));
        }
        Apply(window);
    }

    private static void Apply(Window window) => window.Classes.Set("reduced-motion", !Enabled);

    // A menu (a context menu or a button's menu) appears where it was asked for: it fades in, in 200 ms, on the motion
    // catalogue's "rise" curve (MotionRise in Soft.axaml); with reduced motion it shows at once. Menus open in a window
    // of their own, outside the selectors that start with Window, so this is decided here, each time one shows. Its
    // items take the keys at once: the fade never holds the focus back.
    static Motion()
    {
        Control.LoadedEvent.AddClassHandler<ContextMenu>((menu, _) => Reveal(menu));
        Control.LoadedEvent.AddClassHandler<MenuFlyoutPresenter>((menu, _) => Reveal(menu));
    }

    /// <summary>How long a menu takes to appear in full motion.</summary>
    public static readonly TimeSpan MenuReveal = TimeSpan.FromMilliseconds(200);

    private static void Reveal(Control menu)
    {
        menu.Transitions = null;
        if (!Enabled)
        {
            menu.Opacity = 1;
            return;
        }
        menu.Opacity = 0;
        var easing = Avalonia.Application.Current?.FindResource("MotionRise") as Avalonia.Animation.Easings.Easing
                     ?? new Avalonia.Animation.Easings.CubicEaseOut();
        menu.Transitions = [new Avalonia.Animation.DoubleTransition { Property = Avalonia.Visual.OpacityProperty, Duration = MenuReveal, Easing = easing }];
        Avalonia.Threading.Dispatcher.UIThread.Post(() => menu.Opacity = 1, Avalonia.Threading.DispatcherPriority.Render);
    }
}
