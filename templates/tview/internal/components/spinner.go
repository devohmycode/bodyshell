package components

import (
	"github.com/gdamore/tcell/v2"
	"github.com/rivo/tview"

	"bodyshell/internal/theme"
)

// Spinner shows that something is under way: a mark that turns, and a text beside it. Enter or Space starts or
// stops it. The owner turns a running spinner by calling Advance at regular times. Its frames follow the symbols
// (braille dots, or | / - \ in ASCII). tview has no spinner; this is written as tview writes its own primitives.
type Spinner struct {
	*tview.Box
	th      *theme.Theme
	text    string
	frame   int
	running bool
	toggle  func(running bool)
}

// NewSpinner makes a stopped spinner.
func NewSpinner(th *theme.Theme) *Spinner { return &Spinner{Box: tview.NewBox(), th: th} }

// SetText sets the text written beside the mark.
func (s *Spinner) SetText(text string) *Spinner {
	s.text = text
	return s
}

// Running tells whether the spinner turns.
func (s *Spinner) Running() bool { return s.running }

// Frame is the number of the frame on screen.
func (s *Spinner) Frame() int { return s.frame }

// SetToggleFunc sets the function called when the spinner starts or stops: the owner starts or stops the timer
// that calls Advance.
func (s *Spinner) SetToggleFunc(toggle func(running bool)) *Spinner {
	s.toggle = toggle
	return s
}

// Advance shows the next frame of a running spinner.
func (s *Spinner) Advance() {
	if s.running {
		s.frame = (s.frame + 1) % len(s.th.Sym.Spinner)
	}
}

// Draw draws the frame, or a blank cell while the spinner is stopped, and the text.
func (s *Spinner) Draw(screen tcell.Screen) {
	x, y, w, h := s.GetRect()
	if w <= 0 || h <= 0 {
		return
	}
	th := *s.th
	Fill(screen, x, y, w, h, plain(th.Text))
	if s.running {
		frames := th.Sym.Spinner
		Print(screen, x, y, 1, frames[s.frame%len(frames)], th.Mark)
	}
	Print(screen, x+2, y, w-2, s.text, th.Text)
}

// InputHandler takes Enter and Space.
func (s *Spinner) InputHandler() func(event *tcell.EventKey, setFocus func(p tview.Primitive)) {
	return s.WrapInputHandler(func(event *tcell.EventKey, setFocus func(p tview.Primitive)) {
		if event.Key() == tcell.KeyEnter || (event.Key() == tcell.KeyRune && event.Rune() == ' ') {
			s.running = !s.running
			if s.toggle != nil {
				s.toggle(s.running)
			}
		}
	})
}
