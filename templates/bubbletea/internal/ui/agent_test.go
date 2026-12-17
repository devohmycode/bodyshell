package ui

import (
	"strings"
	"testing"
	"time"

	tea "charm.land/bubbletea/v2"

	"bodyshell/internal/agent"
	"bodyshell/internal/theme"
)

// agentApp launches the app at w × h with the Agent page on a manual clock, opens the page and gives the composer
// the focus, as the number key and Enter would.
func agentApp(t *testing.T, w, h int, vars map[string]string) (Model, *agentPage, *agent.ManualClock) {
	t.Helper()
	m := launch(t, t.TempDir(), w, h, vars)
	clock := agent.NewManualClock(time.Date(2026, 12, 4, 10, 0, 0, 0, time.UTC))
	var p *agentPage
	for i, pg := range m.pages {
		if _, ok := pg.(*agentPage); ok {
			p = newAgentPageOn(clock, nil)
			m.pages[i] = p
		}
	}
	if p == nil {
		t.Fatal("no Agent page")
	}
	m = openPage(t, m, "page.agent")
	if m.focus == onPane {
		m = press(m, "enter")
	}
	if p.focus != partComposer {
		t.Fatal("the composer has the focus when the page opens")
	}
	return m, p, clock
}

// deliver sends a message, then the messages its commands bring at once (the focus an approval asks for).
func deliver(t *testing.T, m Model, msg tea.Msg) Model {
	t.Helper()
	next, cmd := m.Update(msg)
	return runCmd(t, next.(Model), cmd)
}

func runCmd(t *testing.T, m Model, cmd tea.Cmd) Model {
	t.Helper()
	if cmd == nil {
		return m
	}
	done := make(chan tea.Msg, 1)
	go func() { done <- cmd() }()
	select {
	case msg := <-done:
		switch msg := msg.(type) {
		case nil:
		case tea.BatchMsg:
			for _, c := range msg {
				m = runCmd(t, m, c)
			}
		default:
			m = deliver(t, m, msg)
		}
	case <-time.After(time.Second):
		t.Fatal("a command did not return: a real timer in a test?")
	}
	return m
}

// playUntil delivers the demo's messages, on its clock, until the condition holds.
func playUntil(t *testing.T, m Model, clock *agent.ManualClock, done func() bool) Model {
	t.Helper()
	for range 3000 {
		if done() {
			return m
		}
		msg, ok := clock.Next()
		if !ok {
			break
		}
		m = deliver(t, m, msg)
	}
	if !done() {
		t.Fatal("the demo never got there")
	}
	return m
}

func sendMessage(m Model, text string) Model { return press(typeText(m, text), "enter") }

// firstQuestion sends the drawing's message and plays the demo until it asks before editing.
func firstQuestion(t *testing.T, m Model, p *agentPage, clock *agent.ManualClock) Model {
	t.Helper()
	m = sendMessage(m, "Rename the settings module and update its tests.")
	return playUntil(t, m, clock, p.pending)
}

func idle(p *agentPage) func() bool { return func() bool { return !p.conv.State.Busy() } }

// content is a line of the screen without the pane: what the content area shows.
func content(line string, pane int) string { return string([]rune(line)[pane:]) }

func TestTheAgentPageFitsWithTheComposerAtTheBottom(t *testing.T) {
	for _, size := range [][2]int{{80, 24}, {60, 20}, {120, 40}} {
		w, h := size[0], size[1]
		m, _, _ := agentApp(t, w, h, testEnv)
		checkSize(t, m, w, h)
		lines := screenLines(m)
		if !strings.Contains(lines[h-5], strings.Repeat("─", w/2)) || !strings.Contains(lines[h-4], "│ > Write a message") ||
			!strings.Contains(lines[h-3], "│   demo-model · ready") {
			t.Fatalf("%d × %d: the rule, the composer and the status line are at the bottom:\n%s", w, h, screen(m))
		}
		if !strings.Contains(lines[2], "Write a message below and press Enter") {
			t.Errorf("%d × %d: the conversation starts at the top of the area: %q", w, h, lines[2])
		}
	}
}

