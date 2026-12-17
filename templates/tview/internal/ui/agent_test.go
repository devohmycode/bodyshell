package ui

import (
	"strings"
	"testing"
	"time"

	"github.com/gdamore/tcell/v2"

	"bodyshell/internal/agent"
	"bodyshell/internal/theme"
)

// agentApp launches the app at w × h with the Agent page on a manual clock, opens the page and gives the composer
// the focus, as the number key and Enter would.
func agentApp(t *testing.T, w, h int, vars map[string]string) (*app, *agentPage, *agent.ManualClock) {
	t.Helper()
	a := launch(t, t.TempDir(), w, h, vars)
	clock := agent.NewManualClock(time.Date(2026, 12, 4, 10, 0, 0, 0, time.UTC))
	var p *agentPage
	for _, pg := range a.shell.pages {
		if ap, ok := pg.(*agentPage); ok {
			p = ap
		}
	}
	if p == nil {
		t.Fatal("no Agent page")
	}
	a.do(func() { p.use(clock, nil) })
	a.openPage("page.agent")
	if a.onPane() {
		a.press("enter")
	}
	if !get(a, p.composer.HasFocus) {
		t.Fatal("the composer has the focus when the page opens")
	}
	return a, p, clock
}

// playUntil moves the demo's clock, in the app's loop, until the condition holds.
func playUntil(a *app, clock *agent.ManualClock, done func() bool) {
	a.t.Helper()
	for range 3000 {
		finished, stepped := false, false
		a.do(func() {
			if finished = done(); !finished {
				stepped = clock.Step()
			}
		})
		if finished {
			return
		}
		if !stepped {
			break
		}
	}
	if !get(a, done) {
		a.t.Fatalf("the demo never got there:\n%s", a.text())
	}
}

func (a *app) send(text string) *app { return a.typeText(text).press("enter") }

// firstQuestion sends the drawing's message and plays the demo until it asks before editing.
func firstQuestion(a *app, p *agentPage, clock *agent.ManualClock) {
	a.t.Helper()
	a.send("Rename the settings module and update its tests.")
	playUntil(a, clock, p.pending)
}

func idle(p *agentPage) func() bool { return func() bool { return !p.conv.State.Busy() } }

// content is a line of the screen without the pane: what the content area shows.
func content(line string, pane int) string { return string([]rune(line)[pane:]) }

// typing tells whether the composer takes text.
func typing(a *app, p *agentPage) bool {
	return get(a, func() bool { return p.composer.HasFocus() && p.composer.TakesText() })
}

func TestTheAgentPageFitsWithTheComposerAtTheBottom(t *testing.T) {
	for _, size := range [][2]int{{80, 24}, {60, 20}, {120, 40}} {
		w, h := size[0], size[1]
		a, _, _ := agentApp(t, w, h, testEnv)
		a.checkShell(w, h)
		lines := a.lines()
		if !strings.Contains(lines[h-5], strings.Repeat("─", w/2)) || !strings.Contains(lines[h-4], "│ > Write a message") ||
			!strings.Contains(lines[h-3], "│   demo-model · ready") {
			t.Fatalf("%d × %d: the rule, the composer and the status line are at the bottom:\n%s", w, h, a.text())
		}
		if !strings.Contains(lines[2], "Write a message below and press Enter") {
			t.Errorf("%d × %d: the conversation starts at the top of the area: %q", w, h, lines[2])
		}
		a.stop()
	}
}

func TestTheAgentPageFitsBesideAPaneForcedOpen(t *testing.T) {
	a, p, clock := agentApp(t, 60, 20, testEnv)
	a.press("ctrl+b") // the pane, folded below 70 columns, comes back: the content is 40 columns wide
	a.contains("┌─ Pages ")
	firstQuestion(a, p, clock)
	a.checkShell(60, 20)
	a.contains("[ Allow once ]", "> Waiting for your")
}

func TestThePageWaitingForAnApprovalMatchesTheDrawing(t *testing.T) {
	a, p, clock := agentApp(t, 80, 24, testEnv)
	firstQuestion(a, p, clock)
	a.checkShell(80, 24)
	lines := a.lines()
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
	x, y := a.find("[ Allow once ]")
	if _, bg, _ := a.style(x, y).Decompose(); bg != tcell.GetColor("#79b4cf") {
		t.Errorf("the focused choice is drawn as the focused row, got %v", bg)
	}
}

