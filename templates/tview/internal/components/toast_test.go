package components

import (
	"strings"
	"testing"

	"github.com/gdamore/tcell/v2"
)

func TestAToastStandsInTheCornerAndGoesAwayWhenItsTimeIsUp(t *testing.T) {
	th := dark()
	toast := NewToast(th)
	s := newStage(t, 40, 8)
	toast.Draw(s.screen, 37, 5, 30)
	s.screen.Show()
	if strings.TrimSpace(s.text()) != "" || toast.Visible() {
		t.Fatal("nothing shows before Show")
	}
	first := toast.Show("Saved.", Success)
	if !toast.Visible() || toast.Text() != "Saved." {
		t.Fatal("Show puts the message on screen")
	}
	toast.Draw(s.screen, 37, 5, 30)
	s.screen.Show()
	s.contains("┌────────┐", "│ Saved. │", "└────────┘")
	if got := s.line(5); len([]rune(got)) != 38 || !strings.HasSuffix(got, "┘") {
		t.Errorf("the bottom right corner stands on the cell asked for: %q", got)
	}
	if fg, bg, _ := s.style(28, 3); fg != tcell.GetColor("#5fc49a") || bg != surface {
		t.Errorf("the border of a success is in the success colour, on the surface: %v on %v", fg, bg)
	}

	// A long message wraps; a failure has its own colour; a new one replaces the one on screen.
	second := toast.Show("The settings could not be saved: the folder is read-only.", Failure)
	s.screen.Clear()
	toast.Draw(s.screen, 37, 6, 30)
	s.screen.Show()
	s.contains("│ The settings could not be  │", "│ saved: the folder is       │", "│ read-only.                 │").lacks("Saved.")
	if fg, _, _ := s.style(8, 2); fg != tcell.GetColor("#ee8077") {
		t.Errorf("the border of a failure is in the danger colour, got %v", fg)
	}
	toast.Expire(first)
	if !toast.Visible() {
		t.Fatal("the time of the first one does not take the second away")
	}
	toast.Expire(second)
	if toast.Visible() {
		t.Fatal("Expire takes the notification away")
	}

	*th = *ascii()
	toast.Show("Saved.", Info)
	s.screen.Clear()
	toast.Draw(s.screen, 37, 5, 30)
	s.screen.Show()
	s.contains("+--------+", "| Saved. |")
	s.plainASCII()
}
