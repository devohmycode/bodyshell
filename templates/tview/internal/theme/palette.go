// Package theme holds the look of the app: the nine colours of the palette in light and dark, the colour depth of
// the terminal with its fallbacks, the symbols (Unicode or ASCII) and the tcell styles made from them.
package theme

import (
	_ "embed"
	"encoding/json"
	"fmt"

	"github.com/gdamore/tcell/v2"
)

// The nine colours, named the same way in every terminal template of create-bodyshell.
const (
	Background = "background" // the app's background
	Surface    = "surface"    // cards, dialogs, the selected row of an inactive list
	Text       = "text"       // text
	TextMuted  = "text-muted" // hints, the status bar, inactive tabs
	Accent     = "accent"     // the current page, focus, selection, links
	Success    = "success"    // done, valid
	Warning    = "warning"    // needs a look
	Danger     = "danger"     // errors, deleting
	Border     = "border"     // borders and rules
)

// Names lists the nine colours in the order of the palette's table.
var Names = []string{Background, Surface, Text, TextMuted, Accent, Success, Warning, Danger, Border}

//go:embed light.json
var lightJSON []byte

//go:embed dark.json
var darkJSON []byte

// Palette is one theme: each colour in truecolor, its number in the 256-colour palette, and its number among the 16
// colours of the terminal (-1 keeps the terminal's own colour).
type Palette struct {
	Tokens  map[string]string `json:"tokens"`
	ANSI256 map[string]int    `json:"ansi256"`
	ANSI16  map[string]int    `json:"ansi16"`
}

// Light and Dark are the two palettes, read from light.json and dark.json.
var (
	Light = mustPalette("light.json", lightJSON)
	Dark  = mustPalette("dark.json", darkJSON)
)

func mustPalette(name string, data []byte) Palette {
	var p Palette
	if err := json.Unmarshal(data, &p); err != nil {
		panic(fmt.Sprintf("theme: %s: %v", name, err))
	}
	return p
}

// Color is the colour called name at this depth, as tcell takes it: a 24-bit colour, a number of the 256-colour
// palette, or one of the 16 colours of the terminal. tcell.ColorDefault stands for the terminal's own colour (the
// background and the text in 16 colours, every colour under NO_COLOR).
func (p Palette) Color(name string, d Depth) tcell.Color {
	switch d {
	case TrueColor:
		if hex, ok := p.Tokens[name]; ok {
			return tcell.GetColor(hex)
		}
	case ANSI256:
		if n, ok := p.ANSI256[name]; ok && n >= 0 && n < 256 {
			return tcell.PaletteColor(n)
		}
	case ANSI16:
		if n, ok := p.ANSI16[name]; ok && n >= 0 && n < 16 {
			return tcell.PaletteColor(n)
		}
	}
	return tcell.ColorDefault
}
