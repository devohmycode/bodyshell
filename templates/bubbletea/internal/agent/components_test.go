package agent

import (
	"strings"
	"testing"
	"time"

	tea "charm.land/bubbletea/v2"
	"github.com/charmbracelet/x/ansi"

	"bodyshell/internal/components"
	"bodyshell/internal/i18n"
	"bodyshell/internal/theme"
)

// unicode and ascii are the two ways of drawing, in English, at t0.
var (
	unicode = Look{Theme: theme.New(true, theme.TrueColor, theme.SymbolsFor(false)), Cat: i18n.For(i18n.EN), Now: t0}
	ascii   = Look{Theme: theme.New(true, theme.TrueColor, theme.SymbolsFor(true)), Cat: i18n.For(i18n.EN), Now: t0}
)

func plain(lines []string) []string {
	out := make([]string, len(lines))
	for i, l := range lines {
		out[i] = strings.TrimRight(ansi.Strip(l), " ")
	}
	return out
}

// same fails unless the lines, without colours and trailing spaces, are the ones wanted.
func same(t *testing.T, what string, got []string, want ...string) {
	t.Helper()
	p := plain(got)
	if strings.Join(p, "\n") != strings.Join(want, "\n") {
		t.Errorf("%s:\n got %q\nwant %q", what, p, want)
	}
}

func fits(t *testing.T, what string, lines []string, width int) {
	t.Helper()
	for _, l := range lines {
		if w := components.Width(l); w > width {
			t.Errorf("%s: a line is %d cells wide, %d at most: %q", what, w, width, ansi.Strip(l))
		}
	}
}

func TestStreamingText(t *testing.T) {
	same(t, "while it comes", StreamingView(unicode, "I'll rename the module, then run the tests.", 30, true),
		"I'll rename the module, then", "run the tests.▍")
	same(t, "once it came", StreamingView(unicode, "I'll rename it.", 30, false), "I'll rename it.")
	same(t, "ASCII", StreamingView(ascii, "Hello", 30, true), "Hello_")
	same(t, "a fenced block of code", StreamingView(unicode, "Here:\n```rust\npub enum Theme {\n    Light", 40, true),
		"Here:", "  rust", "  1  pub enum Theme {", "  2      Light▍")
	same(t, "nothing yet", StreamingView(unicode, "", 30, true), "▍")
}

