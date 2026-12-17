// Applies the appearance settings to the window: light or dark theme, accent colour and window material.

using Bodyshell.Settings;
using Microsoft.UI.Composition.SystemBackdrops;
using Microsoft.UI.Windowing;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Media;

namespace Bodyshell.Services;

public static class ThemeService
{
    /// <summary>The accent colours offered as swatches. Any other colour can be picked too.</summary>
    public static readonly IReadOnlyList<string> Accents =
        (string[])["#0067C0", "#7F77DD", "#0F7B6C", "#3A8A3F", "#C2410C", "#B4235A", "#5B6B7A"];

    /// <summary>Whether Windows can draw Mica and Mica Alt (Windows 11).</summary>
    public static bool IsMicaSupported => MicaController.IsSupported();

    /// <summary>Whether Windows can draw Acrylic.</summary>
    public static bool IsAcrylicSupported => DesktopAcrylicController.IsSupported();

    /// <summary>
    /// The material drawn for a choice: Mica falls back on Acrylic, Acrylic on a plain background. A contrast theme or
    /// transparency effects turned off in Windows give a plain background whatever the choice, which stays saved and
    /// comes back with them.
    /// </summary>
    public static Backdrop Effective(Backdrop wanted) =>
        SystemForcesSolid ? Backdrop.Solid : Supported(wanted);

    /// <summary>Whether Windows asks for a plain background now (a contrast theme, or transparency effects off).</summary>
    public static bool SystemForcesSolid => SystemPreferences.HighContrast || !SystemPreferences.TransparencyEnabled;

    /// <summary>The material this computer can draw for a choice, whatever Windows asks for at the moment.</summary>
    public static Backdrop Supported(Backdrop wanted) => wanted switch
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

        AccentService.Apply(theme.Accent);
        if (root.RequestedTheme != requested) root.RequestedTheme = requested;
    }
}
