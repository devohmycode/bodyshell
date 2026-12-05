using System.Globalization;
using Bodyshell.Localization;

namespace Bodyshell.Platform;

/// <summary>How many colours the terminal shows.</summary>
public enum ColorDepth
{
    /// <summary>24-bit colours: <c>COLORTERM</c> is <c>truecolor</c> or <c>24bit</c>, or <c>WT_SESSION</c> is set.</summary>
    TrueColor,

    /// <summary>The 256 colours of xterm: <c>TERM</c> holds <c>256</c>.</summary>
    Ansi256,

    /// <summary>The 16 colours of the terminal, which keeps its own background and text.</summary>
    Ansi16,

    /// <summary><c>NO_COLOR</c> is set: no colour at all.</summary>
    NoColor,
}

/// <summary>
/// What the terminal can show and what the system says, read once at start-up from the environment: the colour
/// depth, whether symbols must be ASCII, the system's language, and whether the terminal's background is dark.
/// </summary>
public sealed record TerminalEnv
{
    public ColorDepth Depth { get; init; } = ColorDepth.Ansi16;

    /// <summary>The variable the colour depth comes from (<c>COLORTERM</c>, <c>WT_SESSION</c>, <c>TERM</c>, <c>NO_COLOR</c>), if any.</summary>
    public string? DepthFrom { get; init; }

    /// <summary>ASCII symbols are asked for by the app's variable or by a locale that is not UTF-8, whatever the setting.</summary>
    public bool AsciiForced { get; init; }

    /// <summary>The system's language: French when the locale starts with <c>fr</c>, else English.</summary>
    public Language Language { get; init; } = Language.English;

    /// <summary>Whether <c>COLORFGBG</c> says the terminal's background is dark; null where the terminal does not set it.</summary>
    public bool? DarkBackground { get; init; }

    /// <summary>The terminal's name, where it gives one (<c>TERM_PROGRAM</c>, Windows Terminal, <c>TERM</c>).</summary>
    public string? Terminal { get; init; }

    /// <summary>A truecolor, Unicode, English terminal with a dark background: what the rendering tests draw on.</summary>
    public static TerminalEnv Plain { get; } = new() { Depth = ColorDepth.TrueColor, DepthFrom = "COLORTERM", DarkBackground = true };

    /// <summary>The environment of this process.</summary>
    public static TerminalEnv Detect() =>
        FromVariables(Environment.GetEnvironmentVariable, OperatingSystem.IsWindows(), CultureInfo.CurrentUICulture.Name);

    /// <summary>
    /// The environment that <paramref name="variable"/> describes; <paramref name="windows"/> and
    /// <paramref name="osLanguage"/> (the user's language on Windows, which sets no <c>LANG</c>) stand for the system.
    /// Pure, for the tests.
    /// </summary>
    public static TerminalEnv FromVariables(Func<string, string?> variable, bool windows, string? osLanguage)
    {
        string? Set(string name) => variable(name) is { Length: > 0 } value ? value : null;

        (ColorDepth depth, string? from) = (ColorDepth.Ansi16, null);
        if (variable("NO_COLOR") is not null)
        {
            (depth, from) = (ColorDepth.NoColor, "NO_COLOR");
        }
        else if (Set("COLORTERM")?.ToLowerInvariant() is "truecolor" or "24bit")
        {
            (depth, from) = (ColorDepth.TrueColor, "COLORTERM");
        }
        else if (Set("WT_SESSION") is not null)
        {
            // Windows Terminal draws 24-bit colours but sets neither COLORTERM nor TERM.
            (depth, from) = (ColorDepth.TrueColor, "WT_SESSION");
        }
        else if (Set("TERM")?.Contains("256", StringComparison.Ordinal) == true)
        {
            (depth, from) = (ColorDepth.Ansi256, "TERM");
        }

        // The console of Windows takes Unicode whatever the code page; elsewhere the locale says.
        string? charset = Set("LC_ALL") ?? Set("LC_CTYPE") ?? Set("LANG");
        bool utf8 = windows
            || charset is null
            || charset.Contains("utf-8", StringComparison.OrdinalIgnoreCase)
            || charset.Contains("utf8", StringComparison.OrdinalIgnoreCase);
        bool asciiForced = Set(AppInfo.AsciiVariable) is { } ascii && ascii != "0" || !utf8;

        string? locale = Set("LC_ALL") ?? Set("LC_MESSAGES") ?? Set("LANG") ?? (windows ? osLanguage : null);

        // COLORFGBG is "foreground;background" (or "fg;default;bg"): colours 7 and 9 to 15 are light backgrounds.
        bool? dark = null;
        if (Set("COLORFGBG") is { } fgbg && int.TryParse(fgbg.Split(';')[^1].Trim(), NumberStyles.None, CultureInfo.InvariantCulture, out int background))
        {
            dark = !(background == 7 || background is >= 9 and <= 15);
        }

        string? terminal = Set("TERM_PROGRAM") ?? (Set("WT_SESSION") is null ? null : "Windows Terminal") ?? Set("TERM");

        return new TerminalEnv
        {
            Depth = depth,
            DepthFrom = from,
            AsciiForced = asciiForced,
            Language = I18n.FromLocale(locale),
            DarkBackground = dark,
            Terminal = terminal,
        };
    }
}
