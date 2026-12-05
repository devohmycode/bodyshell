package agent

import (
	"sort"
	"time"
)

// Clock tells the time and calls a function after a while, in the app's loop. The app runs on RealClock; tests run
// the page and the demo on a ManualClock, which moves only when they say.
type Clock interface {
	Now() time.Time
	// After calls f once d has passed, in the app's loop.
	After(d time.Duration, f func())
}

// RealClock is the system's clock. Queue runs a function in the app's loop and draws the screen afterwards: tview's
// Application.QueueUpdateDraw, which the page gets from its context.
type RealClock struct {
	Queue func(f func())
}

// Now is the current time.
func (RealClock) Now() time.Time { return time.Now() }

// After calls f in the app's loop once d has passed.
func (c RealClock) After(d time.Duration, f func()) {
	time.AfterFunc(d, func() {
		if c.Queue != nil {
			c.Queue(f)
		}
	})
}

// ManualClock is a clock for tests: its time moves only through Next, Step and Advance, which hand back, or call,
// the functions that fall due, in order.
type ManualClock struct {
	now    time.Time
	timers []timer
	seq    int
}

type timer struct {
	at  time.Time
	seq int
	f   func()
}

// NewManualClock makes a clock standing at start.
func NewManualClock(start time.Time) *ManualClock { return &ManualClock{now: start} }

// Now is the clock's time.
func (c *ManualClock) Now() time.Time { return c.now }

// After records f for later: the test calls it when it moves the clock.
func (c *ManualClock) After(d time.Duration, f func()) {
	c.seq++
	c.timers = append(c.timers, timer{at: c.now.Add(d), seq: c.seq, f: f})
}

// Pending is the number of functions waiting.
func (c *ManualClock) Pending() int { return len(c.timers) }

// Next moves the clock to the first function due and returns it, without calling it; false when none waits.
func (c *ManualClock) Next() (func(), bool) {
	if len(c.timers) == 0 {
		return nil, false
	}
	c.sort()
	t := c.timers[0]
	c.timers = c.timers[1:]
	if t.at.After(c.now) {
		c.now = t.at
	}
	return t.f, true
}

// Step moves the clock to the first function due and calls it; false when none waits.
func (c *ManualClock) Step() bool {
	f, ok := c.Next()
	if ok {
		f()
	}
	return ok
}

// Advance moves the clock on by d and returns the functions due by then, in order, without calling them.
func (c *ManualClock) Advance(d time.Duration) []func() {
	end := c.now.Add(d)
	var due []func()
	for {
		c.sort()
		if len(c.timers) == 0 || c.timers[0].at.After(end) {
			break
		}
		f, _ := c.Next()
		due = append(due, f)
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
