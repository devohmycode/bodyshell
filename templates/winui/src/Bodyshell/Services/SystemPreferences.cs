// Follows what the user changes in Windows while the app runs: animation effects, transparency effects and high
// contrast (Settings → Accessibility → Visual effects, and Contrast themes). Windows reports each change on a thread
// of its own: Changed is raised on the window's thread. The window coming back to the front reads them again too, for
// a Windows version that lacks one of the events.

using System.Runtime.InteropServices;
using Microsoft.UI.Dispatching;
using Windows.UI.ViewManagement;

namespace Bodyshell.Services;

public static class SystemPreferences
{
    // Kept alive: Windows stops raising the events of a UISettings that has been collected. (AccessibilitySettings'
    // own HighContrastChanged needs a packaged app: a contrast theme also changes the colours, which UISettings reports.)
    private static readonly UISettings Ui = new();
    private static DispatcherQueue? _queue;

    /// <summary>Whether Windows plays animations (Animation effects).</summary>
    public static bool AnimationsEnabled { get; private set; } = Read(ReadAnimations, true);

    /// <summary>Whether Windows draws transparency (Transparency effects): off, the window gets a plain background.</summary>
    public static bool TransparencyEnabled { get; private set; } = Read(() => Ui.AdvancedEffectsEnabled, true);

    /// <summary>Whether a contrast theme is on: the window gets a plain background in the theme's colours.</summary>
    public static bool HighContrast { get; private set; } = Read(ReadHighContrast, false);

    /// <summary>Raised on the window's thread after one of the three changed.</summary>
    public static event EventHandler? Changed;

    /// <summary>Starts following the changes; call once from the window, on its thread.</summary>
    public static void Watch(Microsoft.UI.Xaml.Window window)
    {
        _queue = window.DispatcherQueue;
        window.Activated += (_, _) => Refresh();
        // Unpackaged windows can miss UISettings events, even when the API is present.
        // Observe native settings broadcasts too. Keep the delegate rooted for the window lifetime.
        var handle = WinRT.Interop.WindowNative.GetWindowHandle(window);
        if (SetWindowSubclass(handle, SettingsHook, 1, 0))
            window.Closed += (_, _) => RemoveWindowSubclass(handle, SettingsHook, 1);
        Subscribe(() => Ui.ColorValuesChanged += (_, _) => Post());
        Subscribe(() => Ui.AdvancedEffectsEnabledChanged += (_, _) => Post());
        // Windows 10 before version 2004 has no such event.
        if (OperatingSystem.IsWindowsVersionAtLeast(10, 0, 19041))
            Subscribe(WatchAnimations);
    }

    [System.Runtime.Versioning.SupportedOSPlatform("windows10.0.19041.0")]
    private static void WatchAnimations() => Ui.AnimationsEnabledChanged += (_, _) => Post();

    /// <summary>Reads the three settings again and raises Changed when one moved.</summary>
    public static void Refresh()
    {
        var animations = Read(ReadAnimations, AnimationsEnabled);
        var transparency = Read(() => Ui.AdvancedEffectsEnabled, TransparencyEnabled);
        var contrast = Read(ReadHighContrast, HighContrast);
        if (animations == AnimationsEnabled && transparency == TransparencyEnabled && contrast == HighContrast)
            return;
        AnimationsEnabled = animations;
        TransparencyEnabled = transparency;
        HighContrast = contrast;
        Changed?.Invoke(null, EventArgs.Empty);
    }

    private static void Post() => _queue?.TryEnqueue(Refresh);

    private delegate nint SubclassProc(nint hwnd, uint message, nuint wParam, nint lParam, nuint id, nuint data);
    private static readonly SubclassProc SettingsHook = OnMessage;

    private static nint OnMessage(nint hwnd, uint message, nuint wParam, nint lParam, nuint id, nuint data)
    {
        const uint WM_SETTINGCHANGE = 0x001A, WM_SYSCOLORCHANGE = 0x0015, WM_THEMECHANGED = 0x031A;
        if (message is WM_SETTINGCHANGE or WM_SYSCOLORCHANGE or WM_THEMECHANGED)
            Post();
        return DefSubclassProc(hwnd, message, wParam, lParam);
    }

    [DllImport("comctl32.dll", ExactSpelling = true)]
    private static extern bool SetWindowSubclass(nint hwnd, SubclassProc proc, nuint id, nuint data);

    [DllImport("comctl32.dll", ExactSpelling = true)]
    private static extern bool RemoveWindowSubclass(nint hwnd, SubclassProc proc, nuint id);

    [DllImport("comctl32.dll", ExactSpelling = true)]
    private static extern nint DefSubclassProc(nint hwnd, uint message, nuint wParam, nint lParam);

    [DllImport("user32.dll", EntryPoint = "SystemParametersInfoW")]
    private static extern bool SystemParametersInfo(uint action, uint param, out int value, uint winIni);

    private static bool ReadAnimations()
    {
        const uint SPI_GETCLIENTAREAANIMATION = 0x1042;
        return SystemParametersInfo(SPI_GETCLIENTAREAANIMATION, 0, out var enabled, 0)
            ? enabled != 0 : Ui.AnimationsEnabled;
    }

    private static void Subscribe(Action subscribe)
    {
        try
        {
            subscribe();
        }
        catch (COMException)
        {
        }
    }

    private static bool Read(Func<bool> read, bool fallback)
    {
        try
        {
            return read();
        }
        catch (Exception ex) when (ex is COMException or InvalidCastException)
        {
            return fallback;
        }
    }

    // ── Windows: SystemParametersInfo(SPI_GETHIGHCONTRAST) ──

    private const uint SPI_GETHIGHCONTRAST = 0x0042;
    private const uint HCF_HIGHCONTRASTON = 0x0001;

    [StructLayout(LayoutKind.Sequential)]
    private struct HighContrastInfo
    {
        public uint Size;
        public uint Flags;
        public IntPtr DefaultScheme;
    }

    [DllImport("user32.dll", EntryPoint = "SystemParametersInfoW", SetLastError = true)]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static extern bool SystemParametersInfo(uint action, uint param, ref HighContrastInfo value, uint winIni);

    private static bool ReadHighContrast()
    {
        var info = new HighContrastInfo { Size = (uint)Marshal.SizeOf<HighContrastInfo>() };
        return SystemParametersInfo(SPI_GETHIGHCONTRAST, info.Size, ref info, 0) && (info.Flags & HCF_HIGHCONTRASTON) != 0;
    }
}
