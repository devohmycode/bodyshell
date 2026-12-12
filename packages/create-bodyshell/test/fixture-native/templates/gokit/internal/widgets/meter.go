// Package widgets holds the widgets, one file each.
package widgets

import (
	"example.com/bars/v2"

	"gokit/internal/theme"
)

// Meter draws a value between 0 and 1 as a bar in the accent.
func Meter(value float64) string { return bars.Draw(value, theme.Accent) }
