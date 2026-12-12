package widgets

import (
	"example.com/bars/v2"

	"gokit/internal/theme"
)

// Gauge draws a value between 0 and 1 as a dial in the accent.
func Gauge(value float64) string { return bars.Dial(value, theme.Accent) }
