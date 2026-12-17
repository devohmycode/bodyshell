// What the user changes in the system while the app runs: animation effects and high contrast reach the open windows
// at once (SystemPreferences.cs), and the user's own settings come back untouched afterwards. The system is never
// changed: the tests replace how it is read.

using Avalonia;
using Avalonia.Controls;
using Avalonia.Media;
using Bodyshell.Services;

namespace Bodyshell.Tests;

public class SystemPreferencesTests
{
    private static readonly HighContrastColors Black = new(
        Colors.Black, Colors.White, Color.Parse("#1AEBFF"), Colors.Black, Color.Parse("#3FF23F"), Colors.Black, Colors.White,
        Color.Parse("#FFFF00"));

    private static object? Resource(Window window, string key) =>
        window.TryFindResource(key, window.ActualThemeVariant, out var value) ? value : null;

    private static Color BrushColor(Window window, string key) =>
        Assert.IsAssignableFrom<ISolidColorBrush>(Resource(window, key)).Color;

    /// <summary>Puts back how the system is read, and the theme the settings ask for.</summary>
    private static void Restore()
    {
        SystemPreferences.ReadHighContrast = () => null;
        SystemPreferences.Refresh();
        App.Theme.Apply(App.Store.Settings.Theme, App.Localizer.Language);
    }

    [Fact]
    public void The_messages_of_a_settings_change_are_heard()
    {
        Assert.True(SystemPreferences.Announces(0x001A)); // WM_SETTINGCHANGE
        Assert.True(SystemPreferences.Announces(0x0015)); // WM_SYSCOLORCHANGE
        Assert.True(SystemPreferences.Announces(0x031A)); // WM_THEMECHANGED
        Assert.False(SystemPreferences.Announces(0x0100)); // WM_KEYDOWN
    }

    [Fact]
    public Task Animation_effects_turned_off_in_the_system_reach_the_open_window() => Ui.Run(() =>
    {
        var window = Ui.MainWindow();
        var systemReduces = false;
        try
        {
            Motion.Configure(null, () => systemReduces);
            Assert.DoesNotContain("reduced-motion", window.Classes);

            // What the window hears when the user turns animation effects off, then on again.
            systemReduces = true;
            SystemPreferences.Refresh();
            Assert.Contains("reduced-motion", window.Classes);
            Assert.False(Motion.Enabled);

            systemReduces = false;
            SystemPreferences.Refresh();
            Assert.DoesNotContain("reduced-motion", window.Classes);

            // A choice made in the app wins over the system's.
            Motion.Configure(false, () => systemReduces);
            systemReduces = true;
            SystemPreferences.Refresh();
            Assert.True(Motion.Enabled);
        }
        finally
        {
            Motion.Configure(App.Store.Settings.Theme.ReduceMotion, App.Theme.SystemPrefersReducedMotion);
            window.Close();
        }
    });

    [Fact]
    public Task High_contrast_paints_the_system_colours_and_turning_it_off_brings_the_theme_back() => Ui.Run(() =>
    {
        var window = Ui.MainWindow();
        var page = BrushColor(window, "PageBrush");
        var accent = BrushColor(window, "AccentBrush");
        var savedAccent = App.Store.Settings.Theme.Accent;
        var changes = 0;
        void Count(object? s, EventArgs e) => changes++;
        SystemPreferences.HighContrastChanged += Count;
        try
        {
            SystemPreferences.ReadHighContrast = () => Black;
            SystemPreferences.Refresh();
            SystemPreferences.Refresh(); // the same colours again: no second change
            Assert.Equal(1, changes);
            App.Theme.Apply(App.Store.Settings.Theme, App.Localizer.Language); // what App does on the change
            Ui.Settle();

            Assert.Equal(Colors.Black, BrushColor(window, "PageBrush"));
            Assert.Equal(Colors.Black, BrushColor(window, "SurfaceBrush"));
            // Faint outlines and secondary text become the text colour; the accent is the system's highlight.
            Assert.Equal(Colors.White, BrushColor(window, "SubtleBorderBrush"));
            Assert.Equal(Colors.White, BrushColor(window, "TextSecondaryBrush"));
            Assert.Equal(Color.Parse("#1AEBFF"), BrushColor(window, "AccentBrush"));
            Assert.Equal(Colors.Black, BrushColor(window, "AccentButtonForeground"));
            // The surfaces lose their shadows: the outline is the boundary.
            Assert.Equal(0, Assert.IsType<BoxShadows>(Resource(window, "CardShadow")).Count);

            // The user's settings were not touched.
            Assert.Equal(savedAccent, App.Store.Settings.Theme.Accent);

            SystemPreferences.ReadHighContrast = () => null;
            SystemPreferences.Refresh();
            Assert.Equal(2, changes);
            App.Theme.Apply(App.Store.Settings.Theme, App.Localizer.Language);
            Ui.Settle();
            Assert.Equal(page, BrushColor(window, "PageBrush"));
            Assert.Equal(accent, BrushColor(window, "AccentBrush"));
        }
        finally
        {
            SystemPreferences.HighContrastChanged -= Count;
            Restore();
            window.Close();
        }
    });

    [Fact]
    public Task High_contrast_covers_Material_You_too() => Ui.Run(() =>
    {
        var window = Ui.MainWindow();
        var theme = App.Store.Settings.Theme;
        var style = theme.Style;
        try
        {
            theme.Style = Settings.ThemeStyle.MaterialYou;
            SystemPreferences.ReadHighContrast = () => Black;
            SystemPreferences.Refresh();
            App.Theme.Apply(theme, App.Localizer.Language);
            Ui.Settle();
            Assert.Equal(Colors.Black, BrushColor(window, "PageBrush"));
            Assert.Equal(Color.Parse("#1AEBFF"), BrushColor(window, "AccentBrush"));
        }
        finally
        {
            theme.Style = style;
            Restore();
            window.Close();
        }
    });
}
