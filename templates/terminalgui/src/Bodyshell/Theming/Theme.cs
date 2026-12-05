using Bodyshell.Platform;
using Terminal.Gui.Drawing;
using Attribute = Terminal.Gui.Drawing.Attribute;

namespace Bodyshell.Theming;

/// <summary>
/// The palette of the moment, its symbols, and the attributes and schemes every part of the interface draws with.
/// <para>
/// A theme has two grounds: <see cref="Page"/>, the app's background, and <see cref="Raised"/>, the surface of cards,
/// dialogs and notifications. Draw with a ground's attributes (<c>theme.Page.Muted</c>, <c>theme.Raised.Text</c>…) or
/// give a Terminal.Gui view a ground's <see cref="Ground.Scheme"/>, never a colour written in a page, so that the
/// 16-colour and <c>NO_COLOR</c> fallbacks keep working.
/// </para>
/// </summary>
public sealed class Theme
{
    public Theme(bool dark, ColorDepth depth, bool ascii)
    {
        Dark = dark;
        Depth = depth;
        Palette = Palette.For(dark, depth);
        Symbols = Symbols.For(ascii);
        Page = new Ground(this, Palette.Background, Palette.Surface);
        Raised = new Ground(this, Palette.Surface, Palette.Background);
    }

    public bool Dark { get; }

    public ColorDepth Depth { get; }

    public Palette Palette { get; }

    public Symbols Symbols { get; }

    /// <summary>What stands on the app's background.</summary>
    public Ground Page { get; }

    /// <summary>What stands on a surface: cards, dialogs, notifications.</summary>
    public Ground Raised { get; }

    /// <summary>Whether the theme's own background and surface are drawn: with 24-bit colours only.</summary>
    public bool Rich => Depth == ColorDepth.TrueColor;

    /// <summary><c>NO_COLOR</c>: emphasis uses bold, underline and reverse video.</summary>
    public bool NoColor => Depth == ColorDepth.NoColor;

    /// <summary>Whether the driver writes the 16 colours of the terminal instead of 24-bit colours.</summary>
    public bool Force16Colors => !Rich;

    /// <summary>The attributes of what stands on one colour of the theme.</summary>
    public sealed class Ground
    {
        private readonly Theme _theme;
        private readonly Color _back;
        private readonly Color _other;

        internal Ground(Theme theme, Color back, Color other)
        {
            _theme = theme;
            _back = back;
            _other = other;
            Scheme = new Scheme
            {
                Normal = Text,
                HotNormal = Accent,
                Focus = Selected(true),
                HotFocus = Selected(true),
                Active = Selected(false),
                HotActive = Selected(false),
                Highlight = Accent,
                Editable = Field,
                ReadOnly = Muted,
                Disabled = Muted,
            };
        }

        private Palette P => _theme.Palette;

        public Attribute Text => new(P.Text, _back);

        /// <summary>Titles and the app's name.</summary>
        public Attribute Bold => new(P.Text, _back, TextStyle.Bold);

        /// <summary>Hints, the status bar's words.</summary>
        public Attribute Muted => new(P.TextMuted, _back);

        /// <summary>The current page, links; bold without colours.</summary>
        public Attribute Accent => Colored(P.Accent);

        public Attribute Success => Colored(P.Success);

        public Attribute Warning => Colored(P.Warning);

        public Attribute Danger => Colored(P.Danger);

        /// <summary>The value of the control that has the focus: accent and bold; bold and underlined without colours.</summary>
        public Attribute Focus => _theme.NoColor
            ? new Attribute(P.Text, _back, TextStyle.Bold | TextStyle.Underline)
            : new Attribute(P.Accent, _back, TextStyle.Bold);

        /// <summary>The inside of a text field: the other ground with 24-bit colours, underlined without them.</summary>
        public Attribute Field => _theme.Rich ? new Attribute(P.Text, _other) : new Attribute(P.Text, _back, TextStyle.Underline);

        /// <summary>
        /// The bar of a meter: the accent on the other ground; underlined without 24-bit colours, so that the part
        /// still empty shows too.
        /// </summary>
        public Attribute Meter => _theme.Rich
            ? new Attribute(P.Accent, _other)
            : Colored(P.Accent) with { Style = Colored(P.Accent).Style | TextStyle.Underline };

        /// <summary>Borders and rules; the accent when what they surround has the focus.</summary>
        public Attribute Border(bool focused) => (focused, _theme.NoColor) switch
        {
            (true, true) => new Attribute(P.Text, _back, TextStyle.Bold),
            (true, false) => new Attribute(P.Accent, _back),
            _ => new Attribute(P.Border, _back),
        };

        /// <summary>
        /// The selected row of a list, the focused button: <c>background</c> on <c>accent</c> where the focus is, the
        /// other ground where it is not. In 16 colours and without colours, the focused row is in reverse video.
        /// </summary>
        public Attribute Selected(bool focused) => (focused, _theme.Rich) switch
        {
            (true, true) => new Attribute(P.Background, P.Accent),
            (true, false) => new Attribute(P.Text, _back, TextStyle.Reverse),
            (false, true) => new Attribute(P.Text, _other),
            (false, false) => new Attribute(P.Text, _back, TextStyle.Bold),
        };

        /// <summary>What Terminal.Gui's views on this ground draw with.</summary>
        public Scheme Scheme { get; }

        /// <summary>The scheme of a box's border: its lines in the border colour, or the accent with the focus.</summary>
        public Scheme Frame(bool focused) => new(Scheme) { Normal = Border(focused), Focus = Border(focused) };

        /// <summary>The scheme of a text that keeps one attribute.</summary>
        public Scheme Only(Attribute attribute) => new(Scheme) { Normal = attribute, Focus = attribute, HotNormal = attribute, HotFocus = attribute };

        private Attribute Colored(Color color) => _theme.NoColor ? new Attribute(P.Text, _back, TextStyle.Bold) : new Attribute(color, _back);
    }
}
