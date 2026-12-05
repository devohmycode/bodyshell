package agent

import (
	"strings"
	"testing"
	"time"

	"github.com/gdamore/tcell/v2"
	"github.com/rivo/tview"

	"bodyshell/internal/components"
	"bodyshell/internal/i18n"
	"bodyshell/internal/theme"
)

// unicode draws in the dark theme in truecolor; ascii, with ASCII symbols and no colour. Both in English, at t0.
var (
	unicode = Look{Theme: theme.New(true, theme.TrueColor, theme.SymbolsFor(false)), Cat: i18n.For(i18n.EN), Now: t0}
	ascii   = Look{Theme: theme.New(true, theme.NoColor, theme.SymbolsFor(true)), Cat: i18n.For(i18n.EN), Now: t0}
)

// canvas is tcell's simulation screen: the components are drawn on it as the app draws them, and the tests read
// its cells.
type canvas struct {
	t      *testing.T
	screen tcell.SimulationScreen
	w, h   int
}

func newCanvas(t *testing.T, w, h int) *canvas {
	t.Helper()
	screen := tcell.NewSimulationScreen("UTF-8")
	if err := screen.Init(); err != nil {
		t.Fatal(err)
	}
	screen.SetSize(w, h)
	t.Cleanup(screen.Fini)
	return &canvas{t: t, screen: screen, w: w, h: h}
}

// paint draws lines one under the other on a screen wider than the lines should be, so that a line too wide shows.
func paint(t *testing.T, lines []Line) *canvas {
	t.Helper()
	c := newCanvas(t, 140, max(1, len(lines)))
	for y, ln := range lines {
		ln.Draw(c.screen, 0, y, c.w)
	}
	c.screen.Show()
	return c
}

// draw draws a primitive over the whole screen.
func (c *canvas) draw(p tview.Primitive) *canvas {
	c.screen.Clear()
	p.SetRect(0, 0, c.w, c.h)
	p.Draw(c.screen)
	c.screen.Show()
	return c
}

// rows is what the screen shows, row by row, without the blanks at the end of each row.
func (c *canvas) rows() []string {
	cells, w, h := c.screen.GetContents()
	out := make([]string, h)
	for y := range h {
		var b strings.Builder
		for x := range w {
			if runes := cells[y*w+x].Runes; len(runes) > 0 {
				b.WriteString(string(runes))
			} else {
				b.WriteByte(' ')
			}
		}
		out[y] = strings.TrimRight(b.String(), " ")
	}
	return out
}

func (c *canvas) style(x, y int) tcell.Style {
	cells, w, _ := c.screen.GetContents()
	return cells[y*w+x].Style
}

// same fails unless the lines, drawn on the screen, show these rows.
func same(t *testing.T, what string, lines []Line, want ...string) {
	t.Helper()
	got := paint(t, lines).rows()
	if len(lines) == 0 {
		got = nil
	}
	if strings.Join(got, "\n") != strings.Join(want, "\n") {
		t.Errorf("%s:\n got %q\nwant %q", what, got, want)
	}
}

// fits fails when a line is wider than the width.
func fits(t *testing.T, what string, lines []Line, width int) {
	t.Helper()
	for _, ln := range lines {
		if w := ln.Width(); w > width {
			t.Errorf("%s: a line is %d cells wide, %d at most: %q", what, w, width, ln.String())
		}
	}
}

// plainText is the text of each line.
func plainText(lines []Line) []string {
	out := make([]string, len(lines))
	for i, ln := range lines {
		out[i] = strings.TrimRight(ln.String(), " ")
	}
	return out
}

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

func TestCodeBlock(t *testing.T) {
	code := Code{Language: "rust", Lines: []string{"pub enum Theme {", "    System,", "}"}}
	same(t, "unicode", CodeView(unicode, code, 40, false), "rust", "1  pub enum Theme {", "2      System,", "3  }")
	same(t, "ascii while it comes", CodeView(ascii, code, 40, true), "rust", "1  pub enum Theme {", "2      System,", "3  }_")
	long := Code{Lines: []string{strings.Repeat("x", 60)}}
	got := CodeView(unicode, long, 20, false)
	same(t, "a long line is cut", got, "1  "+strings.Repeat("x", 16)+"…")
	fits(t, "code", got, 20)
	if got := plainText(CodeView(ascii, long, 20, false)); !strings.HasSuffix(got[0], "...") {
		t.Errorf("ASCII cuts with ...: %q", got[0])
	}
	c := paint(t, CodeView(unicode, code, 40, false))
	if fg, _, _ := c.style(0, 1).Decompose(); fg != unicode.Theme.Color(theme.TextMuted) {
		t.Errorf("the line numbers are muted, got %v", fg)
	}
}

