package components

import (
	"testing"

	"charm.land/bubbles/v2/spinner"
)

func TestTheSpinnerStartsAndStops(t *testing.T) {
	s := NewSpinner()
	if s.Running() || s.View(dark) != " " {
		t.Fatal("a spinner starts stopped, as a blank cell")
	}
	cmd, ok := s.HandleKey(press("enter"))
	if !ok || cmd == nil || !s.Running() {
		t.Fatal("Enter starts it and its first tick")
	}
	first := plain(s.View(dark))
	tick, isTick := cmd().(spinner.TickMsg)
	if !isTick {
		t.Fatal("the command is the spinner's tick")
	}
	if next := s.Update(tick); next == nil {
		t.Fatal("a turning spinner asks for the next tick")
	}
	if plain(s.View(dark)) == first {
		t.Error("a tick shows the next frame")
	}
	if f := plain(s.View(ascii)); f != "/" && f != "|" && f != "-" && f != "\\" {
		t.Errorf("ASCII frames: %q", f)
	}
	if _, ok := s.HandleKey(press("space")); !ok || s.Running() {
		t.Fatal("Space stops it")
	}
	if s.Update(tick) != nil {
		t.Fatal("a stopped spinner does not turn")
	}
}
