using Bodyshell.Localization;
using Bodyshell.Platform;

namespace Bodyshell.Tests;

/// <summary>What the environment says about the terminal: colour depth, symbols, language, background.</summary>
public class TerminalEnvTests
{
    /// <summary>The environment these variables describe, on a system that is not Windows.</summary>
    private static TerminalEnv Env(params (string Name, string Value)[] variables) =>
        TerminalEnv.FromVariables(Variables(variables), windows: false, osLanguage: null);

    private static Func<string, string?> Variables((string Name, string Value)[] variables)
    {
        Dictionary<string, string> set = variables.ToDictionary(variable => variable.Name, variable => variable.Value);
        return name => set.GetValueOrDefault(name);
    }

    [Fact]
    public void The_colour_depth_follows_no_color_colorterm_wt_session_then_term()
    {
        Assert.Equal(ColorDepth.TrueColor, Env(("COLORTERM", "truecolor"), ("TERM", "xterm-256color")).Depth);
        Assert.Equal(ColorDepth.TrueColor, Env(("COLORTERM", "24bit")).Depth);

        // Windows Terminal draws 24-bit colours but sets neither COLORTERM nor TERM
        TerminalEnv windowsTerminal = Env(("WT_SESSION", "5a1b"), ("TERM", "xterm-256color"));
        Assert.Equal((ColorDepth.TrueColor, "WT_SESSION"), (windowsTerminal.Depth, windowsTerminal.DepthFrom));
        Assert.Equal("COLORTERM", Env(("COLORTERM", "truecolor"), ("WT_SESSION", "5a1b")).DepthFrom);
        Assert.Equal(ColorDepth.Ansi16, Env(("WT_SESSION", string.Empty)).Depth);

        TerminalEnv indexed = Env(("TERM", "xterm-256color"));
        Assert.Equal((ColorDepth.Ansi256, "TERM"), (indexed.Depth, indexed.DepthFrom));
        Assert.Equal(ColorDepth.Ansi16, Env(("TERM", "xterm")).Depth);
        Assert.Equal(ColorDepth.Ansi16, Env().Depth);
        Assert.Null(Env().DepthFrom);

        // NO_COLOR, whatever its value, turns every colour off
        TerminalEnv none = Env(("NO_COLOR", string.Empty), ("COLORTERM", "truecolor"));
        Assert.Equal((ColorDepth.NoColor, "NO_COLOR"), (none.Depth, none.DepthFrom));
    }

    [Fact]
    public void Ascii_comes_from_the_variable_or_a_locale_without_utf8()
    {
        Assert.False(Env(("LANG", "en_US.UTF-8")).AsciiForced);
        Assert.False(Env().AsciiForced);
        Assert.True(Env((AppInfo.AsciiVariable, "1"), ("LANG", "en_US.UTF-8")).AsciiForced);
        Assert.False(Env((AppInfo.AsciiVariable, "0")).AsciiForced);
        Assert.True(Env(("LANG", "C")).AsciiForced);
        Assert.True(Env(("LC_ALL", "POSIX"), ("LANG", "en_US.UTF-8")).AsciiForced);
        Assert.False(Env(("LANG", "fr_FR.utf8")).AsciiForced);

        // the console of Windows takes Unicode
        Assert.False(TerminalEnv.FromVariables(Variables([("LANG", "C")]), windows: true, osLanguage: null).AsciiForced);
    }

    [Fact]
    public void The_system_language_reads_lc_all_lc_messages_then_lang_then_windows()
    {
        Assert.Equal(Language.French, Env(("LANG", "fr_FR.UTF-8")).Language);
        Assert.Equal(Language.English, Env(("LC_MESSAGES", "en_US.UTF-8"), ("LANG", "fr_FR.UTF-8")).Language);
        Assert.Equal(Language.French, Env(("LC_ALL", "fr_CA.UTF-8"), ("LC_MESSAGES", "en_US.UTF-8")).Language);
        // English when the language is not French
        Assert.Equal(Language.English, Env(("LANG", "de_DE.UTF-8")).Language);
        Assert.Equal(Language.English, Env().Language);

        // Windows sets no LANG: the user's language there
        Assert.Equal(Language.French, TerminalEnv.FromVariables(_ => null, windows: true, osLanguage: "fr-FR").Language);
        Assert.Equal(Language.English, TerminalEnv.FromVariables(_ => null, windows: false, osLanguage: "fr-FR").Language);
        Assert.Equal(Language.English, TerminalEnv.FromVariables(Variables([("LANG", "en_GB.UTF-8")]), windows: true, osLanguage: "fr-FR").Language);
    }

    [Fact]
    public void The_background_is_known_only_where_colorfgbg_says_it()
    {
        Assert.Null(Env().DarkBackground);
        Assert.True(Env(("COLORFGBG", "15;0")).DarkBackground);
        Assert.False(Env(("COLORFGBG", "0;15")).DarkBackground);
        Assert.False(Env(("COLORFGBG", "0;default;7")).DarkBackground);
        Assert.Null(Env(("COLORFGBG", "nonsense")).DarkBackground);
    }

    [Fact]
    public void The_terminal_gives_its_name_where_it_has_one()
    {
        Assert.Equal("WezTerm", Env(("TERM_PROGRAM", "WezTerm"), ("TERM", "xterm-256color")).Terminal);
        Assert.Equal("Windows Terminal", Env(("WT_SESSION", "5a1b")).Terminal);
        Assert.Equal("xterm-256color", Env(("TERM", "xterm-256color")).Terminal);
        Assert.Null(Env().Terminal);
    }

    [Fact]
    public void The_system_theme_follows_the_background_the_terminal_says_and_is_dark_otherwise()
    {
        using TestTerminal unknown = new(env: TerminalEnv.Plain with { DarkBackground = null });
        Assert.True(unknown.Shell.Dark);
        using TestTerminal light = new(env: TerminalEnv.Plain with { DarkBackground = false });
        Assert.False(light.Shell.Dark);
        Assert.EndsWith("light · English ", light.Screen()[0]);
    }
}
