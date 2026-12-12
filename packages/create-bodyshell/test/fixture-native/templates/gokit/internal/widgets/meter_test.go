package widgets

import "testing"

func TestTheMeterDrawsItsValue(t *testing.T) {
	if Meter(0.5) == "" {
		t.Fatal("a meter draws something")
	}
}
