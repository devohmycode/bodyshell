package components

import (
	"time"

	"charm.land/bubbles/v2/spinner"
	tea "charm.land/bubbletea/v2"

	"bodyshell/internal/theme"
)

// Spinner shows that something is under way, on Bubbles' spinner: Enter or Space starts or stops it. Its frames
// follow the symbols (braille dots, or | / - \ in ASCII).
type Spinner struct {
	model   spinner.Model
	running bool
}

// NewSpinner makes a stopped spinner.
func NewSpinner() Spinner {
	frames := theme.SymbolsFor(false).Spinner
	return Spinner{model: spinner.New(spinner.WithSpinner(spinner.Spinner{Frames: frames, FPS: time.Second / 10}))}
}

// Running tells whether the spinner turns.
func (s *Spinner) Running() bool { return s.running }

// HandleKey takes a key; it returns the command that makes a started spinner turn, and whether the key was its own.
func (s *Spinner) HandleKey(k tea.KeyPressMsg) (tea.Cmd, bool) {
	switch k.String() {
	case "enter", "space":
		s.running = !s.running
		if s.running {
			return s.model.Tick, true
		}
		return nil, true
	}
	return nil, false
}

// Update turns the spinner on its own ticks.
func (s *Spinner) Update(msg tea.Msg) tea.Cmd {
	if !s.running {
		return nil
	}
	if _, ok := msg.(spinner.TickMsg); !ok {
		return nil
	}
	var cmd tea.Cmd
	s.model, cmd = s.model.Update(msg)
	return cmd
}

// View draws the current frame, or a blank cell while the spinner is stopped.
func (s *Spinner) View(t theme.Theme) string {
	if !s.running {
		return " "
	}
	m := s.model
	m.Spinner.Frames = t.Sym.Spinner
	m.Style = t.Accent
	return m.View()
}
