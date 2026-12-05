// The user's settings, saved as settings.json (see SettingsStore). Add your own sections next to Theme.

using System.Text.Json.Serialization;

namespace Bodyshell.Settings;

public sealed class AppSettings
{
    /// <summary>UI language: a code from Localizer.Languages, or "auto" for the OS language.</summary>
    public string Language { get; set; } = Services.Localizer.SystemLanguage;

    /// <summary>Appearance: style, light/dark, accent, softness, motion, font.</summary>
    public ThemeSettings Theme { get; set; } = new();

    /// <summary>Window zoom (UiZoom): 1 = 100 %.</summary>
    public double UiScale { get; set; } = 1;

    /// <summary>Whether the navigation pane is folded to its icons.</summary>
    public bool NavCollapsed { get; set; }
}

public enum ThemeStyle
{
    /// <summary>Rounded, calm surfaces with one accent colour.</summary>
    Soft,

    /// <summary>Tonal palettes generated from the accent (Material 3).</summary>
    MaterialYou,
}

public enum ThemeMode
{
    System,
    Light,
    Dark,
}

public sealed class ThemeSettings
{
    public ThemeStyle Style { get; set; } = ThemeStyle.Soft;

    public ThemeMode Mode { get; set; } = ThemeMode.System;

    /// <summary>Accent colour as #RRGGBB.</summary>
    public string Accent { get; set; } = "#7F77DD";

    /// <summary>Key of the coordinated light/dark preset in use (ThemeService.Presets), or null for a plain accent.</summary>
    public string? PresetKey { get; set; }

    /// <summary>"Softness": the corner radius every control derives its own from (0 to 28).</summary>
    public double CornerRadius { get; set; } = 16;

    /// <summary>Fewer animations. Null follows the operating system.</summary>
    public bool? ReduceMotion { get; set; }

    /// <summary>The system's UI font instead of the embedded Noto Sans.</summary>
    public bool UseSystemFont { get; set; }
}

/// <summary>Source-generated JSON (trimming and Native AOT friendly).</summary>
[JsonSourceGenerationOptions(WriteIndented = true, PropertyNamingPolicy = JsonKnownNamingPolicy.CamelCase,
    UseStringEnumConverter = true, ReadCommentHandling = System.Text.Json.JsonCommentHandling.Skip, AllowTrailingCommas = true)]
[JsonSerializable(typeof(AppSettings))]
[JsonSerializable(typeof(CustomTheme))]
[JsonSerializable(typeof(Dictionary<string, string>))]
internal sealed partial class AppJsonContext : JsonSerializerContext;
