package theme

import (
	"math"
	"testing"

	"github.com/gdamore/tcell/v2"
	"github.com/rivo/tview"
)

func env(vars map[string]string) LookupFunc {
	return func(k string) (string, bool) { v, ok := vars[k]; return v, ok }
}

func TestBothPalettesNameTheNineColoursAtEveryDepth(t *testing.T) {
	for name, p := range map[string]Palette{"light": Light, "dark": Dark} {
		for _, c := range Names {
			if _, ok := p.Tokens[c]; !ok {
				t.Errorf("%s: %s has no truecolor value", name, c)
			}
			if _, ok := p.ANSI256[c]; !ok {
				t.Errorf("%s: %s has no 256-colour value", name, c)
			}
			if _, ok := p.ANSI16[c]; !ok {
				t.Errorf("%s: %s has no 16-colour value", name, c)
			}
			if p.Color(c, TrueColor) == tcell.ColorDefault || p.Color(c, ANSI256) == tcell.ColorDefault {
				t.Errorf("%s: %s cannot be read", name, c)
			}
		}
		if len(p.Tokens) != len(Names) {
			t.Errorf("%s: %d colours, want %d", name, len(p.Tokens), len(Names))
		}
	}
}

func TestEachDepthGivesTcellItsOwnKindOfColour(t *testing.T) {
	if got := Dark.Color(Accent, TrueColor); got != tcell.NewRGBColor(0x79, 0xb4, 0xcf) || !got.IsRGB() {
		t.Errorf("accent in truecolor = %v, want the 24-bit colour #79b4cf", got)
	}
	if got := Dark.Color(Accent, ANSI256); got != tcell.PaletteColor(110) || got.IsRGB() {
		t.Errorf("accent in 256 colours = %v, want colour 110 of the palette", got)
	}
	if got := Light.Color(Surface, ANSI256); got != tcell.PaletteColor(231) {
		t.Errorf("surface in 256 colours = %v, want colour 231 itself, not a near one", got)
	}
	if got := Dark.Color(Accent, ANSI16); got != tcell.ColorTeal {
		t.Errorf("accent in 16 colours = %v, want cyan", got)
	}
	if got := Dark.Color(TextMuted, ANSI16); got != tcell.ColorGray {
		t.Errorf("text-muted in 16 colours = %v, want bright black", got)
	}
}

func TestSixteenColoursKeepTheTerminalsBackgroundAndText(t *testing.T) {
	for _, c := range []string{Background, Surface, Text} {
		if Dark.Color(c, ANSI16) != tcell.ColorDefault {
			t.Errorf("%s should be the terminal's own in 16 colours", c)
		}
	}
	for _, c := range Names {
		if Light.Color(c, NoColor) != tcell.ColorDefault {
			t.Errorf("%s: no colour at all under NO_COLOR", c)
		}
	}
	if Dark.Color("no-such-colour", TrueColor) != tcell.ColorDefault {
		t.Error("a name the palette lacks gives the terminal's own colour")
	}
}

func luminance(c tcell.Color) float64 {
	r, g, b := c.RGB()
	lin := func(v int32) float64 {
		x := float64(v) / 255
		if x <= 0.04045 {
			return x / 12.92
		}
		return math.Pow((x+0.055)/1.055, 2.4)
	}
	return 0.2126*lin(r) + 0.7152*lin(g) + 0.0722*lin(b)
}

func contrast(a, b tcell.Color) float64 {
	la, lb := luminance(a), luminance(b)
	if la < lb {
		la, lb = lb, la
	}
	return (la + 0.05) / (lb + 0.05)
}

func TestTextStaysReadableOnWhatItStandsOn(t *testing.T) {
	pairs := [][2]string{
		{Text, Background}, {Text, Surface}, {TextMuted, Background}, {TextMuted, Surface},
		{Accent, Background}, {Accent, Surface}, {Success, Background}, {Warning, Background},
		{Danger, Background}, {Background, Accent},
	}
	for name, p := range map[string]Palette{"light": Light, "dark": Dark} {
		for _, pair := range pairs {
			if r := contrast(p.Color(pair[0], TrueColor), p.Color(pair[1], TrueColor)); r < 4.5 {
				t.Errorf("%s: %s on %s is %.2f:1, below 4.5:1", name, pair[0], pair[1], r)
			}
		}
	}
}

