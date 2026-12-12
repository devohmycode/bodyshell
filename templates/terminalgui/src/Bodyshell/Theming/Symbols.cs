using System.Text;
using Terminal.Gui.Configuration;

namespace Bodyshell.Theming;

/// <summary>
/// The characters the interface draws with: Unicode by default, ASCII for terminals without it (a setting, the app's
/// variable that asks for ASCII, or a locale that is not UTF-8).
/// <para>
/// The template's own views read a set through the theme (<c>Theme.Symbols</c>); Terminal.Gui's views read
/// <see cref="Glyphs"/>, which <see cref="Apply"/> hands to the library.
/// </para>
/// </summary>
public sealed record Symbols
{
    /// <summary>The current page in the pane, the row under the pointer in an open list.</summary>
    public required string Pointer { get; init; }

    public required string RadioOn { get; init; }

    public required string RadioOff { get; init; }

    public required string CheckOn { get; init; }

    public required string CheckOff { get; init; }

    public required string Ellipsis { get; init; }

    /// <summary>The arrow of a dropdown list.</summary>
    public required string Dropdown { get; init; }

    /// <summary>Between the app's name and the page, in the header.</summary>
    public required string Chevron { get; init; }

    /// <summary>Between the values of the header's state.</summary>
    public required string Dot { get; init; }

    /// <summary>Between two dimensions (<c>60 × 20</c>).</summary>
    public required string Times { get; init; }

    /// <summary>Horizontal rules.</summary>
    public required string Rule { get; init; }

    /// <summary>The filled and the empty part of a progress bar.</summary>
    public required string BarFull { get; init; }

    public required string BarEmpty { get; init; }

    /// <summary>The frames of a spinner, one every tenth of a second.</summary>
    public required IReadOnlyList<string> Spinner { get; init; }

    /// <summary>The arrow keys, as the status bar and the hints name them.</summary>
    public required string UpDown { get; init; }

    public required string LeftRight { get; init; }

    /// <summary>What Terminal.Gui's own views draw with: borders, table lines, scroll bars, buttons.</summary>
    public required GlyphSettings Glyphs { get; init; }

    public static Symbols Unicode { get; } = new()
    {
        Pointer = "▸",
        RadioOn = "(•)",
        RadioOff = "( )",
        CheckOn = "[✓]",
        CheckOff = "[ ]",
        Ellipsis = "…",
        Dropdown = "▾",
        Chevron = "›",
        Dot = "·",
        Times = "×",
        Rule = "─",
        BarFull = "█",
        BarEmpty = "░",
        Spinner = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"],
        UpDown = "↑↓",
        LeftRight = "←→",
        // Terminal.Gui's glyphs, except its button brackets: [ Press ] as in every terminal template.
        Glyphs = GlyphSettings.Default with
        {
            LeftBracket = new Rune('['),
            RightBracket = new Rune(']'),
        },
    };

    public static Symbols Ascii { get; } = new()
    {
        Pointer = ">",
        RadioOn = "(*)",
        RadioOff = "( )",
        CheckOn = "[x]",
        CheckOff = "[ ]",
        Ellipsis = "...",
        Dropdown = "v",
        Chevron = ">",
        Dot = "-",
        Times = "x",
        Rule = "-",
        BarFull = "#",
        BarEmpty = "-",
        Spinner = ["|", "/", "-", "\\"],
        UpDown = "Up/Down",
        LeftRight = "Left/Right",
        // Every glyph Terminal.Gui's views draw in this app: single-line boxes and their joins, scroll bars, marks.
        Glyphs = GlyphSettings.Default with
        {
            LeftBracket = new Rune('['),
            RightBracket = new Rune(']'),
            HLine = new Rune('-'),
            VLine = new Rune('|'),
            ULCorner = new Rune('+'),
            URCorner = new Rune('+'),
            LLCorner = new Rune('+'),
            LRCorner = new Rune('+'),
            LeftTee = new Rune('+'),
            RightTee = new Rune('+'),
            TopTee = new Rune('+'),
            BottomTee = new Rune('+'),
            Cross = new Rune('+'),
            HalfLeftLine = new Rune('-'),
            HalfRightLine = new Rune('-'),
            HalfTopLine = new Rune('|'),
            HalfBottomLine = new Rune('|'),
            UpArrow = new Rune('^'),
            DownArrow = new Rune('v'),
            LeftArrow = new Rune('<'),
            RightArrow = new Rune('>'),
            LeftDefaultIndicator = new Rune('>'),
            RightDefaultIndicator = new Rune('<'),
            HorizontalEllipsis = new Rune('.'),
            CheckStateChecked = new Rune('x'),
            CheckStateUnChecked = new Rune(' '),
            CheckStateNone = new Rune('-'),
            Selected = new Rune('*'),
            UnSelected = new Rune(' '),
            BlocksMeterSegment = new Rune('#'),
            ContinuousMeterSegment = new Rune('#'),
            Stipple = new Rune(':'),
            Dot = new Rune('.'),
            BlackCircle = new Rune('*'),
            Diamond = new Rune('*'),
        },
    };

    /// <summary>The set for a choice of symbols.</summary>
    public static Symbols For(bool ascii) => ascii ? Ascii : Unicode;

    /// <summary>
    /// Hands the set's glyphs to Terminal.Gui. They are one value for the whole process: the app has one interface, and
    /// the tests run one after the other.
    /// </summary>
    public void Apply() => GlyphSettings.Current = Glyphs;
}