func TestDiff(t *testing.T) {
	d := Diff{Path: "src/settings.rs", Lines: []DiffLine{
		{Kept, 12, "pub struct Settings {"}, {Removed, 13, "    pub theme: String,"},
		{Added, 13, "    pub theme: Theme,"}, {Kept, 14, "    pub language: String,"},
	}}
	want := []string{"src/settings.rs  +1 -1", "12   pub struct Settings {", "13 -     pub theme: String,",
		"13 +     pub theme: Theme,", "14       pub language: String,"}
	same(t, "unicode", DiffView(unicode, d, 60, true), want...)
	same(t, "ascii", DiffView(ascii, d, 60, true), want...)
	same(t, "without the counts", DiffView(unicode, d, 60, false)[:1], "src/settings.rs")
	if a, r := d.Counts(); a != 1 || r != 1 {
		t.Errorf("counts %d %d", a, r)
	}
	fits(t, "narrow diff", DiffView(unicode, d, 16, true), 16)
	c := paint(t, DiffView(unicode, d, 60, true))
	if fg, _, _ := c.style(0, 3).Decompose(); fg != unicode.Theme.Color(theme.Success) {
		t.Errorf("an added line is in the success colour, got %v", fg)
	}
	if fg, _, _ := c.style(0, 2).Decompose(); fg != unicode.Theme.Color(theme.Danger) {
		t.Errorf("a removed line is in the danger colour, got %v", fg)
	}
}

func TestPlan(t *testing.T) {
	tasks := []Task{{"Read the module", MarkDone}, {"Rename it", MarkRunning}, {"Run the tests", MarkWaiting},
		{"Ask", MarkFailed}, {"Skip", MarkCancelled}}
	same(t, "unicode", PlanView(unicode, tasks, 40),
		"Plan 1/5", "  ✓ Read the module", "  ● Rename it", "  ○ Run the tests", "  ✗ Ask", "  – Skip")
	same(t, "ascii", PlanView(ascii, tasks, 40),
		"Plan 1/5", "  + Read the module", "  * Rename it", "  o Run the tests", "  x Ask", "  - Skip")
	c := paint(t, PlanView(unicode, tasks, 40))
	for row, colour := range map[int]string{1: theme.Success, 2: theme.Accent, 3: theme.TextMuted, 4: theme.Danger, 5: theme.TextMuted} {
		if fg, _, _ := c.style(2, row).Decompose(); fg != unicode.Theme.Color(colour) {
			t.Errorf("the mark of row %d is %v, want %s", row, fg, colour)
		}
	}
	same(t, "a long task wraps under its text", PlanView(unicode, []Task{{"Rename the module and its tests", MarkWaiting}}, 20),
		"Plan 0/1", "  ○ Rename the", "    module and its", "    tests")
}

func TestReasoning(t *testing.T) {
	b := Block{Kind: ReasoningBlock, Text: "The field is read in two places.", Since: t0.Add(-3 * time.Second)}
	same(t, "while it thinks", ReasoningView(unicode, b, 40, false), "Thinking… 3 s")
	same(t, "ascii", ReasoningView(ascii, b, 40, false), "Thinking... 3 s")
	b.Ended, b.Took = true, 4*time.Second
	same(t, "folded", ReasoningView(unicode, b, 40, false), "▸ Thought for 4 s")
	b.Open = true
	same(t, "unfolded", ReasoningView(unicode, b, 40, false), "▾ Thought for 4 s", "  The field is read in two places.")
	same(t, "ascii unfolded", ReasoningView(ascii, b, 40, true), "v Thought for 4 s", "  The field is read in two places.")
	c := paint(t, ReasoningView(ascii, b, 40, true))
	if _, _, attributes := c.style(0, 0).Decompose(); attributes&tcell.AttrReverse == 0 {
		t.Error("the line under the cursor is in reverse video without colours")
	}
}

