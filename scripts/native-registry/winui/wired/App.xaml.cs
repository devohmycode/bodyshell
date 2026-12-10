using Microsoft.UI.Xaml;
using NativeApp.Services;

namespace NativeApp;

/// <summary>The app, wired to the base item as its docs say: the accent of Windows, the texts in French.</summary>
public partial class App : Application
{
    private Window? _window;

    public App()
    {
        Localizer.Current.SetLanguage("fr-FR");
        InitializeComponent();
        // A run with NATIVE_APP_SMOKE set says what went wrong in that file and ends with an error code.
        UnhandledException += (_, e) =>
        {
            MainPage.Report(e.Exception.ToString());
            Environment.Exit(1);
        };
    }

    protected override void OnLaunched(LaunchActivatedEventArgs args)
    {
        AccentService.Apply(null);
        _window = new Window { Title = "native_app", Content = new MainPage() };
        _window.Activate();
    }
}