func TestDepthFollowsTheEnvironment(t *testing.T) {
	cases := []struct {
		vars   map[string]string
		depth  Depth
		source string
	}{
		{map[string]string{"NO_COLOR": "1", "COLORTERM": "truecolor"}, NoColor, "NO_COLOR"},
		{map[string]string{"NO_COLOR": ""}, NoColor, "NO_COLOR"},
		{map[string]string{"COLORTERM": "truecolor", "TERM": "xterm-256color"}, TrueColor, "COLORTERM"},
		{map[string]string{"COLORTERM": "24bit"}, TrueColor, "COLORTERM"},
		{map[string]string{"WT_SESSION": "5a1b", "TERM": "xterm-256color"}, TrueColor, "WT_SESSION"},
		{map[string]string{"COLORTERM": "truecolor", "WT_SESSION": "5a1b"}, TrueColor, "COLORTERM"},
		{map[string]string{"WT_SESSION": ""}, ANSI16, ""},
		{map[string]string{"TERM": "xterm-256color"}, ANSI256, "TERM"},
		{map[string]string{"TERM": "xterm"}, ANSI16, ""},
		{map[string]string{}, ANSI16, ""},
	}
	for _, c := range cases {
		d, src := DetectDepth(env(c.vars))
		if d != c.depth || src != c.source {
			t.Errorf("%v: got %v from %q, want %v from %q", c.vars, d, src, c.depth, c.source)
		}
	}
}

func TestSystemFollowsTheBackgroundTheTerminalNames(t *testing.T) {
	cases := []struct {
		value string
		dark  bool
	}{
		{"15;0", true}, {"0;15", false}, {"0;default;7", false}, {"15;default;0", true}, {"7;8", true},
		{"0;9", false}, {"0;14", false}, {"", true}, {"default;default", true}, {"0; 15 ", false},
	}
	for _, c := range cases {
		if got := DarkBackground(env(map[string]string{"COLORFGBG": c.value})); got != c.dark {
			t.Errorf("COLORFGBG=%q: dark %v, want %v", c.value, got, c.dark)
		}
	}
	if !DarkBackground(env(nil)) {
		t.Error("a terminal that does not name its background counts as dark")
	}
}

func TestASCIIWhenAskedOrWithoutUTF8(t *testing.T) {
	cases := []struct {
		vars map[string]string
		goos string
		want bool
	}{
		{map[string]string{EnvASCII: "1"}, "windows", true},
		{map[string]string{EnvASCII: "0", "LANG": "fr_FR.UTF-8"}, "linux", false},
		{map[string]string{"LANG": "C"}, "linux", true},
		{map[string]string{"LC_ALL": "en_US.utf8", "LANG": "C"}, "linux", false},
		{map[string]string{"LC_CTYPE": "POSIX"}, "darwin", true},
		{map[string]string{}, "linux", false},
		{map[string]string{"LANG": "C"}, "windows", false},
	}
	for _, c := range cases {
		if got := ForcedASCII(env(c.vars), c.goos); got != c.want {
			t.Errorf("%v on %s: got %v, want %v", c.vars, c.goos, got, c.want)
		}
	}
}

func TestASCIISymbolsAreASCII(t *testing.T) {
	s := SymbolsFor(true)
	all := []string{s.Pointer, s.Ellipsis, s.Separator, s.Dot, s.Times, s.CheckOn, s.CheckOff, s.RadioOn, s.RadioOff,
		s.DropDown, s.UpDown, s.LeftRight, string(s.TopLeft), string(s.TopRight), string(s.BottomLeft),
		string(s.BottomRight), string(s.Horizontal), string(s.Vertical), string(s.Thumb), string(s.Full), string(s.Empty)}
	all = append(all, s.Spinner...)
	for _, v := range all {
		for _, r := range v {
			if r > 127 {
				t.Errorf("%q is not ASCII", v)
			}
		}
	}
	if s.CheckOn != "[x]" || s.RadioOn != "(*)" || s.Pointer != ">" || s.Ellipsis != "..." {
		t.Error("ASCII symbols differ from docs/tui-shell.md")
	}
	if s.TopLeft != '+' || s.Horizontal != '-' || s.Vertical != '|' {
		t.Error("ASCII boxes are drawn with + - |")
	}
	if len(s.Spinner) != len(SymbolsFor(false).Spinner) {
		t.Error("the spinner has as many frames in ASCII as in Unicode")
	}
}