// row is a line with a left part and a right part, width cells wide.
func row(left, right string, width int) string {
	return left + strings.Repeat(" ", width-components.Width(left)-components.Width(right)) + right
}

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
}

func TestApproval(t *testing.T) {
	call := ToolCall{ID: "c2", Name: "edit_file", Touches: "src/settings.rs  +1 -1", Asked: true, Mark: MarkRunning}
	same(t, "unicode", ApprovalView(unicode, call, 52, 0, true),
		"┌ Allow edit_file? ───────────────────── low risk ─┐",
		"│ src/settings.rs  +1 -1                           │",
		"│ [ Allow once ]  [ Always allow ]  [ Deny ]       │",
		"└──────────────────────────────────────────────────┘")
	call.Risk = RiskHigh
	same(t, "ascii, high risk", ApprovalView(ascii, call, 52, 2, false),
		"+ Allow edit_file? "+strings.Repeat("-", 20)+" high risk -+",
		"| src/settings.rs  +1 -1                           |",
		"| [ Allow once ]  [ Always allow ]  [ Deny ]       |",
		"+--------------------------------------------------+")
	narrow := ApprovalView(unicode, call, 30, 1, true)
	fits(t, "narrow card", narrow, 30)
	if len(narrow) < 5 {
		t.Errorf("the choices wrap when the card is narrow: %q", plainText(narrow))
	}

	c := paint(t, ApprovalView(unicode, call, 52, 1, true))
	if fg, _, _ := c.style(0, 0).Decompose(); fg != unicode.Theme.Color(theme.Warning) {
		t.Errorf("the border is in the warning colour, got %v", fg)
	}
	x := strings.Index(c.rows()[0], "high risk")
	if fg, _, _ := c.style(len([]rune(c.rows()[0][:x])), 0).Decompose(); fg != unicode.Theme.Color(theme.Danger) {
		t.Errorf("a high risk is in the danger colour, got %v", fg)
	}
	x = len([]rune(c.rows()[2][:strings.Index(c.rows()[2], "[ Always allow ]")]))
	if fg, bg, _ := c.style(x, 2).Decompose(); fg != unicode.Theme.Color(theme.Background) || bg != unicode.Theme.Color(theme.Accent) {
		t.Error("the choice under the cursor of a focused card is drawn as the focused row")
	}
	if _, bg, _ := paint(t, ApprovalView(unicode, call, 52, 1, false)).style(x, 2).Decompose(); bg != unicode.Theme.Color(theme.Surface) {
		t.Error("the choice under the cursor of a card without the focus is drawn as an inactive row")
	}
	answers := map[Answer]bool{}
	for _, s := range ApprovalView(unicode, call, 52, 0, true)[2] {
		if s.Answer != NoAnswer {
			answers[s.Answer] = strings.HasPrefix(s.Text, "[ ")
		}
	}
	if len(answers) != 3 || !answers[AllowOnce] || !answers[AllowAlways] || !answers[Deny] {
		t.Errorf("each choice names its answer, for a click: %v", answers)
	}
	if !strings.Contains(ToolCallView(unicode, call, false, 54, false, 0, true)[0].String(), "Allow edit_file?") {
		t.Error("a call waiting for an answer is drawn as its approval")
	}
}

// keyOn gives a key to a primitive, as the application does.
func keyOn(p tview.Primitive, key tcell.Key, r rune, mod tcell.ModMask) {
	p.InputHandler()(tcell.NewEventKey(key, r, mod), func(tview.Primitive) {})
}

