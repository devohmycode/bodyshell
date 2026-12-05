package components

import (
	"strings"
	"testing"
)

func TestTheProgressBarMovesWithTheArrowsAndRuns(t *testing.T) {
	p := NewProgress(0.4)
	view := p.View(dark, 30)
	has(t, view, "40%", "█", "░")
	widthAtMost(t, view, 30)
	if !strings.Contains(plain(p.View(ascii, 30)), "#") {
		t.Error("ASCII fills with #")
	}
	p.HandleKey(press("right"))
	p.HandleKey(press("right"))
	if p.Percent < 0.59 || p.Percent > 0.61 {
		t.Fatalf("→ adds a tenth, got %v", p.Percent)
	}
	p.HandleKey(press("left"))
	cmd, ok := p.HandleKey(press("enter"))
	if !ok || cmd == nil || !p.Running() {
		t.Fatal("Enter runs the bar")
	}
	for range 20 {
		p.Update(ProgressTickMsg{id: p.id})
	}
	if p.Percent != 1 || p.Running() {
		t.Fatalf("the bar stops at the end, got %v", p.Percent)
	}
	has(t, p.View(dark, 30), "100%")
	other := NewProgress(0)
	other.HandleKey(press("space"))
	other.Update(ProgressTickMsg{id: p.id})
	if other.Percent != 0 {
		t.Fatal("a bar ignores the ticks of another one")
	}
}
