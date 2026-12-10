// The accent colour: the shades WinUI derives its accent brushes from, written from a colour of the app's or from the
// accent colour of Windows. Styles/Theme.xaml holds the shades of a first launch; call Apply before the first window
// shows, and again when the accent changes.

using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Media;
using Windows.UI;
using Windows.UI.ViewManagement;

namespace Bodyshell.Services;

public static class AccentService
{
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
    public static void Apply(string? hex)
    {
        var resources = Application.Current.Resources;
        var chosen = TryParse(hex, out var accent);
        var system = new UISettings();
        var shades = AccentShades.ToDictionary(
            shade => shade.Key,
            shade => chosen ? Shade(accent, shade.Lightness) : system.GetColorValue(SystemShades[shade.Key]));
        foreach (var (key, _) in AccentShades) resources[key] = shades[key];

        // The theme dictionaries of the app's resources and of those it merges (WinUI's own, Styles/Theme.xaml):
        // "Default" holds the dark theme.
        ResourceDictionary[] owners = [resources, .. resources.MergedDictionaries];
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
