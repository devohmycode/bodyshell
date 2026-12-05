package theme

import "strings"

// EnvASCII turns the ASCII symbols on when it is set to anything but "" or "0".
const EnvASCII = "BODYSHELL_ASCII"

// Symbols are the characters the interface draws with: Unicode by default, plain ASCII for terminals without it.
type Symbols struct {
	ASCII bool

	Pointer   string // the current page
	Ellipsis  string // a cut text
	Separator string // between the app's name and the page, in the header
	Dot       string // between the states of the header
	Times     string // in "60 × 20"
	CheckOn   string
	CheckOff  string
	RadioOn   string
	RadioOff  string
	DropDown  string // the arrow of a dropdown
	UpDown    string // the arrow keys, in the status bar
	LeftRight string

	// Boxes.
	TopLeft, TopRight, BottomLeft, BottomRight, Horizontal, Vertical rune

	// Thumb marks, on the right border of the content area, where a scrolled page stands.
	Thumb rune

	// Progress bar: filled and empty cells.
	Full, Empty rune

	// Spinner frames: as many in ASCII as in Unicode, so that switching keeps the frame.
	Spinner []string
}

var unicodeSymbols = Symbols{
	Pointer: "▸", Ellipsis: "…", Separator: "›", Dot: "·", Times: "×",
	CheckOn: "[✓]", CheckOff: "[ ]", RadioOn: "(•)", RadioOff: "( )", DropDown: "▾",
	UpDown: "↑↓", LeftRight: "←→",
	TopLeft: '┌', TopRight: '┐', BottomLeft: '└', BottomRight: '┘', Horizontal: '─', Vertical: '│',
	Thumb: '┃',
	Full:  '█', Empty: '░',
	Spinner: []string{"⣾", "⣽", "⣻", "⢿", "⡿", "⣟", "⣯", "⣷"},
}

var asciiSymbols = Symbols{
	ASCII:   true,
	Pointer: ">", Ellipsis: "...", Separator: ">", Dot: "-", Times: "x",
	CheckOn: "[x]", CheckOff: "[ ]", RadioOn: "(*)", RadioOff: "( )", DropDown: "v",
	UpDown: "Up/Down", LeftRight: "Left/Right",
	TopLeft: '+', TopRight: '+', BottomLeft: '+', BottomRight: '+', Horizontal: '-', Vertical: '|',
	Thumb: '#',
	Full:  '#', Empty: '-',
	Spinner: []string{"|", "/", "-", "\\", "|", "/", "-", "\\"},
}

// SymbolsFor gives the ASCII symbols when ascii is true, else the Unicode ones.
func SymbolsFor(ascii bool) Symbols {
	if ascii {
		return asciiSymbols
	}
	return unicodeSymbols
}

// ForcedASCII tells whether the environment asks for ASCII whatever the setting says: BODYSHELL_ASCII, or a
// terminal without UTF-8. On Windows the console takes UTF-8; elsewhere the first of LC_ALL, LC_CTYPE and LANG that
// is set must name UTF-8 (none set at all counts as UTF-8).
func ForcedASCII(lookup LookupFunc, goos string) bool {
	if v, _ := lookup(EnvASCII); v != "" && v != "0" {
		return true
	}
	if goos == "windows" {
		return false
	}
	for _, name := range []string{"LC_ALL", "LC_CTYPE", "LANG"} {
		if v, _ := lookup(name); v != "" {
			v = strings.ToLower(v)
			return !strings.Contains(v, "utf-8") && !strings.Contains(v, "utf8")
		}
	}
	return false
}
