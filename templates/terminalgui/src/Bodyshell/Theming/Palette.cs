using System.Text.Json;
using Bodyshell.Platform;
using Terminal.Gui.Drawing;

namespace Bodyshell.Theming;

/// <summary>
/// The nine colours of a theme, named as in every terminal template of create-bodyshell.
/// <para>
/// <see cref="Light"/> and <see cref="Dark"/> hold the 24-bit values of <c>Theming/light.json</c> and
/// <c>Theming/dark.json</c> (<c>docs/tokens.md</c> lists them with the pairs that must stay readable).
/// <see cref="Ansi16"/> is the fallback for a terminal without 24-bit colours: its own background and text, and named
/// colours for the rest. <see cref="None"/> is what <c>NO_COLOR</c> leaves.
/// </para>
/// </summary>
public sealed record Palette(
    Color Background,
    Color Surface,
    Color Text,
    Color TextMuted,
    Color Accent,
    Color Success,
    Color Warning,
    Color Danger,
    Color Border)
{
    /// <summary>The light theme, in 24-bit colours.</summary>
    public static Palette Light { get; } = Read("light");

    /// <summary>The dark theme, in 24-bit colours.</summary>
    public static Palette Dark { get; } = Read("dark");

    /// <summary>Both themes in the 16 colours of the terminal: its own background and text, so that they always contrast.</summary>
    public static Palette Ansi16 { get; } = new(
        Background: Color.None,
        Surface: Color.None,
        Text: Color.None,
        TextMuted: new Color(ColorName16.DarkGray),
        Accent: new Color(ColorName16.Cyan),
        Success: new Color(ColorName16.Green),
        Warning: new Color(ColorName16.Yellow),
        Danger: new Color(ColorName16.Red),
        Border: new Color(ColorName16.DarkGray));

    /// <summary>No colour (<c>NO_COLOR</c>): the terminal's own background and text everywhere.</summary>
    public static Palette None { get; } = new(
        Color.None, Color.None, Color.None, Color.None, Color.None, Color.None, Color.None, Color.None, Color.None);

    /// <summary>
    /// The palette of a theme for a colour depth. Terminal.Gui writes 24-bit colours or the 16 colours of the terminal
    /// and nothing between, so a 256-colour terminal gets the 16 colours.
    /// </summary>
    public static Palette For(bool dark, ColorDepth depth) => depth switch
    {
        ColorDepth.TrueColor => dark ? Dark : Light,
        ColorDepth.NoColor => None,
        _ => Ansi16,
    };

    // The "colors" group of a palette file: "background": "#f4f5f7"…
    private static Palette Read(string theme)
    {
        string name = $"Theming/{theme}.json";
        using Stream stream = typeof(Palette).Assembly.GetManifestResourceStream(name)
            ?? throw new InvalidOperationException($"The palette {name} is not in the app.");
        using JsonDocument document = JsonDocument.Parse(stream);
        JsonElement colors = document.RootElement.GetProperty("colors");

        Color Named(string token) => new(colors.GetProperty(token).GetString() ?? throw new InvalidOperationException($"{name}: {token} has no value."));

        return new Palette(
            Named("background"),
            Named("surface"),
            Named("text"),
            Named("text-muted"),
            Named("accent"),
            Named("success"),
            Named("warning"),
            Named("danger"),
            Named("border"));
    }
}
