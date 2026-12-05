using Bodyshell.Services;
using Bodyshell.Settings;
using Microsoft.UI.Xaml;

namespace Bodyshell;

public partial class App : Application
{
    /// <summary>The user's settings, read at start and saved on every change.</summary>
    public static SettingsStore Store { get; } = new();

    /// <summary>The app's only window.</summary>
    public static MainWindow? Window { get; private set; }

    public App()
    {
        // The language is set before XAML starts, so that WinUI's own texts follow it too.
        Store.Load();
        Localizer.Current.SetLanguage(Store.Settings.Language);
        InitializeComponent();
        Store.SettingsChanged += (_, _) => Localizer.Current.SetLanguage(Store.Settings.Language);
    }

    protected override void OnLaunched(LaunchActivatedEventArgs args)
    {
        // The accent colours are set before any control reads them.
        ThemeService.ApplyAccent(Store.Settings.Theme.Accent);
        Window = new MainWindow();
        Window.Activate();
    }
}
