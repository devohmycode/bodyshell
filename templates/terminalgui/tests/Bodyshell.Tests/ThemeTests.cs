using System.Reflection;
using System.Text;
using Bodyshell.Platform;
using Bodyshell.Theming;
using Terminal.Gui.Configuration;
using Terminal.Gui.Drawing;
using Attribute = Terminal.Gui.Drawing.Attribute;

namespace Bodyshell.Tests;

/// <summary>The palette, its fallbacks, and the symbols.</summary>
public class ThemeTests
{
    private static double Luminance(Color color)
    {
        static double Linear(byte value)
        {
            double v = value / 255.0;
            return v <= 0.04045 ? v / 12.92 : Math.Pow((v + 0.055) / 1.055, 2.4);
        }

        return (0.2126 * Linear(color.R)) + (0.7152 * Linear(color.G)) + (0.0722 * Linear(color.B));
    }

    /// <summary>The WCAG contrast of two colours.</summary>
    private static double Contrast(Color a, Color b)
    {
        double first = Luminance(a);
        double second = Luminance(b);
        return (Math.Max(first, second) + 0.05) / (Math.Min(first, second) + 0.05);
    }

    [Fact]
    public void The_palette_holds_the_nine_colours_of_every_terminal_template()
    {
        Assert.Equal(
            new Palette(
                new Color(0xf4, 0xf5, 0xf7),
                new Color(0xff, 0xff, 0xff),
                new Color(0x1f, 0x23, 0x29),
                new Color(0x5b, 0x63, 0x6e),
                new Color(0x2f, 0x6a, 0x85),
                new Color(0x1d, 0x73, 0x50),
                new Color(0x8a, 0x5a, 0x00),
                new Color(0xb0, 0x2e, 0x26),
                new Color(0xc9, 0xcd, 0xd4)),
            Palette.Light);
        Assert.Equal(
            new Palette(
                new Color(0x1c, 0x1f, 0x25),
                new Color(0x25, 0x29, 0x30),
                new Color(0xd5, 0xd7, 0xdb),
                new Color(0x9a, 0xa1, 0xab),
                new Color(0x79, 0xb4, 0xcf),
                new Color(0x5f, 0xc4, 0x9a),
                new Color(0xe2, 0xb5, 0x52),
                new Color(0xee, 0x80, 0x77),
                new Color(0x3b, 0x40, 0x49)),
            Palette.Dark);
    }

    [Fact]
    public void Every_text_stays_readable_on_what_it_stands_on()
    {
        foreach ((string theme, Palette p) in new[] { ("light", Palette.Light), ("dark", Palette.Dark) })
        {
            (string Pair, Color Text, Color On)[] pairs =
            [
                ("text on background", p.Text, p.Background),
                ("text on surface", p.Text, p.Surface),
                ("text-muted on background", p.TextMuted, p.Background),
                ("text-muted on surface", p.TextMuted, p.Surface),
                ("accent on background", p.Accent, p.Background),
                ("accent on surface", p.Accent, p.Surface),
                ("success on background", p.Success, p.Background),
                ("warning on background", p.Warning, p.Background),
                ("danger on background", p.Danger, p.Background),
                ("background on accent", p.Background, p.Accent),
            ];
            foreach ((string pair, Color text, Color on) in pairs)
            {
                double ratio = Contrast(text, on);
                Assert.True(ratio >= 4.5, $"{theme}: {pair} is {ratio:F2}:1, below 4.5:1");
            }
        }
    }

    [Fact]
    public void Each_depth_gets_its_own_colours()
    {
        Assert.Equal(new Color(0x79, 0xb4, 0xcf), Palette.For(dark: true, ColorDepth.TrueColor).Accent);
        Assert.Equal(new Color(0x2f, 0x6a, 0x85), Palette.For(dark: false, ColorDepth.TrueColor).Accent);

        // 16 colours: the terminal's own background and text, named colours for the rest, the same in both themes
        Palette sixteen = Palette.For(dark: false, ColorDepth.Ansi16);
        Assert.Equal(Palette.For(dark: true, ColorDepth.Ansi16), sixteen);
        Assert.Equal(Color.None, sixteen.Background);
        Assert.Equal(Color.None, sixteen.Surface);
        Assert.Equal(Color.None, sixteen.Text);
        Assert.Equal(AnsiColorCode.BRIGHT_BLACK, sixteen.TextMuted.GetAnsiColorCode());
        Assert.Equal(AnsiColorCode.CYAN, sixteen.Accent.GetAnsiColorCode());
        Assert.Equal(AnsiColorCode.GREEN, sixteen.Success.GetAnsiColorCode());
        Assert.Equal(AnsiColorCode.YELLOW, sixteen.Warning.GetAnsiColorCode());
        Assert.Equal(AnsiColorCode.RED, sixteen.Danger.GetAnsiColorCode());
        Assert.Equal(AnsiColorCode.BRIGHT_BLACK, sixteen.Border.GetAnsiColorCode());

        // Terminal.Gui writes 24-bit colours or the 16 of the terminal: a 256-colour terminal gets the 16
        Assert.Equal(sixteen, Palette.For(dark: true, ColorDepth.Ansi256));
        Assert.True(new Theme(dark: true, ColorDepth.Ansi256, ascii: false).Force16Colors);
        Assert.False(new Theme(dark: true, ColorDepth.TrueColor, ascii: false).Force16Colors);

        Assert.Equal(Palette.None, Palette.For(dark: true, ColorDepth.NoColor));
    }

