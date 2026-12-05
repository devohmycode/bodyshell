using Tomlyn;
using Tomlyn.Model;

namespace Bodyshell.Settings;

/// <summary>Light or dark colours.</summary>
public enum ThemeChoice
{
    /// <summary>The terminal's own background, where it can be told; else dark.</summary>
    System,
    Dark,
    Light,
}

/// <summary>The language of the interface.</summary>
public enum LanguageChoice
{
    /// <summary>The system's (<c>LC_ALL</c>, <c>LC_MESSAGES</c>, <c>LANG</c>, the user's language on Windows), English when it is not French.</summary>
    System,
    English,
    French,
}

/// <summary>The characters boxes, checks and pointers are drawn with.</summary>
public enum SymbolsChoice
{
    Unicode,
    Ascii,
}

/// <summary>
/// The user's settings, kept in <c>settings.toml</c> (see <see cref="SettingsStore"/>). To add one: a property here
/// with its default, its line in <see cref="FromToml"/> and in <see cref="ToToml"/>, and a control on the Appearance
/// page that changes it through <c>AppShell.Change</c>.
/// </summary>
public sealed record AppSettings
{
    public ThemeChoice Theme { get; init; } = ThemeChoice.System;

    public LanguageChoice Language { get; init; } = LanguageChoice.System;

    public SymbolsChoice Symbols { get; init; } = SymbolsChoice.Unicode;

    /// <summary>Whether the navigation pane is unfolded (Ctrl+B).</summary>
    public bool Pane { get; init; } = true;

    /// <summary>
    /// The defaults of the Appearance page's "Restore the defaults": the theme and the symbols; the language and the
    /// pane stay as they are.
    /// </summary>
    public AppSettings Restored() => this with { Theme = ThemeChoice.System, Symbols = SymbolsChoice.Unicode };

    /// <summary>The settings a file holds: each value the app knows, the default for the others.</summary>
    public static AppSettings FromToml(string text)
    {
        AppSettings defaults = new();
        TomlTable? table;
        try
        {
            if (!TomlSerializer.TryDeserialize(text, out table) || table is null)
            {
                return defaults;
            }
        }
        catch (TomlException)
        {
            return defaults;
        }

        string? Text(string key) => table.TryGetValue(key, out object? value) ? value as string : null;

        return new AppSettings
        {
            Theme = Text("theme") switch
            {
                "system" => ThemeChoice.System,
                "dark" => ThemeChoice.Dark,
                "light" => ThemeChoice.Light,
                _ => defaults.Theme,
            },
            Language = Text("language") switch
            {
                "system" => LanguageChoice.System,
                "en" => LanguageChoice.English,
                "fr" => LanguageChoice.French,
                _ => defaults.Language,
            },
            Symbols = Text("symbols") switch
            {
                "unicode" => SymbolsChoice.Unicode,
                "ascii" => SymbolsChoice.Ascii,
                _ => defaults.Symbols,
            },
            Pane = table.TryGetValue("pane", out object? pane) && pane is bool unfolded ? unfolded : defaults.Pane,
        };
    }

    /// <summary>The file's text, with the values each key takes.</summary>
    public string ToToml()
    {
        string theme = Theme switch
        {
            ThemeChoice.Dark => "dark",
            ThemeChoice.Light => "light",
            _ => "system",
        };
        string language = Language switch
        {
            LanguageChoice.English => "en",
            LanguageChoice.French => "fr",
            _ => "system",
        };
        string symbols = Symbols == SymbolsChoice.Ascii ? "ascii" : "unicode";
        string pane = Pane ? "true" : "false";
        return string.Join(
            '\n',
            $"theme = \"{theme}\"".PadRight(22) + "# system, dark, light",
            $"language = \"{language}\"".PadRight(22) + "# system, en, fr",
            $"symbols = \"{symbols}\"".PadRight(22) + "# unicode, ascii",
            $"pane = {pane}".PadRight(22) + "# whether the navigation pane is unfolded",
            string.Empty);
    }
}
