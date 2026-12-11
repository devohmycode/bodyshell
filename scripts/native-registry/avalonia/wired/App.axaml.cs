using Avalonia;
using Avalonia.Controls.ApplicationLifetimes;
using Avalonia.Markup.Xaml;
using NativeApp.Services;

namespace NativeApp;

public partial class App : Application
{
    /// <summary>The texts of the language in use, as {DynamicResource some.key}.</summary>
    public static Localizer Localizer { get; } = new();

    public override void Initialize() => AvaloniaXamlLoader.Load(this);

    // The texts attached before the main window is made, as the base item's docs say.
    public override void OnFrameworkInitializationCompleted()
    {
        Localizer.Attach(this);
        Localizer.SetLanguage("auto");
        if (ApplicationLifetime is IClassicDesktopStyleApplicationLifetime desktop)
            desktop.MainWindow = new MainWindow();
        base.OnFrameworkInitializationCompleted();
    }
}
