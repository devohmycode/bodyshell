package theme

import (
	"strconv"
	"strings"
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

// DarkBackground tells whether the terminal's background is dark, which the "System" theme follows. tcell cannot
// ask the terminal for its background, so this reads COLORFGBG ("15;0", set by rxvt, Konsole and others), whose
// last number is the background: 7 and 9 to 15 are light. A terminal that does not set it counts as dark.
func DarkBackground(lookup LookupFunc) bool {
	v, _ := lookup("COLORFGBG")
	fields := strings.Split(v, ";")
	bg, err := strconv.Atoi(strings.TrimSpace(fields[len(fields)-1]))
	if err != nil {
		return true
	}
	return !(bg == 7 || (bg >= 9 && bg <= 15))
}