func TestTheAgentPageFitsBesideAPaneForcedOpen(t *testing.T) {
	m, p, clock := agentApp(t, 60, 20, testEnv)
	m = press(m, "ctrl+b") // the pane, folded below 70 columns, comes back: the content is 40 columns wide
	contains(t, m, "┌─ Pages ")
	m = firstQuestion(t, m, p, clock)
	checkSize(t, m, 60, 20)
	contains(t, m, "[ Allow once ]", "> Waiting for your")
}

func TestThePageWaitingForAnApprovalMatchesTheDrawing(t *testing.T) {
	m, p, clock := agentApp(t, 80, 24, testEnv)
	m = firstQuestion(t, m, p, clock)
	checkSize(t, m, 80, 24)
	lines := screenLines(m)
	for i := 1; i < 23; i++ {
		if got, want := content(lines[i], 20), content(drawingApproval[i], 20); got != want {
			t.Errorf("line %d:\n got %q\nwant %q", i, got, want)
		}
	}
	if got := strings.TrimRight(lines[23], " "); got != drawingApproval[23] {
		t.Errorf("status bar:\n got %q\nwant %q", got, drawingApproval[23])
	}
	if !strings.Contains(lines[0], "  ›  Agent ") || !strings.HasSuffix(lines[0], " dark · English ") {
		t.Errorf("header: %q", lines[0])
	}
}

func TestThePageWhileTheSecondAnswerArrivesMatchesTheDrawing(t *testing.T) {
	m, p, clock := agentApp(t, 120, 40, testEnv)
	m = firstQuestion(t, m, p, clock)
	m = press(m, "y")
	m = playUntil(t, m, clock, idle(p))
	// Unfold the edit and the reasoning from the conversation, then come back to the composer.
	m = press(m, "tab", "up", "enter", "up", "up", "enter", "tab")
	m = sendMessage(m, "Show me the new type.")
	m = playUntil(t, m, clock, func() bool {
		turn := p.conv.Turns[len(p.conv.Turns)-1]
		return len(turn.Blocks) > 0 && strings.HasSuffix(turn.Blocks[len(turn.Blocks)-1].Text, "Light")
	})
	checkSize(t, m, 120, 40)
	lines := screenLines(m)
	for i := 1; i < 39; i++ {
		if got, want := content(lines[i], 26), content(drawingStreaming[i], 26); got != want {
			t.Errorf("line %d:\n got %q\nwant %q", i, got, want)
		}
	}
	if got := strings.TrimRight(lines[39], " "); got != drawingStreaming[39] {
		t.Errorf("status bar:\n got %q\nwant %q", got, drawingStreaming[39])
	}
}

func TestAPathByKeyboard(t *testing.T) {
	m, p, clock := agentApp(t, 80, 24, testEnv)
	m = sendMessage(m, "Rename the settings module and update its tests.")
	if p.Typing() {
		t.Fatal("the composer takes no text while the agent answers")
	}
	m = typeText(m, "zz")
	if p.composer.Value() != "" {
		t.Fatalf("keys typed while it answers are not text: %q", p.composer.Value())
	}
	m = playUntil(t, m, clock, p.pending)
	if p.focus != partApproval || m.focus != onContent {
		t.Fatal("the approval takes the focus when it comes")
	}
	contains(t, m, "> Waiting for your answer…", "y once", "waiting for approval")
	m = press(m, "y")
	if p.pending() || p.focus != partComposer {
		t.Fatal("y answers, and the focus goes back to the composer")
	}
	m = playUntil(t, m, clock, idle(p))
	if !p.Typing() || p.conv.State != agent.StateReady {
		t.Fatal("once the turn ends, the composer takes text again")
	}
	contains(t, m, "allowed once", "Plan 3/3", "demo-model · 17.3k / 200k (9%) · ready", "Enter send")
	m = typeText(m, "Thanks")
	if p.composer.Value() != "Thanks" {
		t.Fatalf("got %q", p.composer.Value())
	}
}