    [Fact]
    public void The_selected_row_is_background_on_accent_and_in_reverse_video_without_24_bit_colours()
    {
        Theme rich = new(dark: true, ColorDepth.TrueColor, ascii: false);
        Assert.Equal(new Attribute(Palette.Dark.Background, Palette.Dark.Accent), rich.Page.Selected(true));
        // the selected row of a list without the focus stands on the surface
        Assert.Equal(new Attribute(Palette.Dark.Text, Palette.Dark.Surface), rich.Page.Selected(false));
        Assert.Equal(rich.Page.Selected(true), rich.Page.Scheme.Focus);
        Assert.Equal(rich.Page.Selected(false), rich.Page.Scheme.Active);

        foreach (ColorDepth depth in new[] { ColorDepth.Ansi16, ColorDepth.Ansi256, ColorDepth.NoColor })
        {
            Theme plain = new(dark: true, depth, ascii: false);
            Assert.Equal(new Attribute(Color.None, Color.None, TextStyle.Reverse), plain.Page.Selected(true));
            Assert.Equal(new Attribute(Color.None, Color.None, TextStyle.Bold), plain.Page.Selected(false));
        }
    }

    [Fact]
    public void Without_colours_emphasis_uses_bold_underline_and_reverse_video()
    {
        Theme theme = new(dark: true, ColorDepth.NoColor, ascii: false);
        Theme.Ground ground = theme.Page;
        Assert.True(ground.Focus.Style.HasFlag(TextStyle.Bold | TextStyle.Underline));
        Assert.Equal(TextStyle.Bold, ground.Accent.Style);
        Assert.Equal(TextStyle.Bold, ground.Border(true).Style);
        Assert.True(ground.Field.Style.HasFlag(TextStyle.Underline), "a text field is underlined where no colour shows it");
        foreach (Attribute attribute in new[] { ground.Text, ground.Muted, ground.Accent, ground.Success, ground.Warning, ground.Danger, ground.Focus, ground.Border(false), ground.Border(true), ground.Field, ground.Meter })
        {
            Assert.Equal(Color.None, attribute.Foreground);
            Assert.Equal(Color.None, attribute.Background);
        }
    }

    [Fact]
    public void The_ascii_set_holds_only_ascii()
    {
        Symbols ascii = Symbols.Ascii;
        string[] own =
        [
            ascii.Pointer, ascii.RadioOn, ascii.RadioOff, ascii.CheckOn, ascii.CheckOff, ascii.Ellipsis, ascii.Dropdown, ascii.Chevron,
            ascii.Dot, ascii.Times, ascii.Rule, ascii.BarFull, ascii.BarEmpty, ascii.UpDown, ascii.LeftRight, .. ascii.Spinner,
        ];
        Assert.All(own, symbol => Assert.True(symbol.All(char.IsAscii), symbol));

        // what Terminal.Gui's views draw with in this app: single-line boxes and their joins, scroll bars, marks
        string[] glyphs =
        [
            nameof(GlyphSettings.HLine), nameof(GlyphSettings.VLine), nameof(GlyphSettings.ULCorner), nameof(GlyphSettings.URCorner),
            nameof(GlyphSettings.LLCorner), nameof(GlyphSettings.LRCorner), nameof(GlyphSettings.LeftTee), nameof(GlyphSettings.RightTee),
            nameof(GlyphSettings.TopTee), nameof(GlyphSettings.BottomTee), nameof(GlyphSettings.Cross), nameof(GlyphSettings.UpArrow),
            nameof(GlyphSettings.DownArrow), nameof(GlyphSettings.LeftBracket), nameof(GlyphSettings.RightBracket),
            nameof(GlyphSettings.ContinuousMeterSegment), nameof(GlyphSettings.Stipple), nameof(GlyphSettings.HorizontalEllipsis),
        ];
        foreach (string glyph in glyphs)
        {
            PropertyInfo property = typeof(GlyphSettings).GetProperty(glyph)!;
            Rune rune = (Rune)property.GetValue(ascii.Glyphs)!;
            Assert.True(rune.IsAscii, $"{glyph} is {rune}");
        }

        // the Unicode set keeps Terminal.Gui's glyphs, except its button brackets
        Assert.Equal(new Rune('─'), Symbols.Unicode.Glyphs.HLine);
        Assert.Equal(new Rune('['), Symbols.Unicode.Glyphs.LeftBracket);
    }
}
