// Entry point: builds the Avalonia app with the template's font collections.

using Avalonia;
using Bodyshell.Services;

namespace Bodyshell;

internal static class Program
{
    [STAThread]
    public static int Main(string[] args) => BuildAvaloniaApp().StartWithClassicDesktopLifetime(args);

    // Also used by the XAML previewer.
    public static AppBuilder BuildAvaloniaApp() =>
        AppBuilder.Configure<App>()
            .UsePlatformDetect()
            .ConfigureFonts(fonts =>
            {
                fonts.AddFontCollection(new AppFontCollection());
                fonts.AddFontCollection(new SystemUiFontCollection());
            })
            .LogToTrace();
}
