// Applies the appearance settings to the window: light or dark theme, accent colour and window material.

using Bodyshell.Settings;
using Microsoft.UI.Composition.SystemBackdrops;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Windowing;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Media;
using Windows.UI;
using Windows.UI.ViewManagement;

namespace Bodyshell.Services;

public static class ThemeService
{
    /// <summary>The accent colours offered as swatches. Any other colour can be picked too.</summary>
    public static readonly IReadOnlyList<string> Accents =
        ["#0067C0", "#7F77DD", "#0F7B6C", "#3A8A3F", "#C2410C", "#B4235A", "#5B6B7A"];

    /// <summary>The resources WinUI derives every accent brush from, lightest last for the Light ones.</summary>
    private static readonly (string Key, double Lightness)[] AccentShades =
    [
        ("SystemAccentColorDark3", -0.30),
        ("SystemAccentColorDark2", -0.20),
        ("SystemAccentColorDark1", -0.10),
        ("SystemAccentColor", 0),
        ("SystemAccentColorLight1", 0.10),
        ("SystemAccentColorLight2", 0.20),
        ("SystemAccentColorLight3", 0.30),
    ];

    /// <summary>Whether Windows can draw Mica and Mica Alt (Windows 11).</summary>
    public static bool IsMicaSupported => MicaController.IsSupported();

    /// <summary>Whether Windows can draw Acrylic.</summary>
    public static bool IsAcrylicSupported => DesktopAcrylicController.IsSupported();

    /// <summary>The material drawn for a choice: Mica falls back on Acrylic, Acrylic on a plain background.</summary>
    public static Backdrop Effective(Backdrop wanted) => wanted switch
    {
        Backdrop.Mica or Backdrop.MicaAlt when IsMicaSupported => wanted,
        Backdrop.Mica or Backdrop.MicaAlt or Backdrop.Acrylic when IsAcrylicSupported => Backdrop.Acrylic,
        _ => Backdrop.Solid,
    };

    /// <summary>Applies the theme to the window; `root` is its content and `solid` the plain background behind it.</summary>
    public static void Apply(Window window, FrameworkElement root, UIElement solid, ThemeSettings theme)
    {
        var backdrop = Effective(theme.Backdrop);
        window.SystemBackdrop = backdrop switch
        {
            Backdrop.Mica => new MicaBackdrop { Kind = MicaKind.Base },
            Backdrop.MicaAlt => new MicaBackdrop { Kind = MicaKind.BaseAlt },
            Backdrop.Acrylic => new DesktopAcrylicBackdrop(),
            _ => null,
        };
        solid.Visibility = backdrop == Backdrop.Solid ? Visibility.Visible : Visibility.Collapsed;

        window.AppWindow.TitleBar.PreferredTheme = theme.Mode switch
        {
            ThemeMode.Light => TitleBarTheme.Light,
            ThemeMode.Dark => TitleBarTheme.Dark,
            _ => TitleBarTheme.UseDefaultAppMode,
        };
        var requested = theme.Mode switch
        {
            ThemeMode.Light => ElementTheme.Light,
            ThemeMode.Dark => ElementTheme.Dark,
            _ => ElementTheme.Default,
        };

        ApplyAccent(theme.Accent);
        if (root.RequestedTheme != requested) root.RequestedTheme = requested;
    }

    /// <summary>
    /// The accent brushes of WinUI's theme, and the shade of the accent each takes in the light and the dark theme (as
    /// WinUI does it from the accent colour of Windows).
    /// </summary>
    private static readonly (string Key, string Light, string Dark)[] AccentBrushes =
    [
        ("AccentFillColorDefaultBrush", "SystemAccentColorDark1", "SystemAccentColorLight2"),
        ("AccentFillColorSecondaryBrush", "SystemAccentColorDark1", "SystemAccentColorLight2"),
        ("AccentFillColorTertiaryBrush", "SystemAccentColorDark1", "SystemAccentColorLight2"),
        ("AccentTextFillColorPrimaryBrush", "SystemAccentColorDark2", "SystemAccentColorLight3"),
        ("AccentTextFillColorSecondaryBrush", "SystemAccentColorDark3", "SystemAccentColorLight3"),
        ("AccentTextFillColorTertiaryBrush", "SystemAccentColorDark1", "SystemAccentColorLight2"),
        ("AccentFillColorSelectedTextBackgroundBrush", "SystemAccentColor", "SystemAccentColor"),
        ("SystemControlHighlightAccentBrush", "SystemAccentColor", "SystemAccentColor"),
        ("SystemControlForegroundAccentBrush", "SystemAccentColor", "SystemAccentColor"),
    ];

