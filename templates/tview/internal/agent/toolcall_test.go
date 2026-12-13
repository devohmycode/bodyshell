package agent

import (
	"strings"
	"testing"
	"time"

	"bodyshell/internal/theme"
)

func TestToolCall(t *testing.T) {
	call := ToolCall{ID: "c1", Name: "read_file", Summary: "src/settings.rs", Mark: MarkDone, Took: 200 * time.Millisecond}
	same(t, "unicode", ToolCallView(unicode, call, false, 40, false, 0, false), row("✓ read_file  src/settings.rs", "0.2 s", 40))
	same(t, "ascii", ToolCallView(ascii, call, false, 40, false, 0, false), row("+ read_file  src/settings.rs", "0.2 s", 40))
	running := call
	running.Mark, running.Since = MarkRunning, t0.Add(-1500*time.Millisecond)
	same(t, "running", ToolCallView(unicode, running, false, 40, false, 0, false), row("● read_file  src/settings.rs", "1.5 s", 40))

	edit := ToolCall{Name: "edit_file", Summary: "src/settings.rs", Mark: MarkDone, Took: 100 * time.Millisecond,
		Asked: true, Answer: AllowOnce, Result: Result{Diff: &Diff{Path: "src/settings.rs", Lines: []DiffLine{
			{Removed, 13, "a"}, {Added, 13, "b"}}}}}
	same(t, "unfolded with its diff", ToolCallView(unicode, edit, true, 70, false, 0, false),
		row("✓ edit_file  src/settings.rs  +1 -1", "allowed once · 0.1 s", 70),
		"    src/settings.rs", "    13 - a", "    13 + b")
	same(t, "a narrow line: the summary is cut, the right part stays", ToolCallView(unicode, edit, false, 46, false, 0, false),
		row("✓ edit_file  src…  +1 -1", "allowed once · 0.1 s", 46))
	fits(t, "narrower still", ToolCallView(unicode, edit, false, 30, false, 0, false), 30)

	many := ToolCall{Name: "run_tests", Mark: MarkDone, Result: Result{Text: strings.Repeat("ok\n", 20)}}
	lines := plainText(ToolCallView(unicode, many, true, 40, false, 0, false))
	if len(lines) != 1+12+1 || lines[13] != "    … 8 more lines" {
		t.Errorf("twelve lines at most: %q", lines)
	}
	if lines := plainText(ToolCallView(ascii, many, true, 40, false, 0, false)); lines[13] != "    ... 8 more lines" {
		t.Errorf("ascii: %q", lines[13])
	}
	code := ToolCall{Name: "read_file", Args: "path: src/settings.rs", Mark: MarkDone, Result: Result{Code: &Code{Language: "rust", Lines: []string{"x"}}}}
	same(t, "unfolded with its arguments and its code", ToolCallView(unicode, code, true, 40, false, 0, false)[1:],
		"    path: src/settings.rs", "    rust", "    1  x")
	denied := ToolCall{Name: "edit_file", Mark: MarkCancelled, Asked: true, Answer: Deny}
	if got := plainText(ToolCallView(unicode, denied, false, 40, false, 0, false))[0]; !strings.HasPrefix(got, "– edit_file") || !strings.Contains(got, "denied") {
		t.Errorf("a denied call: %q", got)
	}
	selected := ToolCallView(unicode, call, false, 40, true, 0, false)
	if fg, bg, _ := paint(t, selected).style(39, 0).Decompose(); fg != unicode.Theme.Color(theme.Background) || bg != unicode.Theme.Color(theme.Accent) ||
		selected[0].String() != row("✓ read_file  src/settings.rs", "0.2 s", 40) {
		t.Errorf("the selected line is drawn whole, background on accent: %q", selected[0].String())
	}
	asking := ToolCall{ID: "c2", Name: "edit_file", Touches: "src/settings.rs  +1 -1", Asked: true, Mark: MarkRunning}
	if !strings.Contains(ToolCallView(unicode, asking, false, 54, false, 0, true)[0].String(), "Allow edit_file?") {
		t.Error("a call waiting for an answer is drawn as its approval")
	}
}

func TestAToolCallInFrench(t *testing.T) {
	done := ToolCall{Name: "x", Mark: MarkDone, Answer: AllowAlways, Asked: true}
	if got := ToolCallView(french, done, false, 60, false, 0, false)[0].String(); !strings.Contains(got, "toujours autorisé") {
		t.Errorf("tool call: %q", got)
	}
}
