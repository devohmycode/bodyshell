using Bodyshell.Platform;
using Bodyshell.Settings;
using Bodyshell.Shell;
using Terminal.Gui.App;

namespace Bodyshell.Tests;

/// <summary>The whole app on a simulated terminal: the shell, begun, ready for keys.</summary>
public sealed class TestTerminal : SimulatedTerminal
{
    private readonly SessionToken? _session;

    /// <param name="settings">The settings the app starts with; the defaults when null.</param>
    /// <param name="env">What the terminal can show; a truecolor, Unicode, English, dark terminal when null.</param>
    /// <param name="settingsFile">Where the app saves its settings; nowhere when null.</param>
    public TestTerminal(AppSettings? settings = null, TerminalEnv? env = null, int width = 80, int height = 24, string? settingsFile = null)
        : base(width, height)
    {
        Shell = new AppShell(settings ?? new AppSettings(), settingsFile, env ?? TerminalEnv.Plain);
        _session = App.Begin(Shell);
    }

    public AppShell Shell { get; }

    protected override void Close()
    {
        if (_session is not null && Shell.IsRunning)
        {
            App.End(_session);
        }

        Shell.Dispose();
    }
}
