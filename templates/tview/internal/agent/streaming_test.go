package agent

import "testing"

func TestStreamingText(t *testing.T) {
	same(t, "while it comes", StreamingView(unicode, "I'll rename the module, then run the tests.", 30, true),
		"I'll rename the module, then", "run the tests.▍")
	same(t, "once it came", StreamingView(unicode, "I'll rename it.", 30, false), "I'll rename it.")
	same(t, "ASCII", StreamingView(ascii, "Hello", 30, true), "Hello_")
	same(t, "a fenced block of code", StreamingView(unicode, "Here:\n```rust\npub enum Theme {\n    Light", 40, true),
		"Here:", "  rust", "  1  pub enum Theme {", "  2      Light▍")
	same(t, "nothing yet", StreamingView(unicode, "", 30, true), "▍")
	same(t, "a closed block and text after it", StreamingView(unicode, "```\nx\n```\nDone.", 30, false), "  1  x", "Done.")
}