func TestTheApprovalTakesTheFocusFromThePane(t *testing.T) {
	m, p, clock := agentApp(t, 80, 24, testEnv)
	m = sendMessage(m, "Go")
	m = press(m, "tab", "esc")
	if m.focus != onPane {
		t.Fatal("Esc from the conversation goes back to the pane")
	}
	m = playUntil(t, m, clock, p.pending)
	if m.focus != onContent || p.focus != partApproval {
		t.Fatal("the approval takes the focus from the pane")
	}
}

func TestApprovalKeys(t *testing.T) {
	m, p, clock := agentApp(t, 80, 24, testEnv)
	m = firstQuestion(t, m, p, clock)
	m = press(m, "right", "right", "right")
	if p.choice != 2 {
		t.Fatalf("→ moves to the last choice and stays: %d", p.choice)
	}
	m = press(m, "left", "enter")
	call, _ := p.conv.Call("call-2")
	if call.Answer != agent.AllowAlways {
		t.Fatalf("Enter answers with the choice under the cursor: %v", call.Answer)
	}
	if !strings.Contains(screen(m), "always allowed") {
		t.Fatal("the answer shrinks to a note on the tool's line")
	}
}

func TestEscStopsTheTurn(t *testing.T) {
	m, p, clock := agentApp(t, 80, 24, testEnv)
	m = sendMessage(m, "Go")
	m = playUntil(t, m, clock, func() bool { return len(p.conv.Turns) == 2 && len(p.conv.Turns[1].Blocks) > 0 })
	contains(t, m, "Thinking… 0 s", "thinking…")
	m = press(m, "esc")
	if p.conv.State != agent.StateStopped || !p.Typing() || m.focus != onContent {
		t.Fatal("Esc stops the answer; the composer takes text again")
	}
	contains(t, m, "Stopped.", "· stopped")
	before := len(p.conv.Turns[1].Blocks)
	m = playUntil(t, m, clock, func() bool { return clock.Pending() == 0 })
	if len(p.conv.Turns[1].Blocks) != before {
		t.Fatal("nothing of the stopped answer arrives afterwards")
	}
	m = press(m, "esc")
	if m.focus != onPane {
		t.Fatal("with no answer in progress, Esc goes back to the pane")
	}

	// Esc on an approval stops the answer too: the call is cancelled.
	m, p, clock = agentApp(t, 80, 24, testEnv)
	m = firstQuestion(t, m, p, clock)
	m = press(m, "esc")
	if call, _ := p.conv.Call("call-2"); call.Mark != agent.MarkCancelled || p.conv.State != agent.StateStopped {
		t.Fatalf("got %+v, %v", call, p.conv.State)
	}
	contains(t, m, "– edit_file", "Stopped.")
}

func TestDenyCancelsTheCall(t *testing.T) {
	m, p, clock := agentApp(t, 80, 24, testEnv)
	m = firstQuestion(t, m, p, clock)
	m = press(m, "n")
	m = playUntil(t, m, clock, idle(p))
	if call, _ := p.conv.Call("call-2"); call.Mark != agent.MarkCancelled || call.Answer != agent.Deny {
		t.Fatalf("got %+v", call)
	}
	if _, ok := p.conv.Call("call-3"); ok {
		t.Fatal("the turn closes: no test runs")
	}
	contains(t, m, "– edit_file", "denied", "· ready")
	if !p.Typing() {
		t.Fatal("the composer takes text again")
	}
}

func TestAlwaysAllowSparesTheSecondQuestion(t *testing.T) {
	m, p, clock := agentApp(t, 80, 24, testEnv)
	m = firstQuestion(t, m, p, clock)
	m = press(m, "a")
	m = playUntil(t, m, clock, idle(p))
	m = sendMessage(m, "Show me the new type.")
	asked := false
	m = playUntil(t, m, clock, func() bool {
		asked = asked || p.focus == partApproval || p.pending()
		return !p.conv.State.Busy()
	})
	if asked {
		t.Fatal("the second call of edit_file does not ask")
	}
	call, ok := p.conv.Call("call-4")
	if !ok || call.Answer != agent.AllowAlways || call.Mark != agent.MarkDone {
		t.Fatalf("it ran, always allowed: %+v", call)
	}
	contains(t, m, "always allowed")

	// Allow once asks again the next time.
	m, p, clock = agentApp(t, 80, 24, testEnv)
	m = firstQuestion(t, m, p, clock)
	m = press(m, "y")
	m = playUntil(t, m, clock, idle(p))
	m = sendMessage(m, "Show me the new type.")
	m = playUntil(t, m, clock, p.pending)
	if p.focus != partApproval {
		t.Fatal("after Allow once the same tool asks again")
	}
}

