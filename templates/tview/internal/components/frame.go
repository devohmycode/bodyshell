package components

import (
	"github.com/gdamore/tcell/v2"
	"github.com/rivo/tview"

	"bodyshell/internal/theme"
)

// Frame is the border the app draws around an area: the navigation pane, the content area, a card, a dialog, a
// notification. Attach gives it to any tview primitive through its box; the frame then draws itself each time the
// primitive is drawn, with the symbols and colours of the moment, and tells the primitive the room left inside.
// Its fields may change after Attach: the title follows the language.
type Frame struct {
	Title   string
	Lead    bool        // "┌─ Title ──┐" rather than "┌ Title ───┐"
	Header  theme.Role  // the role of the title
	Surface bool        // drawn on the surface colour: a card, a dialog, a notification
	PadTop  int         // blank rows under the top border
	PadSide int         // blank cells inside the left and right borders
	Focused func() bool // tells whether the area holds the focus: its border then takes the accent colour

	// Edge gives the style of the border when it is not the theme's border colour: the success or the danger
	// colour of a notification.
	Edge func(t theme.Theme) tcell.Style

	// Thumb gives the rows of the inside, from first to last excluded, to mark on the right border: where a
	// scrolled content stands. It marks none when last is not above first.
	Thumb func() (first, last int)
}

// Attach makes box draw the frame around itself.
func (f *Frame) Attach(box *tview.Box, th *theme.Theme) {
	box.SetDrawFunc(func(screen tcell.Screen, x, y, w, h int) (int, int, int, int) {
		t := *th
		border, header, inside := t.Border, t.Style(f.Header), t.Text
		if f.Edge != nil {
			border = f.Edge(t)
		}
		if f.Focused != nil && f.Focused() {
			border = t.BorderFocus
		}
		if f.Surface {
			border, header, inside = t.OnSurface(border), t.OnSurface(header), t.OnSurface(inside)
		}
		Fill(screen, x, y, w, h, plain(inside))
		if w >= 2 && h >= 2 {
			sym := t.Sym
			right, bottom := x+w-1, y+h-1
			for col := x + 1; col < right; col++ {
				screen.SetContent(col, y, sym.Horizontal, nil, border)
				screen.SetContent(col, bottom, sym.Horizontal, nil, border)
			}
			for row := y + 1; row < bottom; row++ {
				screen.SetContent(x, row, sym.Vertical, nil, border)
				screen.SetContent(right, row, sym.Vertical, nil, border)
			}
			screen.SetContent(x, y, sym.TopLeft, nil, border)
			screen.SetContent(right, y, sym.TopRight, nil, border)
			screen.SetContent(x, bottom, sym.BottomLeft, nil, border)
			screen.SetContent(right, bottom, sym.BottomRight, nil, border)

			col := x + 1
			if f.Lead {
				col++ // one piece of border stays before the title
			}
			if room := right - col - 2; f.Title != "" && room >= 2 {
				screen.SetContent(col, y, ' ', nil, border)
				n := Print(screen, col+1, y, room, Cut(f.Title, room, sym.Ellipsis), header)
				screen.SetContent(col+1+n, y, ' ', nil, border)
			}
			if f.Thumb != nil {
				first, last := f.Thumb()
				for row := max(first, 0); row < last && row < h-2-f.PadTop; row++ {
					screen.SetContent(right, y+1+f.PadTop+row, sym.Thumb, nil, border.Bold(true))
				}
			}
		}
		return x + 1 + f.PadSide, y + 1 + f.PadTop, max(0, w-2-2*f.PadSide), max(0, h-2-f.PadTop)
	})
}

// Card is a framed text on the surface colour: a title in its top border and a paragraph inside.
type Card struct {
	*tview.Box
	frame Frame
	text  *Text
}

// NewCard makes an empty card.
func NewCard(th *theme.Theme) *Card {
	c := &Card{Box: tview.NewBox(), text: NewText(th, theme.RoleText, "").OnSurface()}
	c.frame = Frame{Header: theme.RoleTitle, Surface: true, PadSide: 1}
	c.frame.Attach(c.Box, th)
	return c
}

// Set gives the card its title and its text.
func (c *Card) Set(title, text string) *Card {
	c.frame.Title = title
	c.text.SetText(text)
	return c
}

// Height is the height of the card at a width: its text and its two borders.
func (c *Card) Height(width int) int { return c.text.Height(width-4) + 2 }

// Draw draws the card in its box.
func (c *Card) Draw(screen tcell.Screen) {
	c.Box.DrawForSubclass(screen, c)
	x, y, w, h := c.GetInnerRect()
	c.text.SetRect(x, y, w, h)
	c.text.Draw(screen)
}

// MouseHandler takes no click.
func (c *Card) MouseHandler() mouseHandler {
	return ignoreMouse
}

// The width of a card and the gap between two cards.
const (
	cardWidth = 27
	cardGap   = 1
)

// Cards lays cards side by side, as many as the width holds, each as tall as its own text.
type Cards struct {
	*tview.Box
	cards []*Card
}

// NewCards makes a row of n empty cards.
func NewCards(th *theme.Theme, n int) *Cards {
	c := &Cards{Box: tview.NewBox()}
	for range n {
		c.cards = append(c.cards, NewCard(th))
	}
	return c
}

// Card is the card at an index.
func (c *Cards) Card(i int) *Card { return c.cards[i] }

// place gives each card its place in a box of this width at (x, y) and returns the height they take together.
func (c *Cards) place(x, y, width int) int {
	cw := min(cardWidth, width)
	if cw < 4 {
		return 0
	}
	per := max(1, (width+cardGap)/(cw+cardGap))
	top := 0
	for i := 0; i < len(c.cards); i += per {
		if i > 0 {
			top++ // a blank line between two rows of cards
		}
		row := c.cards[i:min(i+per, len(c.cards))]
		tallest := 0
		for j, card := range row {
			h := card.Height(cw)
			card.SetRect(x+j*(cw+cardGap), y+top, cw, h)
			tallest = max(tallest, h)
		}
		top += tallest
	}
	return top
}

// Height is the height of the cards at a width.
func (c *Cards) Height(width int) int { return c.place(0, 0, width) }

// Draw draws the cards in their box.
func (c *Cards) Draw(screen tcell.Screen) {
	x, y, w, _ := c.GetRect()
	c.place(x, y, w)
	for _, card := range c.cards {
		card.Draw(screen)
	}
}

// MouseHandler takes no click.
func (c *Cards) MouseHandler() mouseHandler {
	return ignoreMouse
}
