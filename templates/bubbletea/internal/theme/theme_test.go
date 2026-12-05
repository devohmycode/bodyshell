package theme

import (
	"image/color"
	"math"
	"testing"

	"github.com/charmbracelet/x/ansi"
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
			if p.Color(c, TrueColor) == nil || p.Color(c, ANSI256) == nil {
				t.Errorf("%s: %s cannot be read", name, c)
			}
		}
		if len(p.Tokens) != len(Names) {
			t.Errorf("%s: %d colours, want %d", name, len(p.Tokens), len(Names))
		}
	}
}

func TestSixteenColoursKeepTheTerminalsBackgroundAndText(t *testing.T) {
	for _, c := range []string{Background, Surface, Text} {
		if Dark.Color(c, ANSI16) != nil {
			t.Errorf("%s should be the terminal's own in 16 colours", c)
		}
	}
	if got := Dark.Color(Accent, ANSI16); got != ansi.BasicColor(6) {
		t.Errorf("accent in 16 colours = %v, want cyan", got)
	}
	if Light.Color(Accent, NoColor) != nil {
		t.Error("no colour at all under NO_COLOR")
	}
}

func luminance(c color.Color) float64 {
	r, g, b, _ := c.RGBA()
	lin := func(v uint32) float64 {
		x := float64(v) / 0xffff
		if x <= 0.04045 {
			return x / 12.92
		}
		return math.Pow((x+0.055)/1.055, 2.4)
	}
	return 0.2126*lin(r) + 0.7152*lin(g) + 0.0722*lin(b)
}

func contrast(a, b color.Color) float64 {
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
		s.DropDown, s.UpDown, s.LeftRight, s.TopLeft, s.TopRight, s.BottomLeft, s.BottomRight, s.Horizontal,
		s.Vertical, string(s.Full), string(s.Empty)}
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
}

func TestScreenColorsOnlyWhenTheTerminalHasThem(t *testing.T) {
	if bg, fg := New(true, ANSI16, SymbolsFor(false)).ScreenColors(); bg != nil || fg != nil {
		t.Error("16 colours keep the terminal's own background and text")
	}
	if bg, _ := New(false, TrueColor, SymbolsFor(false)).ScreenColors(); bg == nil {
		t.Error("truecolor paints the background")
	}
}