func TestThePageWhileTheSecondAnswerArrivesMatchesTheDrawing(t *testing.T) {
	a, p, clock := agentApp(t, 120, 40, testEnv)
	firstQuestion(a, p, clock)
	a.press("y")
	playUntil(a, clock, idle(p))
	// Unfold the edit and the reasoning from the conversation, then come back to the composer.
	a.press("tab", "up", "enter", "up", "up", "enter", "tab")
	a.send("Show me the new type.")
	playUntil(a, clock, func() bool {
		turn := p.conv.Turns[len(p.conv.Turns)-1]
		return len(turn.Blocks) > 0 && strings.HasSuffix(turn.Blocks[len(turn.Blocks)-1].Text, "Light")
	})
	a.checkShell(120, 40)
	lines := a.lines()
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
	a, p, clock := agentApp(t, 80, 24, testEnv)
	a.send("Rename the settings module and update its tests.")
	if typing(a, p) {
		t.Fatal("the composer takes no text while the agent answers")
	}
	a.typeText("zz")
	if got := get(a, p.composer.GetText); got != "" {
		t.Fatalf("keys typed while it answers are not text: %q", got)
	}
	playUntil(a, clock, p.pending)
	if !get(a, p.approval.HasFocus) || a.onPane() {
		t.Fatal("the approval takes the focus when it comes")
	}
	a.contains("> Waiting for your answer…", "y once", "waiting for approval")
	a.press("y")
	if get(a, p.pending) || !get(a, p.composer.HasFocus) {
		t.Fatal("y answers, and the focus goes back to the composer")
	}
	playUntil(a, clock, idle(p))
	if !typing(a, p) || get(a, func() agent.State { return p.conv.State }) != agent.StateReady {
		t.Fatal("once the turn ends, the composer takes text again")
	}
	a.contains("allowed once", "Plan 3/3", "demo-model · 17.3k / 200k (9%) · ready", "Enter send")
	a.typeText("Thanks")
	if got := get(a, p.composer.GetText); got != "Thanks" {
		t.Fatalf("got %q", got)
	}
}

func TestTheApprovalTakesTheFocusFromThePane(t *testing.T) {
	a, p, clock := agentApp(t, 80, 24, testEnv)
	a.send("Go")
	a.press("tab", "esc")
	if !a.onPane() {
		t.Fatal("Esc from the conversation goes back to the pane")
	}
	playUntil(a, clock, p.pending)
	if a.onPane() || !get(a, p.approval.HasFocus) {
		t.Fatal("the approval takes the focus from the pane")
	}
}

func TestTheApprovalWaitsBehindTheHelpAndAnotherPage(t *testing.T) {
	a, p, clock := agentApp(t, 80, 24, testEnv)
	a.send("Go")
	a.press("tab", "?")
	a.contains("┌ Keys ")
	playUntil(a, clock, p.pending)
	a.contains("┌ Keys ")
	a.press("esc")
	if !get(a, p.approval.HasFocus) {
		t.Fatal("the approval gets the focus once the help closes")
	}

	a, p, clock = agentApp(t, 80, 24, testEnv)
	a.send("Go")
	a.press("tab", "1")
	playUntil(a, clock, p.pending)
	if get(a, func() int { return a.shell.current }) != 0 || get(a, p.approval.HasFocus) {
		t.Fatal("an approval does not pull the focus to a page that is not on screen")
	}
	a.press("2")
	if !get(a, p.approval.HasFocus) {
		t.Fatal("entering the page gives the focus to the approval waiting for an answer")
	}
}

func TestApprovalKeys(t *testing.T) {
	a, p, clock := agentApp(t, 80, 24, testEnv)
	firstQuestion(a, p, clock)
	a.press("right", "right", "right")
	if got := get(a, func() int { return p.approval.Choice }); got != 2 {
		t.Fatalf("→ moves to the last choice and stays: %d", got)
	}
	a.press("up", "down", "left", "enter")
	call, _ := get(a, func() agent.Conversation { return p.conv }).Call("call-2")
	if call.Answer != agent.AllowAlways {
		t.Fatalf("Enter answers with the choice under the cursor: %v", call.Answer)
	}
	a.contains("always allowed")
}