func TestStylesFollowTheDepth(t *testing.T) {
	sym := SymbolsFor(false)
	parts := func(s tcell.Style) (fg, bg tcell.Color, attributes tcell.AttrMask) { return s.Decompose() }

	th := New(true, TrueColor, sym)
	if fg, bg, _ := parts(th.Text); fg != th.Color(Text) || bg != th.Color(Background) {
		t.Error("in truecolor a style stands on the app's background")
	}
	if fg, bg, _ := parts(th.Selected); fg != th.Color(Background) || bg != th.Color(Accent) {
		t.Error("the selected row of the focused list is background on accent")
	}
	if fg, bg, _ := parts(th.SelectedBlur); fg != th.Color(Text) || bg != th.Color(Surface) {
		t.Error("the selected row of an inactive list is text on surface")
	}
	if _, bg, _ := parts(th.OnSurface(th.Muted)); bg != th.Color(Surface) {
		t.Error("OnSurface lays a style on the surface colour")
	}
	if !th.Paints() || th.Hex(Accent) != "#79b4cf" || New(false, TrueColor, sym).Hex(Accent) != "#2f6a85" {
		t.Error("the theme gives the palette's own values")
	}
	if _, bg, attributes := parts(th.Field()); bg != th.Color(Surface) || attributes&tcell.AttrUnderline != 0 {
		t.Error("a text field stands on the surface colour")
	}

	th = New(true, ANSI16, sym)
	if fg, bg, _ := parts(th.Text); fg != tcell.ColorDefault || bg != tcell.ColorDefault {
		t.Error("in 16 colours the terminal keeps its own background and text")
	}
	if fg, _, _ := parts(th.Accent); fg != tcell.ColorTeal {
		t.Error("the accent is cyan in 16 colours")
	}
	if fg, bg, attributes := parts(th.Selected); attributes&tcell.AttrReverse == 0 || fg != tcell.ColorDefault || bg != tcell.ColorDefault {
		t.Error("in 16 colours the selected row is shown in reverse video")
	}
	if th.Paints() {
		t.Error("16 colours keep the terminal's own background")
	}
	if _, _, attributes := parts(th.Field()); attributes&tcell.AttrUnderline == 0 {
		t.Error("a text field is underlined where the terminal keeps its own background")
	}

	th = New(false, NoColor, sym)
	for name, style := range map[string]tcell.Style{
		"text": th.Text, "muted": th.Muted, "accent": th.Accent, "success": th.Success, "warning": th.Warning,
		"danger": th.Danger, "bold": th.Bold, "key": th.Key, "mark": th.Mark, "border": th.Border,
		"border focus": th.BorderFocus, "focus": th.Focus, "selected": th.Selected, "selected blur": th.SelectedBlur,
		"field": th.Field(), "on surface": th.OnSurface(th.Text),
	} {
		if fg, bg, _ := parts(style); fg != tcell.ColorDefault || bg != tcell.ColorDefault {
			t.Errorf("NO_COLOR: %s is drawn in %v on %v", name, fg, bg)
		}
	}
	if _, _, attributes := parts(th.Focus); attributes&tcell.AttrBold == 0 || attributes&tcell.AttrUnderline == 0 {
		t.Error("without colours the focus is bold and underlined")
	}
	if _, _, attributes := parts(th.Selected); attributes&tcell.AttrReverse == 0 {
		t.Error("without colours the selected row is in reverse video")
	}
	if _, _, attributes := parts(th.Accent); attributes&tcell.AttrUnderline == 0 {
		t.Error("without colours the accent is an underline")
	}
	for role, want := range map[Role]tcell.Style{
		RoleText: th.Text, RoleMuted: th.Muted, RoleAccent: th.Accent, RoleSuccess: th.Success, RoleWarning: th.Warning,
		RoleDanger: th.Danger, RoleTitle: th.Bold, RoleKey: th.Key, RoleFocus: th.Focus, RoleBorder: th.Border,
	} {
		if th.Style(role) != want {
			t.Errorf("role %d does not give its style", role)
		}
	}
}

func TestInstallGivesTviewTheTheme(t *testing.T) {
	before, borders := tview.Styles, tview.Borders
	defer func() { tview.Styles, tview.Borders = before, borders }()

	th := New(true, TrueColor, SymbolsFor(false))
	th.Install()
	if tview.Styles.PrimitiveBackgroundColor != th.Color(Background) || tview.Styles.PrimaryTextColor != th.Color(Text) ||
		tview.Styles.BorderColor != th.Color(Border) {
		t.Error("tview's defaults take the colours of the theme")
	}
	if tview.Borders.Horizontal != '─' || tview.Borders.TopLeft != '┌' {
		t.Error("tview keeps its box-drawing characters with the Unicode symbols")
	}
	if tview.Borders.HorizontalFocus != '─' || tview.Borders.TopLeftFocus != '┌' {
		t.Error("a box that has the focus keeps single lines")
	}

	New(true, NoColor, SymbolsFor(true)).Install()
	if tview.Borders.Horizontal != '-' || tview.Borders.Vertical != '|' || tview.Borders.TopLeft != '+' ||
		tview.Borders.Cross != '+' || tview.Borders.VerticalFocus != '|' {
		t.Error("tview draws its boxes with + - | once the symbols are ASCII")
	}
	if tview.Styles.PrimitiveBackgroundColor != tcell.ColorDefault || tview.Styles.PrimaryTextColor != tcell.ColorDefault {
		t.Error("tview's defaults keep the terminal's own colours under NO_COLOR")
	}

	th.Install()
	if tview.Borders.Horizontal != '─' || tview.Borders.Cross != '┼' {
		t.Error("tview gets its box-drawing characters back with the Unicode symbols")
	}
}
