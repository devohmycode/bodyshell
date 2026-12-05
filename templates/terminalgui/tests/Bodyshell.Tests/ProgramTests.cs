using Bodyshell.Platform;
using Bodyshell.Settings;
using Bodyshell.Shell;
using Terminal.Gui.App;
using Terminal.Gui.Drivers;
using Terminal.Gui.Time;

namespace Bodyshell.Tests;

/// <summary>Starting and leaving: the terminal is given back on q and after an exception.</summary>
public class ProgramTests
{
    // Terminal.Gui reads this variable: no real terminal is looked for, whatever runs the tests.
    static ProgramTests() => Environment.SetEnvironmentVariable("DisableRealDriverIO", "1");

    private static AppShell NewShell() => new(new AppSettings(), settingsFile: null, TerminalEnv.Plain);

    [Fact]
    public void The_app_runs_until_it_is_asked_to_quit_then_gives_the_terminal_back()
    {
        IApplication app = Application.Create(new VirtualTimeProvider());
        AppShell? shell = null;
        int turns = 0;
        // the loop turns for real here: the shell is asked to quit at its third turn
        app.Iteration += (_, _) =>
        {
            if (++turns == 3)
            {
                shell?.Quit();
            }
        };

        int code = Program.Run(app, () => shell = NewShell(), DriverRegistry.Names.ANSI);

        Assert.Equal(0, code);
        Assert.Equal(3, turns);
        Assert.True(shell!.Quitting);
        Assert.False(app.Initialized, "the app let the terminal go");
    }

    [Fact]
    public void An_exception_in_the_interface_gives_the_terminal_back_before_it_comes_out()
    {
        IApplication app = Application.Create(new VirtualTimeProvider());
        app.Iteration += (_, _) => throw new InvalidOperationException("a crash in the interface");

        InvalidOperationException crash = Assert.Throws<InvalidOperationException>(() => Program.Run(app, NewShell, DriverRegistry.Names.ANSI));

        Assert.Equal("a crash in the interface", crash.Message);
        Assert.False(app.Initialized, "the app let the terminal go");
    }

    [Fact]
    public void Without_a_terminal_the_app_says_so_and_does_not_start()
    {
        // the tests have no terminal: the variable above tells Terminal.Gui so, as a redirected run would
        TextWriter before = Console.Error;
        using StringWriter said = new();
        Console.SetError(said);
        try
        {
            Assert.Equal(1, Program.Main());
        }
        finally
        {
            Console.SetError(before);
        }

        // in English or in French, by the language of the system
        Assert.Contains(AppInfo.AppName, said.ToString());
        Assert.Contains("terminal", said.ToString());
    }

    [Fact]
    public void An_exception_while_the_shell_is_built_gives_the_terminal_back_too()
    {
        IApplication app = Application.Create(new VirtualTimeProvider());

        Assert.Throws<NotSupportedException>(() => Program.Run(app, () => throw new NotSupportedException("no shell"), DriverRegistry.Names.ANSI));

        Assert.False(app.Initialized);
    }
}