func TestTheApprovalTakesItsKeys(t *testing.T) {
	var got []Answer
	a := NewApproval(func(answer Answer) { got = append(got, answer) })
	keyOn(a, tcell.KeyRight, 0, tcell.ModNone)
	keyOn(a, tcell.KeyRight, 0, tcell.ModNone)
	keyOn(a, tcell.KeyRight, 0, tcell.ModNone)
	if a.Choice != 2 {
		t.Fatalf("→ moves to the last choice and stays: %d", a.Choice)
	}
	keyOn(a, tcell.KeyLeft, 0, tcell.ModNone)
	keyOn(a, tcell.KeyEnter, 0, tcell.ModNone)
	keyOn(a, tcell.KeyRune, 'h', tcell.ModNone)
	keyOn(a, tcell.KeyRune, ' ', tcell.ModNone)
	for _, r := range "yanz" {
		keyOn(a, tcell.KeyRune, r, tcell.ModNone)
	}
	want := []Answer{AllowAlways, AllowOnce, AllowOnce, AllowAlways, Deny}
	if len(got) != len(want) {
		t.Fatalf("got %v, want %v", got, want)
	}
	for i := range want {
		if got[i] != want[i] {
			t.Fatalf("got %v, want %v", got, want)
		}
	}
	if !a.UsesUpDown() {
		t.Error("↑ ↓ stay on the card")
	}
}

func TestMessage(t *testing.T) {
	turn := Turn{Who: Assistant, Blocks: []Block{
		{Kind: ReasoningBlock, Ended: true, Took: 4 * time.Second},
		{Kind: TextBlock, Text: "I'll rename the module."},
		{Kind: NoteBlock, Note: NoteStopped},
	}}
	lines, spans := MessageView(unicode, turn, 40, MessageOptions{Selected: -1})
	same(t, "assistant", lines, "Assistant", "  ▸ Thought for 4 s", "  I'll rename the module.", "  Stopped.")
	if spans[1] != [2]int{2, 3} {
		t.Errorf("where the text block stands: %v", spans)
	}
	if _, _, attributes := paint(t, lines).style(0, 0).Decompose(); attributes&tcell.AttrBold == 0 {
		t.Error("Assistant is in bold")
	}
	you := Turn{Who: You, Blocks: []Block{{Kind: TextBlock, Text: "Show me."}}}
	youLines, _ := MessageView(ascii, you, 40, MessageOptions{Selected: -1})
	same(t, "you, ascii", youLines, "You", "  Show me.")
	youLines, _ = MessageView(unicode, you, 40, MessageOptions{Selected: -1})
	if fg, _, _ := paint(t, youLines).style(0, 0).Decompose(); fg != unicode.Theme.Color(theme.Accent) {
		t.Errorf("You is in the accent colour, got %v", fg)
	}
	failed := Turn{Who: Assistant, Blocks: []Block{{Kind: TextBlock, Text: "Hm"}, {Kind: NoteBlock, Note: NoteError, Text: "gone"}}}
	failedLines, _ := MessageView(unicode, failed, 40, MessageOptions{Selected: -1, Coming: true})
	same(t, "error, still coming", failedLines, "Assistant", "  Hm", "  Error: gone")
}

// sixTurns is a conversation of six messages, two lines each.
func sixTurns() Conversation {
	var c Conversation
	for i := range 6 {
		c = Apply(c, Message{Who: You, Text: strings.Repeat("word ", i+1)}, t0)
	}
	return c
}

func TestConversationFollowsLetsGoAndComesBack(t *testing.T) {
	conv := sixTurns()
	lines, where := ConversationLines(unicode, conv, 40, NoSelection)
	if len(lines) != 6*2+5 || where[Ref{5, 0}] != [2]int{5*2 + 5 + 1, len(lines)} {
		t.Fatalf("six turns of two lines and five blank lines: %d %v", len(lines), where[Ref{5, 0}])
	}
	look := unicode
	v := NewConversationView(&conv, func() Look { return look }, nil)
	c := newCanvas(t, 40, 4)
	if got := c.draw(v).rows(); got[3] != "  word word word word word word" {
		t.Fatalf("it follows the latest line: %q", got)
	}
	v.Scroll(-5)
	if v.Follow {
		t.Fatal("scrolling up lets go")
	}
	v.Arrived()
	if got := c.draw(v).rows(); !strings.HasSuffix(got[3], "↓ new") {
		t.Fatalf("something arrived: %q", got[3])
	}
	look = ascii
	if got := c.draw(v).rows(); !strings.HasSuffix(got[3], "v new") {
		t.Fatalf("ascii mark: %q", got[3])
	}
	look = unicode
	v.Scroll(100)
	if !v.Follow || v.Unseen {
		t.Fatal("back at the bottom it follows again")
	}
	v.Scroll(-3)
	v.End()
	if !v.Follow || v.Unseen {
		t.Fatal("End follows again")
	}
	v.Show(where[Ref{0, 0}])
	if v.Follow || v.Top != where[Ref{0, 0}][0] {
		t.Fatalf("showing a block above lets go: %+v", v)
	}
	for range 5 {
		v.Page(1)
	}
	if !v.Follow {
		t.Fatal("PgDn down to the bottom follows again")
	}

	empty := Conversation{}
	got := newCanvas(t, 40, 3).draw(NewConversationView(&empty, func() Look { return unicode }, nil)).rows()
	if strings.Join(got, "\n") != "Write a message below and press Enter: a\ndemo agent answers it with a sample\nexchange." {
		t.Fatalf("an empty conversation says what to do: %q", got)
	}
}