func TestTheConversationFollowsLetsGoAndComesBack(t *testing.T) {
	m, p, clock := agentApp(t, 60, 20, testEnv)
	m = firstQuestion(t, m, p, clock)
	m = press(m, "y")
	m = playUntil(t, m, clock, idle(p))
	if !p.view.Follow || !strings.Contains(screen(m), "tests pass.") {
		t.Fatalf("it follows the latest line:\n%s", screen(m))
	}
	m = sendMessage(m, "Show me the new type.")
	m = press(m, "pgup")
	if p.view.Follow {
		t.Fatal("PgUp lets go")
	}
	lacks(t, m, "↓ new")
	m = playUntil(t, m, clock, func() bool { return p.conv.State == agent.StateWriting })
	contains(t, m, "↓ new")
	checkSize(t, m, 60, 20)
	m = press(m, "tab", "end")
	if !p.view.Follow {
		t.Fatal("End follows again")
	}
	lacks(t, m, "↓ new")
	m = press(m, "pgup", "pgdown", "pgdown")
	if !p.view.Follow {
		t.Fatal("back at the bottom it follows again")
	}
	m = send(m, tea.MouseWheelMsg{X: 30, Y: 10, Button: tea.MouseWheelUp})
	if p.view.Follow {
		t.Fatal("the wheel scrolls the conversation")
	}
}

func TestTheConversationFoldsAndUnfolds(t *testing.T) {
	m, p, clock := agentApp(t, 80, 24, testEnv)
	m = firstQuestion(t, m, p, clock)
	m = press(m, "y")
	m = playUntil(t, m, clock, idle(p))
	m = press(m, "tab")
	if p.focus != partConversation || p.cursor != (agent.Ref{Turn: 1, Block: 5}) {
		t.Fatalf("Tab goes to the conversation, on the last block that folds: %+v", p.cursor)
	}
	contains(t, m, "Enter fold", "Tab composer")
	m = press(m, "up", "enter")
	contains(t, m, "13 -     pub theme: String,", "13 +     pub theme: Theme,")
	m = press(m, "space")
	lacks(t, m, "13 -     pub theme: String,")
	m = press(m, "k", "k", "space")
	contains(t, m, "▾ Thought for 4 s", "The field is read in two places")
	m = press(m, "tab")
	if p.focus != partComposer || !p.Typing() {
		t.Fatal("Tab comes back to the composer")
	}
}

func TestTheComposerTakesEveryLetter(t *testing.T) {
	m, p, _ := agentApp(t, 80, 24, testEnv)
	m = typeText(m, "q?1 2")
	if p.composer.Value() != "q?1 2" || m.current != pageIndex(m, "page.agent") || m.help {
		t.Fatalf("q, ? and digits are text while writing: %q", p.composer.Value())
	}
	if quits(t, m, "q") || p.composer.Value() != "q?1 2q" {
		t.Fatalf("q does not quit while writing, it is a letter: %q", p.composer.Value())
	}
	contains(t, m, "Ctrl+C quit")
	m = send(m, tea.KeyPressMsg{Code: 'j', Mod: tea.ModCtrl})
	m = typeText(m, "second line")
	if p.composer.Value() != "q?1 2q\nsecond line" {
		t.Fatalf("Ctrl+J adds a line: %q", p.composer.Value())
	}
	lines := screenLines(m)
	if !strings.Contains(lines[19], "> q?1 2q") || !strings.Contains(lines[20], "  second line") {
		t.Fatalf("the composer grows upwards, the status line stays at the bottom:\n%s", screen(m))
	}
	checkSize(t, m, 80, 24)
	m = press(m, "enter")
	if p.composer.Value() != "" || len(p.conv.Turns) == 0 || p.conv.Turns[0].Blocks[0].Text != "q?1 2q\nsecond line" {
		t.Fatal("Enter sends the message")
	}
	m = press(m, "esc")
	if p.conv.State != agent.StateStopped || !p.Typing() {
		t.Fatal("Esc stops the answer and the composer takes text again")
	}
	m = press(m, "up")
	if p.composer.Value() != "q?1 2q\nsecond line" {
		t.Fatalf("↑ in an empty composer brings back the last message: %q", p.composer.Value())
	}
}

