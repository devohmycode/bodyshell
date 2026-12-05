package components

import "testing"

func TestASpinnerTurnsWhileItRuns(t *testing.T) {
	th := dark()
	var toggles []bool
	spinner := NewSpinner(th).SetText("Stopped.").SetToggleFunc(func(running bool) { toggles = append(toggles, running) })
	s := newStage(t, 20, 1).draw(spinner).want("  Stopped.")
	spinner.Advance()
	if spinner.Running() || spinner.Frame() != 0 {
		t.Fatal("a stopped spinner does not turn")
	}

	s.focus(spinner)
	s.press(spinner, "enter")
	if !spinner.Running() || len(toggles) != 1 || !toggles[0] {
		t.Fatal("Enter starts the spinner and tells its owner")
	}
	spinner.SetText("Working…")
	s.draw(spinner).want("⣾ Working…")
	if fg, _, _ := s.style(0, 0); fg != accent {
		t.Errorf("the mark is in the accent colour, got %v", fg)
	}
	// The owner calls Advance at regular times: each call shows the next frame, round the frames.
	for i, frame := range []string{"⣽", "⣻", "⢿", "⡿", "⣟", "⣯", "⣷", "⣾"} {
		spinner.Advance()
		if got := []rune(s.draw(spinner).line(0))[0]; string(got) != frame {
			t.Fatalf("frame %d is %q, want %q", i+1, got, frame)
		}
	}
	s.press(spinner, "x", "space")
	if spinner.Running() || len(toggles) != 2 || toggles[1] {
		t.Fatal("Space stops it; another key does nothing")
	}
	s.draw(spinner).want("  Working…") // no mark while it is stopped

	// In ASCII the frames are | / - \, as many as in Unicode.
	*th = *ascii()
	spinner.SetText("Working...")
	s.press(spinner, "enter").draw(spinner).want("| Working...")
	spinner.Advance()
	s.draw(spinner).want("/ Working...")
	s.plainASCII()
}