func TestTheConversationFoldsWithTheKeysAndTheMouse(t *testing.T) {
	conv := Conversation{}
	for _, e := range []Event{Message{Who: Assistant}, Reasoning{Text: "Hm."}, ReasoningEnd{}, Text{Piece: "Then."},
		ToolStart{ID: "c1", Name: "read_file", Summary: "a.rs"},
		ToolEnd{ID: "c1", Mark: MarkDone, Result: Result{Text: "fn main() {}"}, Took: time.Second}, Done{}} {
		conv = Apply(conv, e, t0)
	}
	var answered []Answer
	approval := NewApproval(func(a Answer) { answered = append(answered, a) })
	v := NewConversationView(&conv, func() Look { return unicode }, approval)
	c := newCanvas(t, 40, 8)
	v.Focus(func(tview.Primitive) {})
	if v.Cursor != (Ref{0, 2}) {
		t.Fatalf("the focus puts the cursor on the last block that folds: %+v", v.Cursor)
	}
	keyOn(v, tcell.KeyEnter, 0, tcell.ModNone)
	c.draw(v)
	if rows := c.rows(); rows[3] != row("  ✓ read_file  a.rs", "1.0 s", 40) || rows[4] != "      fn main() {}" {
		t.Fatalf("Enter unfolds the call:\n%s", strings.Join(rows, "\n"))
	}
	if _, bg, _ := c.style(2, 3).Decompose(); bg != unicode.Theme.Color(theme.Accent) {
		t.Error("the line under the cursor is drawn as the focused row")
	}
	keyOn(v, tcell.KeyRune, 'k', tcell.ModNone)
	keyOn(v, tcell.KeyRune, ' ', tcell.ModNone)
	if rows := c.draw(v).rows(); rows[1] != "  ▾ Thought for 1 s" || rows[2] != "    Hm." {
		t.Fatalf("k and Space unfold the reasoning:\n%s", strings.Join(rows, "\n"))
	}
	keyOn(v, tcell.KeyUp, 0, tcell.ModNone)
	if v.Cursor != (Ref{0, 0}) {
		t.Fatal("the cursor stops on the first block that folds")
	}

	// A click on the line of a block folds it; the wheel scrolls.
	click := func(x, y int) {
		h := v.MouseHandler()
		h(tview.MouseLeftDown, tcell.NewEventMouse(x, y, tcell.ButtonPrimary, tcell.ModNone), func(tview.Primitive) {})
		h(tview.MouseLeftClick, tcell.NewEventMouse(x, y, tcell.ButtonPrimary, tcell.ModNone), func(tview.Primitive) {})
	}
	click(10, 1)
	if conv.Turns[0].Blocks[0].Open {
		t.Fatal("a click on the reasoning's line folds it")
	}
	c.draw(v)
	if consumed, _ := v.MouseHandler()(tview.MouseScrollUp, tcell.NewEventMouse(5, 5, tcell.ButtonNone, tcell.ModNone), nil); !consumed {
		t.Fatal("the wheel scrolls the conversation")
	}

	// A click on a choice of an approval answers.
	conv = Apply(Apply(conv, ToolStart{ID: "c2", Name: "edit_file"}, t0), Ask{ID: "c2", Tool: "edit_file", Touches: "a.rs  +1 -1"}, t0)
	v.End()
	rows := c.draw(v).rows()
	for y, r := range rows {
		if x := strings.Index(r, "[ Deny ]"); x >= 0 {
			click(len([]rune(r[:x]))+2, y)
		}
	}
	if len(answered) != 1 || answered[0] != Deny {
		t.Fatalf("a click on Deny answers Deny: %v\n%s", answered, strings.Join(rows, "\n"))
	}
}