func TestEscStopsTheTurn(t *testing.T) {
	a, p, clock := agentApp(t, 80, 24, testEnv)
	a.send("Go")
	playUntil(a, clock, func() bool { return len(p.conv.Turns) == 2 && len(p.conv.Turns[1].Blocks) > 0 })
	a.contains("Thinking… 0 s", "thinking…", "Esc stop")
	a.press("esc")
	if get(a, func() agent.State { return p.conv.State }) != agent.StateStopped || !typing(a, p) || a.onPane() {
		t.Fatal("Esc stops the answer; the composer takes text again")
	}
	a.contains("Stopped.", "· stopped")
	blocks := func() int { return len(p.conv.Turns[1].Blocks) }
	before := get(a, blocks)
	playUntil(a, clock, func() bool { return clock.Pending() == 0 })
	if get(a, blocks) != before {
		t.Fatal("nothing of the stopped answer arrives afterwards")
	}
	a.press("esc")
	if !a.onPane() {
		t.Fatal("with no answer in progress, Esc goes back to the pane")
	}

	// Esc on an approval stops the answer too: the call is cancelled.
	a, p, clock = agentApp(t, 80, 24, testEnv)
	firstQuestion(a, p, clock)
	a.press("esc")
	conv := get(a, func() agent.Conversation { return p.conv })
	if call, _ := conv.Call("call-2"); call.Mark != agent.MarkCancelled || conv.State != agent.StateStopped {
		t.Fatalf("got %+v, %v", call, conv.State)
	}
	a.contains("– edit_file", "Stopped.")
	if !typing(a, p) {
		t.Fatal("the composer takes the focus back")
	}
}

func TestDenyCancelsTheCall(t *testing.T) {
	a, p, clock := agentApp(t, 80, 24, testEnv)
	firstQuestion(a, p, clock)
	a.press("n")
	playUntil(a, clock, idle(p))
	conv := get(a, func() agent.Conversation { return p.conv })
	if call, _ := conv.Call("call-2"); call.Mark != agent.MarkCancelled || call.Answer != agent.Deny {
		t.Fatalf("got %+v", call)
	}
	if _, ok := conv.Call("call-3"); ok {
		t.Fatal("the turn closes: no test runs")
	}
	a.contains("– edit_file", "denied", "· ready")
	if !typing(a, p) {
		t.Fatal("the composer takes text again")
	}
}

func TestAlwaysAllowSparesTheSecondQuestion(t *testing.T) {
	a, p, clock := agentApp(t, 80, 24, testEnv)
	firstQuestion(a, p, clock)
	a.press("a")
	playUntil(a, clock, idle(p))
	a.send("Show me the new type.")
	asked := false
	playUntil(a, clock, func() bool {
		asked = asked || p.approval.HasFocus() || p.pending()
		return !p.conv.State.Busy()
	})
	if asked {
		t.Fatal("the second call of edit_file does not ask")
	}
	call, ok := get(a, func() agent.Conversation { return p.conv }).Call("call-4")
	if !ok || call.Answer != agent.AllowAlways || call.Mark != agent.MarkDone {
		t.Fatalf("it ran, always allowed: %+v", call)
	}
	a.contains("always allowed")

	// Allow once asks again the next time.
	a, p, clock = agentApp(t, 80, 24, testEnv)
	firstQuestion(a, p, clock)
	a.press("y")
	playUntil(a, clock, idle(p))
	a.send("Show me the new type.")
	playUntil(a, clock, p.pending)
	if !get(a, p.approval.HasFocus) {
		t.Fatal("after Allow once the same tool asks again")
	}
}

func TestTheConversationFollowsLetsGoAndComesBack(t *testing.T) {
	a, p, clock := agentApp(t, 60, 20, testEnv)
	firstQuestion(a, p, clock)
	a.press("y")
	playUntil(a, clock, idle(p))
	follows := func() bool { return get(a, func() bool { return p.view.Follow }) }
	if !follows() || !strings.Contains(a.text(), "tests pass.") {
		t.Fatalf("it follows the latest line:\n%s", a.text())
	}
	a.send("Show me the new type.")
	a.press("pgup")
	if follows() {
		t.Fatal("PgUp lets go")
	}
	a.lacks("↓ new")
	playUntil(a, clock, func() bool { return p.conv.State == agent.StateWriting })
	a.contains("↓ new")
	a.checkShell(60, 20)
	a.press("tab", "end")
	if !follows() {
		t.Fatal("End follows again")
	}
	a.lacks("↓ new")
	a.press("pgup", "pgdown", "pgdown")
	if !follows() {
		t.Fatal("back at the bottom it follows again")
	}
	a.wheel(30, 6, false)
	if follows() {
		t.Fatal("the wheel scrolls the conversation")
	}
	a.wheel(30, 6, true).wheel(30, 6, true)
	if !follows() {
		t.Fatal("the wheel down to the bottom follows again")
	}
}

