// The user's settings, saved as settings.json (see SettingsStore). Add your own sections next to Theme.

using System.Text.Json.Serialization;

namespace Bodyshell.Settings;

public sealed class AppSettings
{
    /// <summary>Interface language: a code from Localizer.Languages, or "auto" for the language of Windows.</summary>
    public string Language { get; set; } = Services.Localizer.SystemLanguage;

    /// <summary>Appearance: light or dark, accent colour, window material.</summary>
    public ThemeSettings Theme { get; set; } = new();

    /// <summary>Whether the navigation pane is folded to its icons.</summary>
    public bool NavCollapsed { get; set; }
}

public enum ThemeMode
{
    System,
    Light,
    Dark,
}

/// <summary>What fills the window behind the pages.</summary>
public enum Backdrop
{
    /// <summary>Mica: the desktop wallpaper, blurred and tinted (Windows 11).</summary>
    Mica,

    /// <summary>Mica Alt: a stronger tint of the wallpaper, for tabbed windows (Windows 11).</summary>
    MicaAlt,

    /// <summary>Acrylic: what lies behind the window, blurred (Windows 10 and 11).</summary>
    Acrylic,

    /// <summary>A plain background in the theme's colour.</summary>
    Solid,
}

public sealed class ThemeSettings
{
    public ThemeMode Mode { get; set; } = ThemeMode.System;

    /// <summary>Accent colour as #RRGGBB, or null to follow the accent colour of Windows.</summary>
    public string? Accent { get; set; }

    public Backdrop Backdrop { get; set; } = Backdrop.Mica;
}

/// <summary>Source-generated JSON (trimming and Native AOT friendly).</summary>
[JsonSourceGenerationOptions(WriteIndented = true, PropertyNamingPolicy = JsonKnownNamingPolicy.CamelCase,
    UseStringEnumConverter = true, ReadCommentHandling = System.Text.Json.JsonCommentHandling.Skip, AllowTrailingCommas = true)]
[JsonSerializable(typeof(AppSettings))]
internal sealed partial class AppJsonContext : JsonSerializerContext;