func pageIndex(m Model, title string) int {
	for i, p := range m.pages {
		if p.Title() == title {
			return i
		}
	}
	return -1
}

func TestTheAgentPageInFrenchAndInASCII(t *testing.T) {
	m, p, clock := agentApp(t, 60, 20, withEnv(map[string]string{"LANG": "fr_FR.UTF-8"}))
	m = firstQuestion(t, m, p, clock)
	checkSize(t, m, 60, 20)
	contains(t, m, "Assistant", "A réfléchi 4 s", "Autoriser edit_file ?", "risque faible", "[ Autoriser une fois ]",
		"[ Refuser ]", "En attente de votre réponse…", "en attente d'accord", "y une fois")
	m = press(m, "pgup")
	contains(t, m, "Vous")

	m, p, clock = agentApp(t, 80, 24, withEnv(map[string]string{theme.EnvASCII: "1"}))
	m = firstQuestion(t, m, p, clock)
	checkSize(t, m, 80, 24)
	contains(t, m, "+ Allow edit_file? ---", "+ read_file", "> Thought for 4 s", "* Rename it", "o Run the tests",
		"Waiting for your answer...", "Left/Right choose")
	lacks(t, m, "┌", "│", "✓", "●", "○", "…")

	m, p, clock = agentApp(t, 80, 24, withEnv(map[string]string{"NO_COLOR": "1"}))
	m = firstQuestion(t, m, p, clock)
	if codes := colourCodes(m.View().Content); len(codes) > 0 {
		t.Fatalf("no colour under NO_COLOR: %v", codes)
	}
	if !strings.Contains(m.View().Content, "\x1b[7m") {
		t.Error("the focused choice is drawn in reverse video")
	}
}

func TestActionDraft(t *testing.T) {
	for _, size := range [][2]int{{80, 24}, {120, 40}} {
		for _, lang := range []string{"en", "fr"} {

			m, p, _ := agentApp(t, size[0], size[1], map[string]string{"LANG": lang, "NO_COLOR": "1"})
			m = press(typeText(m, "Draft"), "ctrl+p")
			m = typeText(m, "zzzz")
			if m.actions == nil || len(m.actions.hits()) != 0 {
				t.Fatal("the dialog owns input")
			}
			m = press(m, "esc")
			if m.actions != nil || p.focus != partComposer || p.composer.Value() != "Draft" {
				t.Fatal("draft lost")
			}
			m = press(m, "ctrl+p", "enter")
			if !p.conv.State.Busy() {
				t.Fatal("send from actions")
			}
			m = typeText(press(m, "ctrl+p"), m.c.T("action.failure"))
			m = press(m, "enter")
			if p.conv.State != agent.StateError {
				t.Fatal("expected a failed turn")
			}
			m = typeText(m, "Next")
			m = typeText(press(m, "ctrl+p"), m.c.T("action.resume"))
			m = press(m, "enter")
			if !p.conv.State.Busy() || p.composer.Value() != "Next" {
				t.Fatal("resume lost draft")
			}
		}
	}
}

func TestActionDuringStreaming(t *testing.T) {

	m, p, clock := agentApp(t, 80, 24, testEnv)
	m = press(sendMessage(m, "Draft"), "ctrl+p", "down")
	m = playUntil(t, m, clock, p.pending)
	if m.actions == nil || m.actions.index != 1 {
		t.Fatal("the selected row moved")
	}
	m = press(m, "enter")
	if m.actions == nil || !p.pending() {
		t.Fatal("an expired action ran")
	}
	m = typeText(press(m, "esc", "ctrl+p"), m.c.T("action.deny"))
	m = press(m, "enter")
	if p.pending() {
		t.Fatal("the denial didn't reach the approval")
	}
}