func TestTheConversationFoldsAndUnfolds(t *testing.T) {
	a, p, clock := agentApp(t, 80, 24, testEnv)
	firstQuestion(a, p, clock)
	a.press("y")
	playUntil(a, clock, idle(p))
	a.press("tab")
	if !get(a, p.view.HasFocus) || get(a, func() agent.Ref { return p.view.Cursor }) != (agent.Ref{Turn: 1, Block: 5}) {
		t.Fatalf("Tab goes to the conversation, on the last block that folds: %+v", p.view.Cursor)
	}
	a.contains("Enter fold", "Tab composer")
	a.press("up", "enter")
	a.contains("13 -     pub theme: String,", "13 +     pub theme: Theme,")
	a.press("space")
	a.lacks("13 -     pub theme: String,")
	a.press("k", "k", "space")
	a.contains("▾ Thought for 4 s", "The field is read in two places")
	a.press("tab")
	if !typing(a, p) {
		t.Fatal("Tab comes back to the composer")
	}
	a.press("shift+tab")
	if !get(a, p.view.HasFocus) {
		t.Fatal("Shift+Tab goes round the other way")
	}
}

func TestTheMouseOnTheAgentPage(t *testing.T) {
	a, p, clock := agentApp(t, 80, 24, testEnv)
	firstQuestion(a, p, clock)
	x, y := a.find("[ Always allow ]")
	a.click(x+2, y)
	call, _ := get(a, func() agent.Conversation { return p.conv }).Call("call-2")
	if call.Answer != agent.AllowAlways || !get(a, p.composer.HasFocus) {
		t.Fatalf("a click on a choice answers, and the composer gets the focus: %v", call.Answer)
	}
	playUntil(a, clock, idle(p))
	x, y = a.find("✓ edit_file")
	a.click(x, y)
	if !get(a, p.view.HasFocus) {
		t.Fatal("a click in the conversation gives it the focus")
	}
	a.contains("13 +     pub theme: Theme,")
	x, y = a.find("> Write a message")
	a.click(x+4, y)
	if !typing(a, p) {
		t.Fatal("a click on the composer gives it the focus")
	}
}

func TestTheComposerTakesEveryLetter(t *testing.T) {
	a, p, _ := agentApp(t, 80, 24, testEnv)
	a.typeText("q?1 2")
	if got := get(a, p.composer.GetText); got != "q?1 2" || get(a, func() int { return a.shell.current }) != 1 || get(a, func() bool { return a.shell.help != nil }) {
		t.Fatalf("q, ? and digits are text while writing: %q", got)
	}
	a.press("q")
	if a.hasEnded() || get(a, p.composer.GetText) != "q?1 2q" {
		t.Fatalf("q does not quit while writing, it is a letter: %q", get(a, p.composer.GetText))
	}
	a.contains("Ctrl+C quit")
	a.screen.InjectKey(tcell.KeyCtrlJ, 0, tcell.ModCtrl)
	a.typeText("second line")
	if got := get(a, p.composer.GetText); got != "q?1 2q\nsecond line" {
		t.Fatalf("Ctrl+J adds a line: %q", got)
	}
	lines := a.lines()
	if !strings.Contains(lines[19], "> q?1 2q") || !strings.Contains(lines[20], "  second line") {
		t.Fatalf("the composer grows upwards, the status line stays at the bottom:\n%s", a.text())
	}
	a.checkShell(80, 24)
	a.press("enter")
	conv := get(a, func() agent.Conversation { return p.conv })
	if get(a, p.composer.GetText) != "" || len(conv.Turns) == 0 || conv.Turns[0].Blocks[0].Text != "q?1 2q\nsecond line" {
		t.Fatal("Enter sends the message")
	}
	a.press("esc")
	if get(a, func() agent.State { return p.conv.State }) != agent.StateStopped || !typing(a, p) {
		t.Fatal("Esc stops the answer and the composer takes text again")
	}
	a.press("up")
	if got := get(a, p.composer.GetText); got != "q?1 2q\nsecond line" {
		t.Fatalf("↑ in an empty composer brings back the last message: %q", got)
	}
}

