package agent

import (
	"testing"
	"time"
)

// listener applies the events of a source to a conversation, on a clock, as the page does; onAsk, when set, sees
// every Ask once it is applied.
type listener struct {
	clock *ManualClock
	conv  Conversation
	asked bool
	onAsk func(Ask)
}

func listen(clock *ManualClock, src Source, c Conversation) *listener {
	l := &listener{clock: clock, conv: c}
	src.Listen(func(e Event) {
		l.conv = Apply(l.conv, e, clock.Now())
		if ask, ok := e.(Ask); ok {
			l.asked = true
			if l.onAsk != nil {
				l.onAsk(ask)
			}
		}
	})
	return l
}

// drain moves the clock until nothing waits, or until the source asks a question.
func (l *listener) drain(t *testing.T) {
	t.Helper()
	l.asked = false
	for range 1000 {
		if l.asked || !l.clock.Step() {
			return
		}
	}
	t.Fatal("the demo never ends")
}

func TestTheManualClockCallsInOrder(t *testing.T) {
	c := NewManualClock(t0)
	var got []string
	c.After(2*time.Second, func() { got = append(got, "b") })
	c.After(time.Second, func() { got = append(got, "a") })
	c.After(2*time.Second, func() { got = append(got, "c") })
	if c.Pending() != 3 {
		t.Fatal("three functions wait")
	}
	due := c.Advance(1500 * time.Millisecond)
	if len(due) != 1 || !c.Now().Equal(t0.Add(1500*time.Millisecond)) {
		t.Fatalf("Advance gives what fell due: %d at %v", len(due), c.Now())
	}
	due[0]()
	for c.Step() {
	}
	if len(got) != 3 || got[0] != "a" || got[1] != "b" || got[2] != "c" {
		t.Fatalf("in the order of their time, then of their asking: %v", got)
	}
	if !c.Now().Equal(t0.Add(2 * time.Second)) {
		t.Fatal("Step moves the clock to the function's time")
	}
	if _, ok := c.Next(); ok {
		t.Fatal("nothing left")
	}
}

func TestTheRealClockGoesThroughTheLoop(t *testing.T) {
	ran := make(chan string, 2)
	clock := RealClock{Queue: func(f func()) { ran <- "queued"; f() }}
	clock.After(time.Millisecond, func() { ran <- "called" })
	for _, want := range []string{"queued", "called"} {
		select {
		case got := <-ran:
			if got != want {
				t.Fatalf("got %q, want %q", got, want)
			}
		case <-time.After(10 * time.Second):
			t.Fatal("the real clock never called")
		}
	}
	if time.Since(RealClock{}.Now()) > time.Minute {
		t.Fatal("the real clock tells the time")
	}
}

func TestTheDemoPlaysAndWaitsForTheAnswer(t *testing.T) {
	clock := NewManualClock(t0)
	p := NewPlayer(clock)
	if p.Model() != DemoModel {
		t.Fatal("the demo names its model")
	}
	l := listen(clock, p, Apply(Conversation{}, Message{Who: You, Text: "Rename the settings module."}, t0))
	p.Send("Rename the settings module.")
	l.drain(t)
	if !l.asked {
		t.Fatal("the first exchange asks before editing")
	}
	call, ok := l.conv.Pending()
	if !ok || call.Name != "edit_file" || l.conv.State != StateWaitingApproval || l.conv.Used != 12_400 {
		t.Fatalf("got %+v, %v", call, l.conv.State)
	}
	if clock.Pending() != 0 {
		t.Fatal("nothing comes while the question waits")
	}
	l.conv = Respond(l.conv, call.ID, AllowOnce, clock.Now())
	p.Answer(call.ID, AllowOnce)
	l.drain(t)
	if l.conv.State != StateReady {
		t.Fatalf("the turn ends: %v", l.conv.State)
	}
	if call, _ = l.conv.Call("call-2"); call.Mark != MarkDone || call.Result.Diff == nil {
		t.Fatalf("the edit ends with its diff: %+v", call)
	}
	b := l.conv.Turns[1].Blocks[0]
	if b.Kind != ReasoningBlock || !b.Ended || seconds(b.Took, true) != 4 {
		t.Fatalf("the reasoning took about four seconds: %+v", b)
	}
}

