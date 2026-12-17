// Follows what the user changes in the system while the app runs: animation effects (Motion) and high contrast
// (SystemContrast). Windows announces both with WM_SETTINGCHANGE, which the main window's hook hears; a window
// coming back to the front reads them again too, for the systems and the changes that send no message.

using Avalonia;
using Avalonia.Controls;
using Avalonia.Threading;

namespace Bodyshell.Services;

public static class SystemPreferences
{
    // WM_SETTINGCHANGE carries animation effects and high contrast, WM_SYSCOLORCHANGE the colours of a contrast
    // theme, WM_THEMECHANGED a contrast theme switched on or off.
    private const uint WM_SYSCOLORCHANGE = 0x0015, WM_SETTINGCHANGE = 0x001A, WM_THEMECHANGED = 0x031A;

    private static bool _queued;
    private static bool _read;

    /// <summary>How to read high contrast (tests replace it).</summary>
    public static Func<HighContrastColors?> ReadHighContrast { get; set; } = SystemContrast.Read;

    /// <summary>The high-contrast colours in effect, or null when high contrast is off.</summary>
    public static HighContrastColors? HighContrast { get; private set; }

    /// <summary>Raised on the UI thread when high contrast was turned on or off, or its colours changed.</summary>
    public static event EventHandler? HighContrastChanged;

    /// <summary>Reads high contrast for the first time (call before the theme is applied).</summary>
    public static void Load()
    {
        HighContrast = Safe(ReadHighContrast);
        _read = true;
    }

    /// <summary>Follows the system's changes while <paramref name="window"/> is open.</summary>
    public static void Watch(Window window)
    {
        window.Activated += (_, _) => Refresh();
        if (OperatingSystem.IsWindows())
            Win32Properties.AddWndProcHookCallback(window, Hook);
    }

    /// <summary>Whether a window message announces a change of the system's settings or colours.</summary>
    public static bool Announces(uint message) =>
        message is WM_SETTINGCHANGE or WM_SYSCOLORCHANGE or WM_THEMECHANGED;

    /// <summary>Reads the system's settings again and applies what changed.</summary>
    public static void Refresh()
    {
        Motion.Refresh();
        var contrast = Safe(ReadHighContrast);
        if (_read && contrast == HighContrast)
            return;
        HighContrast = contrast;
        _read = true;
        HighContrastChanged?.Invoke(null, EventArgs.Empty);
    }

    private static IntPtr Hook(IntPtr hwnd, uint message, IntPtr wParam, IntPtr lParam, ref bool handled)
    {
        // Several messages come in a burst: read once, after them.
        if (Announces(message) && !_queued)
        {
            _queued = true;
            Dispatcher.UIThread.Post(() =>
            {
                _queued = false;
                Refresh();
            }, DispatcherPriority.Background);
        }
        return IntPtr.Zero;
    }

    private static HighContrastColors? Safe(Func<HighContrastColors?> read)
    {
        try
        {
            return read();
        }
        catch (Exception ex) when (ex is not OutOfMemoryException)
        {
            return null;
        }
    }
}