    /// <summary>The shades of the accent colour of Windows, by the name of the resource that holds each.</summary>
    private static readonly Dictionary<string, UIColorType> SystemShades = new()
    {
        ["SystemAccentColorDark3"] = UIColorType.AccentDark3,
        ["SystemAccentColorDark2"] = UIColorType.AccentDark2,
        ["SystemAccentColorDark1"] = UIColorType.AccentDark1,
        ["SystemAccentColor"] = UIColorType.Accent,
        ["SystemAccentColorLight1"] = UIColorType.AccentLight1,
        ["SystemAccentColorLight2"] = UIColorType.AccentLight2,
        ["SystemAccentColorLight3"] = UIColorType.AccentLight3,
    };

    /// <summary>
    /// Sets the accent from a #RRGGBB colour, or from the accent colour of Windows when there is none. The accent
    /// colours are resources that WinUI's brushes read when they are first used; the brushes already in use are
    /// recoloured, in the light and the dark theme, so that every control changes at once.
    /// </summary>
    public static void ApplyAccent(string? hex)
    {
        var resources = Application.Current.Resources;
        var chosen = TryParse(hex, out var accent);
        var system = new UISettings();
        var shades = AccentShades.ToDictionary(
            shade => shade.Key,
            shade => chosen ? Shade(accent, shade.Lightness) : system.GetColorValue(SystemShades[shade.Key]));
        foreach (var (key, _) in AccentShades) resources[key] = shades[key];

        // The app's theme dictionaries (App.xaml) and WinUI's own: "Default" holds the dark theme.
        var controls = resources.MergedDictionaries.OfType<XamlControlsResources>().FirstOrDefault();
        ResourceDictionary[] owners = controls is null ? [resources] : [resources, controls];
        foreach (var owner in owners)
        {
            foreach (var (theme, dark) in new[] { ("Light", false), ("Default", true) })
            {
                if (!owner.ThemeDictionaries.TryGetValue(theme, out var found) || found is not ResourceDictionary dictionary) continue;
                foreach (var (key, light, darkShade) in AccentBrushes)
                {
                    if (dictionary.TryGetValue(key, out var brush) && brush is SolidColorBrush solid)
                        solid.Color = shades[dark ? darkShade : light];
                }
            }
        }
    }

    /// <summary>Reads #RRGGBB.</summary>
    public static bool TryParse(string? hex, out Color color)
    {
        color = default;
        if (hex is not { Length: 7 } || hex[0] != '#' || !uint.TryParse(hex.AsSpan(1), System.Globalization.NumberStyles.HexNumber, null, out var value))
            return false;
        color = Color.FromArgb(255, (byte)(value >> 16), (byte)(value >> 8), (byte)value);
        return true;
    }

    /// <summary>Writes #RRGGBB.</summary>
    public static string ToHex(Color color) => $"#{color.R:X2}{color.G:X2}{color.B:X2}";

    /// <summary>The colour made lighter (amount above 0) or darker (below 0), its hue kept.</summary>
    private static Color Shade(Color color, double amount)
    {
        static byte Mix(byte channel, double target, double share) =>
            (byte)Math.Round(channel + (target - channel) * share);
        return amount >= 0
            ? Color.FromArgb(255, Mix(color.R, 255, amount * 1.6), Mix(color.G, 255, amount * 1.6), Mix(color.B, 255, amount * 1.6))
            : Color.FromArgb(255, Mix(color.R, 0, -amount * 1.6), Mix(color.G, 0, -amount * 1.6), Mix(color.B, 0, -amount * 1.6));
    }
}
