// The tests run the app's interface on Avalonia's headless platform: no window on screen, keys and the pointer sent
// to a window by the test (Avalonia.Headless). Each [AvaloniaFact] runs on the app's UI thread.

using System.Runtime.CompilerServices;
using Avalonia;
using Avalonia.Headless;
using Bodyshell.Tests;
using Xunit.Sdk;
using Xunit.v3;

[assembly: AvaloniaTestApplication(typeof(TestApp))]
// One App for the whole run, as in the app: its services (App.Theme, App.Localizer) are static.
[assembly: AvaloniaTestIsolation(AvaloniaTestIsolationLevel.PerAssembly)]
// One UI thread for the whole run, so the tests take turns.
[assembly: Parallelization(Mode = ParallelMode.None)]

namespace Bodyshell.Tests;

public static class TestApp
{
    /// <summary>The app's settings go to a folder of their own, never to the user's.</summary>
    [ModuleInitializer]
    internal static void UseTestDataFolder() =>
        Environment.SetEnvironmentVariable("BODYSHELL_DATA_DIR",
            Path.Combine(Path.GetTempPath(), "bodyshell-tests-" + Environment.ProcessId));

    public static AppBuilder BuildAvaloniaApp() =>
        AppBuilder.Configure<App>().UseHeadless(new AvaloniaHeadlessPlatformOptions());
}