func TestComposer(t *testing.T) {
	state := StateReady
	var sent []string
	look := unicode
	c := NewComposer(func() Look { return look }, func() State { return state }, func(text string) { sent = append(sent, text) })
	cv := newCanvas(t, 30, 1)
	if got := cv.draw(c).rows()[0]; got != "> Write a message" {
		t.Fatalf("the prompt and the placeholder: %q", got)
	}
	if fg, _, _ := cv.style(0, 0).Decompose(); fg != unicode.Theme.Color(theme.Accent) {
		t.Errorf("the prompt is in the accent colour, got %v", fg)
	}
	if fg, _, _ := cv.style(2, 0).Decompose(); fg != unicode.Theme.Color(theme.TextMuted) {
		t.Errorf("the placeholder is muted, got %v", fg)
	}
	if !c.TakesText() || !c.UsesUpDown() {
		t.Fatal("the composer takes letters, digits and ?, and ↑ ↓")
	}
	for _, r := range "q?2" {
		keyOn(c, tcell.KeyRune, r, tcell.ModNone)
	}
	if c.GetText() != "q?2" {
		t.Fatalf("letters, digits and ? are text: %q", c.GetText())
	}
	for range 7 {
		keyOn(c, tcell.KeyCtrlJ, 0, tcell.ModCtrl)
		keyOn(c, tcell.KeyRune, 'x', tcell.ModNone)
	}
	if n := strings.Count(c.GetText(), "\n"); n != 7 {
		t.Fatalf("Ctrl+J adds a line: %d", n)
	}
	keyOn(c, tcell.KeyEnter, 0, tcell.ModAlt)
	if n := strings.Count(c.GetText(), "\n"); n != 8 {
		t.Fatalf("Alt+Enter adds a line: %d", n)
	}
	if h := c.Height(30); h != composerLines {
		t.Fatalf("the composer grows to five lines, then scrolls: %d", h)
	}
	keyOn(c, tcell.KeyEnter, 0, tcell.ModNone)
	if len(sent) != 1 || !strings.HasPrefix(sent[0], "q?2\nx") || c.GetText() != "" || c.Height(30) != 1 {
		t.Fatalf("Enter sends the message and empties the composer: %q, left %q", sent, c.GetText())
	}
	keyOn(c, tcell.KeyUp, 0, tcell.ModNone)
	if c.GetText() != sent[0] {
		t.Fatalf("↑ in an empty composer brings back the last message: %q", c.GetText())
	}
	c.SetText("", false)

	state = StateWaitingApproval
	look = ascii
	if got := cv.draw(c).rows()[0]; got != "> Waiting for your answer..." {
		t.Fatalf("while the agent waits, the composer says why: %q", got)
	}
	keyOn(c, tcell.KeyRune, 'z', tcell.ModNone)
	c.PasteHandler()("pasted", func(tview.Primitive) {})
	if c.GetText() != "" || c.TakesText() {
		t.Fatalf("no text while the agent answers: %q", c.GetText())
	}
	state = StateWriting
	if got := cv.draw(c).rows()[0]; got != ">" {
		t.Fatalf("while it writes, the composer is empty: %q", got)
	}
	if c.Height(30) != 1 {
		t.Fatal("an empty composer is one line")
	}
}

