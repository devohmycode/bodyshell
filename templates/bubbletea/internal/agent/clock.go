package agent

import (
	"sort"
	"time"

	tea "charm.land/bubbletea/v2"
)

// Clock tells the time and delivers a message after a while. The app runs on RealClock; tests run the page and the
// demo on a ManualClock, which moves only when they say.
type Clock interface {
	Now() time.Time
	// After returns the command that delivers msg once d has passed.
	After(d time.Duration, msg tea.Msg) tea.Cmd
}

// RealClock is the system's clock, through Bubble Tea's timer.
type RealClock struct{}

// Now is the current time.
func (RealClock) Now() time.Time { return time.Now() }

// After delivers msg after d.
func (RealClock) After(d time.Duration, msg tea.Msg) tea.Cmd {
	return tea.Tick(d, func(time.Time) tea.Msg { return msg })
}

// ManualClock is a clock for tests: its time moves only through Next and Advance, which hand back the messages that
// fall due, in order, for the test to send to the model.
type ManualClock struct {
	now    time.Time
	timers []timer
	seq    int
}

type timer struct {
	at  time.Time
	seq int
	msg tea.Msg
}

// NewManualClock makes a clock standing at start.
func NewManualClock(start time.Time) *ManualClock { return &ManualClock{now: start} }

// Now is the clock's time.
func (c *ManualClock) Now() time.Time { return c.now }

// After records msg for later; the command it returns does nothing, as the test delivers the message itself.
func (c *ManualClock) After(d time.Duration, msg tea.Msg) tea.Cmd {
	c.seq++
	c.timers = append(c.timers, timer{at: c.now.Add(d), seq: c.seq, msg: msg})
	return nil
}

// Pending is the number of messages waiting.
func (c *ManualClock) Pending() int { return len(c.timers) }

// Next moves the clock to the first message due and returns it; false when none waits.
func (c *ManualClock) Next() (tea.Msg, bool) {
	if len(c.timers) == 0 {
		return nil, false
	}
	c.sort()
	t := c.timers[0]
	c.timers = c.timers[1:]
	if t.at.After(c.now) {
		c.now = t.at
	}
	return t.msg, true
}

// Advance moves the clock on by d and returns the messages due by then, in order.
func (c *ManualClock) Advance(d time.Duration) []tea.Msg {
	end := c.now.Add(d)
	var due []tea.Msg
	for {
		c.sort()
		if len(c.timers) == 0 || c.timers[0].at.After(end) {
			break
		}
		msg, _ := c.Next()
		due = append(due, msg)
	}
	c.now = end
	return due
}

func (c *ManualClock) sort() {
	sort.SliceStable(c.timers, func(i, j int) bool {
		if c.timers[i].at.Equal(c.timers[j].at) {
			return c.timers[i].seq < c.timers[j].seq
		}
		return c.timers[i].at.Before(c.timers[j].at)
	})
}
