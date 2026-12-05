package agent

import (
	"testing"
	"time"

	tea "charm.land/bubbletea/v2"
)

// drain plays a source on a manual clock until no message waits, applying its events, and stops after an Ask.
func drain(t *testing.T, clock *ManualClock, src Source, c Conversation) (Conversation, bool) {
	t.Helper()
	for range 1000 {
		msg, ok := clock.Next()
		if !ok {
			return c, false
		}
		events, _ := src.Update(msg)
		for _, e := range events {
			c = Apply(c, e, clock.Now())
			if _, ask := e.(Ask); ask {
				return c, true
			}
		}
	}
	t.Fatal("the demo never ends")
	return c, false
}

func TestTheManualClockDeliversInOrder(t *testing.T) {
	c := NewManualClock(t0)
	c.After(2*time.Second, "b")
	c.After(time.Second, "a")
	c.After(2*time.Second, "c")
	if c.Pending() != 3 {
		t.Fatal("three messages wait")
	}
	if due := c.Advance(1500 * time.Millisecond); len(due) != 1 || due[0] != "a" || !c.Now().Equal(t0.Add(1500*time.Millisecond)) {
		t.Fatalf("Advance gives what fell due: %v at %v", due, c.Now())
	}
	for _, want := range []tea.Msg{"b", "c"} {
		if msg, ok := c.Next(); !ok || msg != want {
			t.Fatalf("got %v, want %v", msg, want)
		}
	}
	if !c.Now().Equal(t0.Add(2 * time.Second)) {
		t.Fatal("Next moves the clock to the message's time")
	}
	if _, ok := c.Next(); ok {
		t.Fatal("nothing left")
	}
}

func TestTheDemoPlaysAndWaitsForTheAnswer(t *testing.T) {
	clock := NewManualClock(t0)
	p := NewPlayer(clock)
	if p.Model() != DemoModel {
		t.Fatal("the demo names its model")
	}
	c := Apply(Conversation{}, Message{Who: You, Text: "Rename the settings module."}, clock.Now())
	p.Send("Rename the settings module.")
	c, asked := drain(t, clock, p, c)
	if !asked {
		t.Fatal("the first exchange asks before editing")
	}
	call, ok := c.Pending()
	if !ok || call.Name != "edit_file" || c.State != StateWaitingApproval || c.Used != 12_400 {
		t.Fatalf("got %+v, %v", call, c.State)
	}
	if msg, waiting := clock.Next(); waiting {
		t.Fatalf("nothing comes while the question waits: %v", msg)
	}
	c = Respond(c, call.ID, AllowOnce, clock.Now())
	p.Answer(call.ID, AllowOnce)
	c, _ = drain(t, clock, p, c)
	if c.State != StateReady {
		t.Fatalf("the turn ends: %v", c.State)
	}
	if call, _ = c.Call("call-2"); call.Mark != MarkDone || call.Result.Diff == nil {
		t.Fatalf("the edit ends with its diff: %+v", call)
	}
	b := c.Turns[1].Blocks[0]
	if b.Kind != ReasoningBlock || !b.Ended || seconds(b.Took, true) != 4 {
		t.Fatalf("the reasoning took about four seconds: %+v", b)
	}
}

func TestDenyCancelsTheCallAndClosesTheTurn(t *testing.T) {
	clock := NewManualClock(t0)
	p := NewPlayer(clock)
	p.Send("go")
	c, _ := drain(t, clock, p, Apply(Conversation{}, Message{Who: You, Text: "go"}, t0))
	call, _ := c.Pending()
	c = Respond(c, call.ID, Deny, clock.Now())
	p.Answer(call.ID, Deny)
	c, _ = drain(t, clock, p, c)
	if call, _ = c.Call(call.ID); call.Mark != MarkCancelled || c.State != StateReady {
		t.Fatalf("got %+v, %v", call, c.State)
	}
	if _, ok := c.Call("call-3"); ok {
		t.Fatal("nothing runs after Deny")
	}
}

func TestStopDropsTheRestOfTheAnswer(t *testing.T) {
	clock := NewManualClock(t0)
	p := NewPlayer(clock)
	p.Send("go")
	clock.Advance(time.Second) // a tick or two fall due, not yet delivered
	p.Stop()
	for range 50 {
		msg, ok := clock.Next()
		if !ok {
			break
		}
		if events, _ := p.Update(msg); len(events) > 0 {
			t.Fatalf("an old tick still played %v", events)
		}
	}
}

func TestTheSecondMessageGetsTheShorterExchange(t *testing.T) {
	clock := NewManualClock(t0)
	p := NewPlayer(clock)
	c := Conversation{}
	p.Send("first")
	c, _ = drain(t, clock, p, c)
	call, _ := c.Pending()
	c = Respond(c, call.ID, AllowAlways, clock.Now())
	p.Answer(call.ID, AllowAlways)
	c, _ = drain(t, clock, p, c)

	p.Send("second")
	for range 1000 {
		msg, ok := clock.Next()
		if !ok {
			break
		}
		events, _ := p.Update(msg)
		for _, e := range events {
			c = Apply(c, e, clock.Now())
			if ask, isAsk := e.(Ask); isAsk {
				if got, _ := c.Call(ask.ID); got.Answer != AllowAlways {
					t.Fatal("Always allow spares the question")
				}
				p.Answer(ask.ID, AllowAlways) // as the page does for a call allowed always
			}
		}
	}
	if c.State != StateReady {
		t.Fatalf("the second exchange ends: %v", c.State)
	}
	if call, _ := c.Call("call-4"); call.Name != "edit_file" || call.Mark != MarkDone {
		t.Fatalf("it calls the same tool: %+v", call)
	}
}
