package components

import (
	"time"

	"charm.land/bubbles/v2/progress"
	tea "charm.land/bubbletea/v2"

	"bodyshell/internal/theme"
)

// ProgressTickMsg moves a running progress bar on.
type ProgressTickMsg struct{ id int }

var progressIDs int

// Progress is a progress bar, drawn by Bubbles' progress: ← → change it by a tenth, Enter or Space runs it to the
// end as a task would.
type Progress struct {
	Percent float64
	running bool
	id      int
}

// NewProgress makes a progress bar at a value between 0 and 1.
func NewProgress(percent float64) Progress {
	progressIDs++
	return Progress{Percent: percent, id: progressIDs}
}

// Running tells whether the bar is moving on by itself.
func (p *Progress) Running() bool { return p.running }

// HandleKey takes a key; it returns the command that moves a started bar on, and whether the key was the bar's.
func (p *Progress) HandleKey(k tea.KeyPressMsg) (tea.Cmd, bool) {
	switch k.String() {
	case "left":
		p.running = false
		p.Percent = max(0, p.Percent-0.1)
	case "right":
		p.running = false
		p.Percent = min(1, p.Percent+0.1)
	case "enter", "space":
		if p.Percent >= 1 {
			p.Percent = 0
		}
		p.running = true
		return p.tick(), true
	default:
		return nil, false
	}
	return nil, true
}

// Update moves a running bar on by five hundredths.
func (p *Progress) Update(msg tea.Msg) tea.Cmd {
	m, ok := msg.(ProgressTickMsg)
	if !ok || m.id != p.id || !p.running {
		return nil
	}
	p.Percent = min(1, p.Percent+0.05)
	if p.Percent >= 1 {
		p.running = false
		return nil
	}
	return p.tick()
}

func (p *Progress) tick() tea.Cmd {
	id := p.id
	return tea.Tick(120*time.Millisecond, func(time.Time) tea.Msg { return ProgressTickMsg{id: id} })
}

// View draws the bar and its percentage width cells wide.
func (p *Progress) View(t theme.Theme, width int) string {
	m := progress.New(
		progress.WithWidth(width),
		progress.WithColors(t.Color(theme.Accent)),
		progress.WithFillCharacters(t.Sym.Full, t.Sym.Empty),
	)
	m.EmptyColor = t.Color(theme.Border)
	m.PercentageStyle = t.Text
	return m.ViewAs(p.Percent)
}
