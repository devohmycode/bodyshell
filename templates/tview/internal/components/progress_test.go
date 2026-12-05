package components

import (
	"math"
	"testing"
)

func TestAProgressBarChangesWithTheArrowsAndRunsToTheEnd(t *testing.T) {
	th := dark()
	var runs []bool
	bar := NewProgress(th, 0.4).SetRunFunc(func(running bool) { runs = append(runs, running) })
	if bar.Width() != 40 {
		t.Fatalf("Width() = %d, want 40", bar.Width())
	}
	s := newStage(t, 40, 1).draw(bar).want("██████████████░░░░░░░░░░░░░░░░░░░░░  40%")
	if fg, _, _ := s.style(0, 0); fg != accent {
		t.Errorf("the full part is in the accent colour, got %v", fg)
	}
	if fg, _, _ := s.style(20, 0); fg == accent {
		t.Error("the empty part is not")
	}

	near := func(want float64) bool { return math.Abs(bar.Percent()-want) < 0.001 }
	s.focus(bar)
	s.press(bar, "right").draw(bar)
	if !near(0.5) {
		t.Fatalf("→ adds a tenth, got %v", bar.Percent())
	}
	s.contains(" 50%")
	s.press(bar, "left", "left", "left", "left", "left", "left")
	if !near(0) {
		t.Fatalf("← takes a tenth off, down to nothing: %v", bar.Percent())
	}
	s.draw(bar).want("░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   0%")

	// Enter runs the bar: the owner calls Advance at regular times, until the bar stops at the end.
	bar.Advance()
	if !near(0) {
		t.Fatal("a bar that does not run does not move on")
	}
	s.press(bar, "enter")
	if !bar.Running() || len(runs) != 1 || !runs[0] {
		t.Fatal("Enter runs the bar and tells its owner")
	}
	for range 19 {
		bar.Advance()
	}
	if !near(0.95) || !bar.Running() {
		t.Fatalf("each step adds five hundredths: %v", bar.Percent())
	}
	bar.Advance()
	if !near(1) || bar.Running() || len(runs) != 2 || runs[1] {
		t.Fatalf("the bar stops at the end and tells its owner: %v, %v", bar.Percent(), runs)
	}
	s.draw(bar).want("███████████████████████████████████ 100%")
	s.press(bar, "space")
	if !near(0) || !bar.Running() {
		t.Fatal("Space at the end runs the bar again from nothing")
	}
	s.press(bar, "right")
	if bar.Running() || !near(0.1) {
		t.Fatal("changing the bar by hand stops it")
	}

	*th = *ascii()
	s.draw(bar).want("####-------------------------------  10%")
	s.plainASCII()
}
