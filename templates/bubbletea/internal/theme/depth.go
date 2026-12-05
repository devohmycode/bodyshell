package theme

import (
	"strings"

	"github.com/charmbracelet/colorprofile"
)

// Depth is how many colours the terminal shows.
type Depth int

const (
	NoColor   Depth = iota // NO_COLOR: no colour at all, emphasis with bold, underline and reverse video
	ANSI16                 // the 16 colours of the terminal
	ANSI256                // the 256-colour palette
	TrueColor              // 24-bit colour
)

// LookupFunc reads an environment variable, as os.LookupEnv does; tests give their own.
type LookupFunc func(string) (string, bool)

// DetectDepth reads the colour depth from the environment and returns the variable that decided it ("" for the
// 16 colours): NO_COLOR (any value) turns colours off; truecolor when COLORTERM is truecolor or 24bit, or when
// WT_SESSION is set (Windows Terminal, which draws 24-bit colours but sets neither COLORTERM nor TERM); 256 colours
// when TERM holds 256; else the 16 colours of the terminal.
func DetectDepth(lookup LookupFunc) (Depth, string) {
	if _, ok := lookup("NO_COLOR"); ok {
		return NoColor, "NO_COLOR"
	}
	if ct, _ := lookup("COLORTERM"); strings.EqualFold(ct, "truecolor") || strings.EqualFold(ct, "24bit") {
		return TrueColor, "COLORTERM"
	}
	if wt, _ := lookup("WT_SESSION"); wt != "" {
		return TrueColor, "WT_SESSION"
	}
	if term, _ := lookup("TERM"); strings.Contains(term, "256") {
		return ANSI256, "TERM"
	}
	return ANSI16, ""
}

// Profile is the colour profile Bubble Tea draws with at this depth, so that it never changes the colours chosen
// here.
func (d Depth) Profile() colorprofile.Profile {
	switch d {
	case TrueColor:
		return colorprofile.TrueColor
	case ANSI256:
		return colorprofile.ANSI256
	case ANSI16:
		return colorprofile.ANSI
	default:
		return colorprofile.ASCII
	}
}
