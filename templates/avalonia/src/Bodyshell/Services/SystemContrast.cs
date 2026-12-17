// High contrast (Windows: Settings → Accessibility → Contrast themes). While it is on, ThemeService paints the app with
// the colours the system chose instead of the theme's: opaque surfaces, solid outlines, one text colour, the system's
// highlight for the accent, no shadows. The user's own settings stay saved and come back when it is turned off.
// Other systems report it through Avalonia (PlatformColorValues.ContrastPreference) and get a black and white set.

using System.Runtime.InteropServices;
using Avalonia;
using Avalonia.Controls;
using Avalonia.Media;
using Avalonia.Platform;

namespace Bodyshell.Services;

/// <summary>The colours of a high-contrast theme, by role.</summary>
public sealed record HighContrastColors(
    Color Window, Color WindowText, Color Highlight, Color HighlightText, Color GrayText, Color ButtonFace, Color ButtonText, Color HotLight);

public static class SystemContrast
{
    /// <summary>What a high-contrast theme looks like when the system gives no colours of its own.</summary>
    public static readonly HighContrastColors Fallback = new(
        Colors.Black, Colors.White, Color.Parse("#1AEBFF"), Colors.Black, Color.Parse("#3FF23F"), Colors.Black, Colors.White,
        Color.Parse("#FFFF00"));

    /// <summary>The resource keys <see cref="Apply"/> writes, removed again when high contrast ends.</summary>
    public static IReadOnlyList<string> Keys { get; } = BuildKeys();

    /// <summary>The system's high-contrast colours, or null when high contrast is off.</summary>
    public static HighContrastColors? Read()
    {
        if (OperatingSystem.IsWindows())
            return ReadWindows();
        var values = Application.Current?.PlatformSettings?.GetColorValues();
        return values?.ContrastPreference == ColorContrastPreference.High ? Fallback : null;
    }

    /// <summary>Writes the high-contrast roles into <paramref name="res"/>, over the theme's.</summary>
    public static void Apply(IResourceDictionary res, HighContrastColors c)
    {
        var window = new SolidColorBrush(c.Window);
        var text = new SolidColorBrush(c.WindowText);
        var none = new SolidColorBrush(Colors.Transparent);
        res["PageBrush"] = window;
        res["SurfaceBrush"] = window;
        res["SurfaceAltBrush"] = window;
        // Every boundary drawn faintly by the theme becomes a solid line in the text colour.
        res["SubtleBorderBrush"] = text;
        res["TextPrimaryBrush"] = text;
        // Secondary text takes the primary colour: it stays apart by its size and place, as the surface rules ask.
        res["TextSecondaryBrush"] = text;
        foreach (var key in new[] { "DangerBrush", "SuccessBrush", "WarningBrush" })
            res[key] = text;
        foreach (var key in new[] { "DangerFaintBrush", "SuccessFaintBrush", "WarningFaintBrush", "StatusDangerFaintBrush" })
            res[key] = none;
        res["CardShadow"] = new BoxShadows();
        res["ButtonBackground"] = new SolidColorBrush(c.ButtonFace);
        res["ButtonBackgroundPointerOver"] = new SolidColorBrush(c.ButtonFace);
        res["ButtonBackgroundPressed"] = new SolidColorBrush(c.ButtonFace);
        foreach (var key in new[] { "ButtonBorderBrush", "ButtonBorderBrushPointerOver", "ButtonBorderBrushPressed" })
            res[key] = new SolidColorBrush(c.ButtonText);
        res["ButtonForeground"] = new SolidColorBrush(c.ButtonText);
        res["ButtonForegroundDisabled"] = new SolidColorBrush(c.GrayText);
        // Menus open in windows of their own: their card, its outline and the item under the focus.
        res["MenuFlyoutPresenterBackground"] = window;
        res["MenuFlyoutPresenterBorderBrush"] = text;
        res["MenuFlyoutPresenterBorderThemeThickness"] = new Thickness(2);
        res["MenuFlyoutItemBackgroundPointerOver"] = new SolidColorBrush(c.Highlight);
        res["MenuFlyoutItemForegroundPointerOver"] = new SolidColorBrush(c.HighlightText);
        res["MenuFlyoutItemForegroundDisabled"] = new SolidColorBrush(c.GrayText);

        SoftPalette.ApplyAccent(res, c.Highlight);
        // The accent's fills keep the system's pair of highlight and highlight text, in every state.
        SoftPalette.ApplyAccentStates(res, c.Highlight, c.HighlightText, hover: 0, pressed: 0);
        res["AccentStrongBrush"] = new SolidColorBrush(c.Highlight);
    }

    private static IReadOnlyList<string> BuildKeys()
    {
        var probe = new ResourceDictionary();
        Apply(probe, Fallback);
        return [.. probe.Keys.Select(key => (string)key)];
    }

    // ── Windows ──

    private const uint SPI_GETHIGHCONTRAST = 0x0042;
    private const uint HCF_HIGHCONTRASTON = 0x0001;
    private const int COLOR_WINDOW = 5, COLOR_WINDOWTEXT = 8, COLOR_HIGHLIGHT = 13, COLOR_HIGHLIGHTTEXT = 14,
        COLOR_BTNFACE = 15, COLOR_GRAYTEXT = 17, COLOR_BTNTEXT = 18, COLOR_HOTLIGHT = 26;

    [StructLayout(LayoutKind.Sequential)]
    private struct HighContrast
    {
        public uint Size;
        public uint Flags;
        public IntPtr DefaultScheme;
    }

    [DllImport("user32.dll", EntryPoint = "SystemParametersInfoW", SetLastError = true)]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static extern bool SystemParametersInfo(uint action, uint param, ref HighContrast value, uint winIni);

    [DllImport("user32.dll")]
    private static extern uint GetSysColor(int index);

    private static HighContrastColors? ReadWindows()
    {
        try
        {
            var hc = new HighContrast { Size = (uint)Marshal.SizeOf<HighContrast>() };
            if (!SystemParametersInfo(SPI_GETHIGHCONTRAST, hc.Size, ref hc, 0) || (hc.Flags & HCF_HIGHCONTRASTON) == 0)
                return null;
            return new HighContrastColors(
                SysColor(COLOR_WINDOW), SysColor(COLOR_WINDOWTEXT), SysColor(COLOR_HIGHLIGHT), SysColor(COLOR_HIGHLIGHTTEXT),
                SysColor(COLOR_GRAYTEXT), SysColor(COLOR_BTNFACE), SysColor(COLOR_BTNTEXT), SysColor(COLOR_HOTLIGHT));
        }
        catch (Exception ex) when (ex is DllNotFoundException or EntryPointNotFoundException)
        {
            return null;
        }
    }

    // GetSysColor answers 0x00BBGGRR.
    private static Color SysColor(int index)
    {
        var bgr = GetSysColor(index);
        return Color.FromRgb((byte)(bgr & 0xFF), (byte)((bgr >> 8) & 0xFF), (byte)((bgr >> 16) & 0xFF));
    }
}