func TestTheAgentPageInFrenchAndInASCII(t *testing.T) {
	a, p, clock := agentApp(t, 60, 20, withEnv(map[string]string{"LANG": "fr_FR.UTF-8"}))
	firstQuestion(a, p, clock)
	a.checkShell(60, 20)
	a.contains("Assistant", "A réfléchi 4 s", "Autoriser edit_file ?", "risque faible", "[ Autoriser une fois ]",
		"[ Refuser ]", "En attente de votre réponse…", "en attente d'accord", "y une fois")
	a.press("pgup")
	a.contains("Vous")
	a.stop()

	a, p, clock = agentApp(t, 80, 24, withEnv(map[string]string{theme.EnvASCII: "1"}))
	firstQuestion(a, p, clock)
	a.checkShell(80, 24)
	a.contains("+ Allow edit_file? ---", "+ read_file", "> Thought for 4 s", "* Rename it", "o Run the tests",
		"Waiting for your answer...", "Left/Right choose")
	a.lacks("┌", "│", "✓", "●", "○", "…")
	a.stop()

	a, p, clock = agentApp(t, 80, 24, withEnv(map[string]string{"NO_COLOR": "1"}))
	firstQuestion(a, p, clock)
	if found := colours(a); len(found) > 0 {
		t.Fatalf("no colour under NO_COLOR: %v", found)
	}
	x, y := a.find("[ Allow once ]")
	if _, _, attributes := a.style(x, y).Decompose(); attributes&tcell.AttrReverse == 0 {
		t.Error("the focused choice is drawn in reverse video")
	}
}

func TestTheAgentPageFollowsTheTheme(t *testing.T) {
	a, p, clock := agentApp(t, 80, 24, withEnv(map[string]string{"COLORFGBG": "0;15"}))
	firstQuestion(a, p, clock)
	light := theme.New(false, theme.TrueColor, theme.SymbolsFor(false))
	allowed := map[tcell.Color]bool{}
	for _, name := range theme.Names {
		allowed[light.Color(name)] = true
	}
	for colour := range colours(a) {
		if !allowed[colour] {
			t.Fatalf("%v is not a colour of the light palette\n%s", colour, a.text())
		}
	}
	x, y := a.find("┌ Allow edit_file?")
	if fg, _, _ := a.style(x, y).Decompose(); fg != light.Color(theme.Warning) {
		t.Errorf("the border of an approval is in the warning colour, got %v", fg)
	}
}

func TestActionDraft(t *testing.T) {
	for _, size := range [][2]int{{80, 24}, {120, 40}} {
		for _, lang := range []string{"en", "fr"} {

			a, p, _ := agentApp(t, size[0], size[1], map[string]string{"LANG": lang, "NO_COLOR": "1"})
			a.typeText("Draft").press("ctrl+p").typeText("zzzz")
			if !get(a, func() bool { return a.shell.actions != nil && len(a.shell.actions.hits()) == 0 }) {
				t.Fatal("the dialog owns input")
			}
			a.press("esc")
			if !get(a, func() bool { return p.composer.HasFocus() && p.composer.GetText() == "Draft" }) {
				t.Fatal("draft lost")
			}
			a.press("ctrl+p", "enter")
			if !get(a, func() bool { return p.conv.State.Busy() }) {
				t.Fatal("send from actions")
			}
			a.press("ctrl+p").typeText(a.shell.c.T("action.failure")).press("enter")
			if !get(a, func() bool { return p.conv.State == agent.StateError }) {
				t.Fatal("expected a failed turn")
			}
			a.typeText("Next").press("ctrl+p").typeText(a.shell.c.T("action.resume")).press("enter")
			if !get(a, func() bool { return p.conv.State.Busy() && p.composer.GetText() == "Next" }) {
				t.Fatal("resume lost draft")
			}
		}
	}
}

func TestActionDuringStreaming(t *testing.T) {

	a, p, clock := agentApp(t, 80, 24, testEnv)
	a.send("Draft").press("ctrl+p", "down")
	playUntil(a, clock, p.pending)
	if !get(a, func() bool { return a.shell.actions != nil && a.shell.actions.index == 1 }) {
		t.Fatal("the selected row moved")
	}
	a.press("enter")
	if !get(a, func() bool { return a.shell.actions != nil && p.pending() }) {
		t.Fatal("an expired action ran")
	}
	a.press("esc", "ctrl+p").typeText(a.shell.c.T("action.deny")).press("enter")
	if get(a, p.pending) {
		t.Fatal("the denial didn't reach the approval")
	}
}