func TestDenyCancelsTheCallAndClosesTheTurn(t *testing.T) {
	clock := NewManualClock(t0)
	p := NewPlayer(clock)
	l := listen(clock, p, Apply(Conversation{}, Message{Who: You, Text: "go"}, t0))
	p.Send("go")
	l.drain(t)
	call, _ := l.conv.Pending()
	l.conv = Respond(l.conv, call.ID, Deny, clock.Now())
	p.Answer(call.ID, Deny)
	l.drain(t)
	if call, _ = l.conv.Call(call.ID); call.Mark != MarkCancelled || l.conv.State != StateReady {
		t.Fatalf("got %+v, %v", call, l.conv.State)
	}
	if _, ok := l.conv.Call("call-3"); ok {
		t.Fatal("nothing runs after Deny")
	}
}

func TestStopDropsTheRestOfTheAnswer(t *testing.T) {
	clock := NewManualClock(t0)
	p := NewPlayer(clock)
	events := 0
	p.Listen(func(Event) { events++ })
	p.Send("go")
	due := clock.Advance(time.Second) // a step or two fall due, not yet played
	p.Stop()
	for _, f := range due {
		f()
	}
	for clock.Step() {
	}
	if events > 0 {
		t.Fatalf("an old step still played %d events", events)
	}
	p.Answer("call-2", AllowOnce) // an answer with no question waiting does nothing
	if clock.Pending() != 0 {
		t.Fatal("nothing is scheduled after Stop")
	}
}

func TestTheSecondMessageGetsTheShorterExchange(t *testing.T) {
	clock := NewManualClock(t0)
	p := NewPlayer(clock)
	l := listen(clock, p, Conversation{})
	p.Send("first")
	l.drain(t)
	call, _ := l.conv.Pending()
	l.conv = Respond(l.conv, call.ID, AllowAlways, clock.Now())
	p.Answer(call.ID, AllowAlways)
	l.drain(t)

	l.onAsk = func(ask Ask) {
		if got, _ := l.conv.Call(ask.ID); got.Answer != AllowAlways {
			t.Fatal("Always allow spares the question")
		}
		p.Answer(ask.ID, AllowAlways) // as the page does for a call allowed always, at once
	}
	p.Send("second")
	for range 1000 {
		if !clock.Step() {
			break
		}
	}
	if l.conv.State != StateReady {
		t.Fatalf("the second exchange ends: %v", l.conv.State)
	}
	if call, _ := l.conv.Call("call-4"); call.Name != "edit_file" || call.Mark != MarkDone {
		t.Fatalf("it calls the same tool: %+v", call)
	}
	if text := l.conv.Turns[len(l.conv.Turns)-1].Blocks; len(text) == 0 {
		t.Fatal("the second answer has blocks")
	}
}

func TestAScriptPlayerPlaysItsOwnScripts(t *testing.T) {
	clock := NewManualClock(t0)
	p := NewScriptPlayer(clock, []Step{{0, Message{Who: Assistant}}, {time.Second, Text{Piece: "Hi."}}, {0, Done{}}})
	l := listen(clock, p, Conversation{})
	p.Send("a")
	l.drain(t)
	if l.conv.State != StateReady || l.conv.Turns[0].Blocks[0].Text != "Hi." {
		t.Fatalf("got %+v", l.conv)
	}
	NewScriptPlayer(clock).Send("nothing to play") // no script: no answer
	if clock.Pending() != 0 {
		t.Fatal("a player without scripts plays nothing")
	}
}