func TestCodeBlock(t *testing.T) {
	code := Code{Language: "rust", Lines: []string{"pub enum Theme {", "    System,", "}"}}
	same(t, "unicode", CodeView(unicode, code, 40, false), "rust", "1  pub enum Theme {", "2      System,", "3  }")
	same(t, "ascii while it comes", CodeView(ascii, code, 40, true), "rust", "1  pub enum Theme {", "2      System,", "3  }_")
	long := Code{Lines: []string{strings.Repeat("x", 60)}}
	got := CodeView(unicode, long, 20, false)
	same(t, "a long line is cut", got, "1  "+strings.Repeat("x", 16)+"…")
	fits(t, "code", got, 20)
	if got := plain(CodeView(ascii, long, 20, false)); !strings.HasSuffix(got[0], "...") {
		t.Errorf("ASCII cuts with ...: %q", got[0])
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
}

func TestPlan(t *testing.T) {
	tasks := []Task{{"Read the module", MarkDone}, {"Rename it", MarkRunning}, {"Run the tests", MarkWaiting},
		{"Ask", MarkFailed}, {"Skip", MarkCancelled}}
	same(t, "unicode", PlanView(unicode, tasks, 40),
		"Plan 1/5", "  ✓ Read the module", "  ● Rename it", "  ○ Run the tests", "  ✗ Ask", "  – Skip")
	same(t, "ascii", PlanView(ascii, tasks, 40),
		"Plan 1/5", "  + Read the module", "  * Rename it", "  o Run the tests", "  x Ask", "  - Skip")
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
	lines := plain(ToolCallView(unicode, many, true, 40, false, 0, false))
	if len(lines) != 1+12+1 || lines[13] != "    … 8 more lines" {
		t.Errorf("twelve lines at most: %q", lines)
	}
	if lines := plain(ToolCallView(ascii, many, true, 40, false, 0, false)); lines[13] != "    ... 8 more lines" {
		t.Errorf("ascii: %q", lines[13])
	}
	denied := ToolCall{Name: "edit_file", Mark: MarkCancelled, Asked: true, Answer: Deny}
	if got := plain(ToolCallView(unicode, denied, false, 40, false, 0, false))[0]; !strings.HasPrefix(got, "– edit_file") || !strings.Contains(got, "denied") {
		t.Errorf("a denied call: %q", got)
	}
	if got := ToolCallView(unicode, call, false, 40, true, 0, false)[0]; !strings.Contains(got, "\x1b[") || ansi.Strip(got) != row("✓ read_file  src/settings.rs", "0.2 s", 40) {
		t.Errorf("the selected line is drawn whole: %q", got)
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
		t.Errorf("the choices wrap when the card is narrow: %q", plain(narrow))
	}
	focused := ApprovalView(unicode, call, 52, 1, true)[2]
	if !strings.Contains(focused, unicode.Theme.Selected.Render("[ Always allow ]")) {
		t.Error("the choice under the cursor is drawn as the focused row")
	}
	if !strings.Contains(ToolCallView(unicode, call, false, 54, false, 0, true)[0], "Allow edit_file?") {
		t.Error("a call waiting for an answer is drawn as its approval")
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
	you := Turn{Who: You, Blocks: []Block{{Kind: TextBlock, Text: "Show me."}}}
	same(t, "you, ascii", func() []string { l, _ := MessageView(ascii, you, 40, MessageOptions{Selected: -1}); return l }(), "You", "  Show me.")
	failed := Turn{Who: Assistant, Blocks: []Block{{Kind: TextBlock, Text: "Hm"}, {Kind: NoteBlock, Note: NoteError, Text: "gone"}}}
	same(t, "error, still coming", func() []string {
		l, _ := MessageView(unicode, failed, 40, MessageOptions{Selected: -1, Coming: true})
		return l
	}(), "Assistant", "  Hm", "  Error: gone")
}

func TestConversationFollowsLetsGoAndComesBack(t *testing.T) {
	var c Conversation
	for i := range 6 {
		c = Apply(c, Message{Who: You, Text: strings.Repeat("word ", i+1)}, t0)
	}
	v := NewConversationView()
	lines, where := v.Lines(unicode, c, 40, NoSelection)
	if len(lines) != 6*2+5 || where[Ref{5, 0}] != [2]int{lines5(lines), len(lines)} {
		t.Fatalf("six turns of two lines and five blank lines: %d %v", len(lines), where[Ref{5, 0}])
	}
	win := plain(v.Window(unicode, lines, 40, 4))
	if win[3] != "  word word word word word word" {
		t.Fatalf("it follows the latest line: %q", win)
	}
	v.Scroll(-5, len(lines), 4)
	if v.Follow {
		t.Fatal("scrolling up lets go")
	}
	v.Arrived()
	win = plain(v.Window(unicode, lines, 40, 4))
	if !strings.HasSuffix(win[3], "↓ new") {
		t.Fatalf("something arrived: %q", win[3])
	}
	if got := plain(v.Window(ascii, lines, 40, 4))[3]; !strings.HasSuffix(got, "v new") {
		t.Fatalf("ascii mark: %q", got)
	}
	v.Scroll(100, len(lines), 4)
	if !v.Follow || v.Unseen {
		t.Fatal("back at the bottom it follows again")
	}
	v.Scroll(-3, len(lines), 4)
	v.End()
	if !v.Follow || v.Unseen {
		t.Fatal("End follows again")
	}
	v.Show(where[Ref{0, 0}], len(lines), 4)
	if v.Follow || v.Top != where[Ref{0, 0}][0] {
		t.Fatalf("showing a block above lets go: %+v", v)
	}
	same(t, "empty", NewConversationView().Window(unicode, func() []string {
		l, _ := NewConversationView().Lines(unicode, Conversation{}, 40, NoSelection)
		return l
	}(), 40, 3), "Write a message below and press Enter: a", "demo agent answers it with a sample", "exchange.")
}

// lines5 is where the sixth turn's text starts: five turns of two lines, five blank lines, the speaker's line.
func lines5([]string) int { return 5*2 + 5 + 1 }

func TestComposer(t *testing.T) {
	c := NewComposer()
	same(t, "placeholder", c.View(unicode, 30, "Write a message"), "> Write a message")
	c.Focus()
	for _, r := range "q?2" {
		c.Update(tea.KeyPressMsg{Code: r, Text: string(r)})
	}
	if c.Value() != "q?2" {
		t.Fatalf("letters, digits and ? are text: %q", c.Value())
	}
	for range 7 {
		c.Update(tea.KeyPressMsg{Code: 'j', Mod: tea.ModCtrl})
		c.Update(tea.KeyPressMsg{Code: 'x', Text: "x"})
	}
	if n := strings.Count(c.Value(), "\n"); n != 7 {
		t.Fatalf("Ctrl+J adds a line: %d", n)
	}
	got := c.View(ascii, 30, "")
	if len(got) != composerLines {
		t.Fatalf("the composer grows to five lines, then scrolls: %d", len(got))
	}
	fits(t, "composer", got, 30)
	c.Reset()
	if got := c.View(unicode, 30, ""); len(got) != 1 || !strings.HasPrefix(plain(got)[0], ">") {
		t.Fatalf("an empty composer is one line: %q", plain(got))
	}
	c.Update(tea.KeyPressMsg{Code: 'b', Mod: tea.ModCtrl})
	c.Update(tea.KeyPressMsg{Code: tea.KeyEnter})
	if c.Value() != "" {
		t.Fatalf("Enter and Ctrl+B are left to the page and the shell: %q", c.Value())
	}
}

func TestStatusLine(t *testing.T) {
	c := Conversation{Used: 12_400, Limit: 200_000, State: StateWaitingApproval}
	same(t, "unicode", []string{StatusLine(unicode, DemoModel, c, 60)}, "demo-model · 12.4k / 200k (6%) · waiting for approval")
	same(t, "ascii", []string{StatusLine(ascii, DemoModel, c, 60)}, "demo-model - 12.4k / 200k (6%) - waiting for approval")
	c.State = StateWriting
	same(t, "writing, ascii", []string{StatusLine(ascii, DemoModel, c, 60)}, "demo-model - 12.4k / 200k (6%) - writing...")
	c.Used = 190_000
	if got := StatusLine(unicode, DemoModel, c, 60); !strings.Contains(got, unicode.Theme.Danger.Render("190k / 200k (95%)")) {
		t.Errorf("the meter turns to danger from 95 %%: %q", got)
	}
	c.Used = 160_000
	if got := StatusLine(unicode, DemoModel, c, 60); !strings.Contains(got, unicode.Theme.Warning.Render("160k / 200k (80%)")) {
		t.Errorf("the meter turns to warning from 80 %%: %q", got)
	}
	same(t, "no limit yet", []string{StatusLine(unicode, DemoModel, Conversation{}, 60)}, "demo-model · ready")
	fits(t, "narrow", []string{StatusLine(unicode, DemoModel, c, 20)}, 20)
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