func TestStatusLine(t *testing.T) {
	c := Conversation{Used: 12_400, Limit: 200_000, State: StateWaitingApproval}
	same(t, "unicode", []Line{StatusLine(unicode, DemoModel, c, 60)}, "demo-model · 12.4k / 200k (6%) · waiting for approval")
	same(t, "ascii", []Line{StatusLine(ascii, DemoModel, c, 60)}, "demo-model - 12.4k / 200k (6%) - waiting for approval")
	c.State = StateWriting
	same(t, "writing, ascii", []Line{StatusLine(ascii, DemoModel, c, 60)}, "demo-model - 12.4k / 200k (6%) - writing...")
	meter := func(used int) tcell.Color {
		c.Used = used
		r := paint(t, []Line{StatusLine(unicode, DemoModel, c, 60)})
		text := r.rows()[0]
		fg, _, _ := r.style(len([]rune(text[:strings.Index(text, "/")]))-2, 0).Decompose()
		return fg
	}
	if fg := meter(190_000); fg != unicode.Theme.Color(theme.Danger) {
		t.Errorf("the meter turns to danger from 95 %%: %v", fg)
	}
	if fg := meter(160_000); fg != unicode.Theme.Color(theme.Warning) {
		t.Errorf("the meter turns to warning from 80 %%: %v", fg)
	}
	if fg := meter(12_400); fg != unicode.Theme.Color(theme.TextMuted) {
		t.Errorf("the meter is muted below 80 %%: %v", fg)
	}
	same(t, "no limit yet", []Line{StatusLine(unicode, DemoModel, Conversation{}, 60)}, "demo-model · ready")
	fits(t, "narrow", []Line{StatusLine(unicode, DemoModel, c, 20)}, 20)
	for s, want := range map[State]string{StateThinking: "thinking…", StateRunningTool: "running a tool…", StateStopped: "stopped", StateError: "error"} {
		if got := StatusLine(unicode, DemoModel, Conversation{State: s}, 60).String(); !strings.HasSuffix(got, want) {
			t.Errorf("state %v: %q", s, got)
		}
	}
}

func TestNumbers(t *testing.T) {
	for n, want := range map[int]string{950: "950", 12_400: "12.4k", 200_000: "200k", 18_250: "18.2k"} {
		if got := Tokens(n); got != want {
			t.Errorf("Tokens(%d) = %q, want %q", n, got, want)
		}
	}
	for d, want := range map[time.Duration]string{200 * time.Millisecond: "0.2 s", 3400 * time.Millisecond: "3.4 s",
		12 * time.Second: "12 s", 125 * time.Second: "2 min 5 s"} {
		if got := Duration(d); got != want {
			t.Errorf("Duration(%v) = %q, want %q", d, got, want)
		}
	}
}

func TestEveryLabelInFrench(t *testing.T) {
	fr := Look{Theme: unicode.Theme, Cat: i18n.For(i18n.FR), Now: t0}
	call := ToolCall{Name: "edit_file", Touches: "a.rs", Asked: true, Mark: MarkRunning}
	text := strings.Join(plainText(ApprovalView(fr, call, 70, 0, true)), "\n")
	for _, want := range []string{"Autoriser edit_file ?", "risque faible", "[ Autoriser une fois ]", "[ Toujours autoriser ]", "[ Refuser ]"} {
		if !strings.Contains(text, want) {
			t.Errorf("the approval in French lacks %q:\n%s", want, text)
		}
	}
	reasoning := Block{Kind: ReasoningBlock, Ended: true, Took: 4 * time.Second}
	if got := ReasoningView(fr, reasoning, 40, false)[0].String(); got != "▸ A réfléchi 4 s" {
		t.Errorf("reasoning: %q", got)
	}
	if got := StatusLine(fr, DemoModel, Conversation{State: StateWaitingApproval}, 60).String(); got != "demo-model · en attente d'accord" {
		t.Errorf("status line: %q", got)
	}
	turn := Turn{Who: You, Blocks: []Block{{Kind: NoteBlock, Note: NoteStopped}}}
	if lines, _ := MessageView(fr, turn, 40, MessageOptions{Selected: -1}); lines[0].String() != "Vous" || lines[1].String() != "  Arrêté." {
		t.Errorf("message: %q", plainText(lines))
	}
	done := ToolCall{Name: "x", Mark: MarkDone, Answer: AllowAlways, Asked: true}
	if got := ToolCallView(fr, done, false, 60, false, 0, false)[0].String(); !strings.Contains(got, "toujours autorisé") {
		t.Errorf("tool call: %q", got)
	}
}
