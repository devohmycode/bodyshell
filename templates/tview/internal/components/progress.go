package components

import (
	"fmt"
	"math"

	"github.com/gdamore/tcell/v2"
	"github.com/rivo/tview"

	"bodyshell/internal/theme"
)

// The width of a progress bar with its percentage, and of the percentage alone (" 100%").
const (
	progressWidth = 40
	percentWidth  = 5
)

// Progress is a progress bar with its percentage: ← → change it by a tenth, Enter or Space runs it to the end as
// a task would. The owner moves a running bar on by calling Advance at regular times. tview has no progress bar;
// this is written as tview writes its own primitives.
type Progress struct {
	*tview.Box
	th      *theme.Theme
	percent float64
	running bool
	run     func(running bool)
}

// NewProgress makes a bar at a value between 0 and 1.
func NewProgress(th *theme.Theme, percent float64) *Progress {
	return &Progress{Box: tview.NewBox(), th: th, percent: percent}
}

// Percent is the value of the bar, between 0 and 1.
func (p *Progress) Percent() float64 { return p.percent }

// Running tells whether the bar is moving on by itself.
func (p *Progress) Running() bool { return p.running }

// SetRunFunc sets the function called when the bar starts or stops moving on by itself: the owner starts or stops
// the timer that calls Advance.
func (p *Progress) SetRunFunc(run func(running bool)) *Progress {
	p.run = run
	return p
}

func (p *Progress) setRunning(running bool) {
	if p.running == running {
		return
	}
	p.running = running
	if p.run != nil {
		p.run(running)
	}
}

// Advance moves a running bar on by five hundredths, and stops it at the end.
func (p *Progress) Advance() {
	if !p.running {
		return
	}
	p.percent = min(1, p.percent+0.05)
	if p.percent >= 1 {
		p.setRunning(false)
	}
}

// Width is the width of the bar with its percentage.
func (p *Progress) Width() int { return progressWidth }

// Draw draws the bar and its percentage.
func (p *Progress) Draw(screen tcell.Screen) {
	x, y, w, h := p.GetRect()
	if w <= percentWidth || h <= 0 {
		return
	}
	th := *p.th
	Fill(screen, x, y, w, h, plain(th.Text))
	bar := w - percentWidth
	full := int(math.Round(p.percent * float64(bar)))
	for i := range bar {
		ch, style := th.Sym.Empty, th.Border
		if i < full {
			ch, style = th.Sym.Full, th.Mark
		}
		screen.SetContent(x+i, y, ch, nil, style)
	}
	Print(screen, x+bar, y, percentWidth, fmt.Sprintf("%4d%%", int(math.Round(p.percent*100))), th.Text)
}

// InputHandler takes ← →, Enter and Space.
func (p *Progress) InputHandler() func(event *tcell.EventKey, setFocus func(p tview.Primitive)) {
	start := func() {
		if p.percent >= 1 {
			p.percent = 0
		}
		p.setRunning(true)
	}
	return p.WrapInputHandler(func(event *tcell.EventKey, setFocus func(p tview.Primitive)) {
		switch event.Key() {
		case tcell.KeyLeft:
			p.setRunning(false)
			p.percent = max(0, p.percent-0.1)
		case tcell.KeyRight:
			p.setRunning(false)
			p.percent = min(1, p.percent+0.1)
		case tcell.KeyEnter:
			start()
		case tcell.KeyRune:
			if event.Rune() == ' ' {
				start()
			}
		}
	})
}
