using Bodyshell.Localization;
using Bodyshell.Platform;
using Bodyshell.Settings;
using Bodyshell.Shell;
using Terminal.Gui.App;
using Terminal.Gui.Drivers;

namespace Bodyshell;

/// <summary>The entry point: the environment and the settings are read, the terminal is taken, the shell runs, the terminal is given back.</summary>
public static class Program
{
    public static int Main()
    {
        TerminalEnv env = TerminalEnv.Detect();
        if (!Driver.IsAttachedToTerminal(out _, out _))
        {
            // Run from a script or with its input and output redirected: there is no screen to draw on.
            I18n.Current = env.Language;
            Console.Error.WriteLine(I18n.T("shell.no-terminal", ("app", AppInfo.AppName)));
            return 1;
        }

        string? file = SettingsStore.FilePath();
        AppSettings settings = file is null ? new AppSettings() : SettingsStore.Load(file);
        return Run(Application.Create(), () => new AppShell(settings, file, env));
    }

    /// <summary>
    /// Runs the shell until it quits. Whatever happens, leaving gives the terminal back as it was (main screen, cursor,
    /// line mode, colours): on q, on Ctrl+C, and after an exception, which is then shown on a terminal that works.
    /// </summary>
    /// <param name="driver">Terminal.Gui's driver; null for the one of the system.</param>
    public static int Run(IApplication app, Func<AppShell> shell, string? driver = null)
    {
        // An exception on another thread ends the process without unwinding this one: the terminal is given back first.
        void GiveBack(object sender, UnhandledExceptionEventArgs e) => app.Dispose();

        AppDomain.CurrentDomain.UnhandledException += GiveBack;
        try
        {
            app.Init(driver);
            using AppShell top = shell();
            app.Run(top);
            return 0;
        }
        finally
        {
            AppDomain.CurrentDomain.UnhandledException -= GiveBack;
            app.Dispose();
        }
    }
}
