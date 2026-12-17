// Application start-up: loads the settings, applies the theme and the language, opens the main window.

using Avalonia;
using Avalonia.Controls.ApplicationLifetimes;
using Avalonia.Markup.Xaml;
using Bodyshell.Services;
using Bodyshell.Settings;
using Bodyshell.ViewModels;
using Bodyshell.Views;

namespace Bodyshell;

public partial class App : Application
{
    /// <summary>The user's settings (settings.json in the data folder).</summary>
    public static SettingsStore Store { get; private set; } = new();

    /// <summary>Runtime theming: accent, softness, style, light/dark.</summary>
    public static ThemeService Theme { get; } = new();

    /// <summary>The UI strings of the current language, published as DynamicResource keys.</summary>
    public static Localizer Localizer { get; } = new();

    public override void Initialize()
    {
        AvaloniaXamlLoader.Load(this);
        // The Menu key and Shift+F10 open a control's context menu (Controls/ContextMenuKeys.cs).
        Controls.ContextMenuKeys.Register();
    }

    public override void OnFrameworkInitializationCompleted()
    {
        if (ApplicationLifetime is IClassicDesktopStyleApplicationLifetime desktop)
        {
            Store.Load();
            Localizer.Attach(this);
            SystemPreferences.Load();
            ApplySettings();
            Store.SettingsChanged += (_, _) => ApplySettings();
            // High contrast turned on or off in the system while the app runs: the colours follow at once.
            SystemPreferences.HighContrastChanged += (_, _) => ApplySettings();
            // The window zoom saves itself (Ctrl + wheel in any window), without re-applying the theme.
            UiZoom.Configure(Store.Settings.UiScale, Store.SaveUiScale);
            // "System" mode: the pastel presets and Material You follow the OS switching between light and dark.
            ActualThemeVariantChanged += (_, _) => ThemeVariantSwitched?.Invoke(this, EventArgs.Empty);

            desktop.MainWindow = new MainWindow { DataContext = new MainWindowViewModel(Store, Localizer) };
        }
        base.OnFrameworkInitializationCompleted();
    }

    /// <summary>Raised when the effective light/dark variant changes (the OS switched while Mode is System).</summary>
    public static event EventHandler? ThemeVariantSwitched;

    /// <summary>Applies everything that follows the settings: language, theme, custom colours.</summary>
    private static void ApplySettings()
    {
        var settings = Store.Settings;
        Localizer.SetLanguage(settings.Language);
        Theme.Apply(settings.Theme, Localizer.Language, CustomTheme.Load(Store.Directory));
    }
}
