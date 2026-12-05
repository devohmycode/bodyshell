package agent

import (
	"reflect"
	"testing"
	"time"
)

var t0 = time.Date(2026, 12, 4, 10, 0, 0, 0, time.UTC)

// play applies events one second apart from t0 and returns the conversation.
func play(events ...Event) Conversation {
	var c Conversation
	for i, e := range events {
		c = Apply(c, e, t0.Add(time.Duration(i)*time.Second))
	}
	return c
}

func lastBlock(t *testing.T, c Conversation) Block {
	t.Helper()
	if len(c.Turns) == 0 || len(c.Turns[len(c.Turns)-1].Blocks) == 0 {
		t.Fatal("no block")
	}
	bs := c.Turns[len(c.Turns)-1].Blocks
	return bs[len(bs)-1]
}

func TestAMessageStartsATurn(t *testing.T) {
	c := play(Message{Who: You, Text: "Rename the module."})
	if len(c.Turns) != 1 || c.Turns[0].Who != You || lastBlock(t, c).Text != "Rename the module." {
		t.Fatalf("got %+v", c.Turns)
	}
	if !c.State.Busy() {
		t.Fatal("the agent is busy once a message is sent")
	}
	c = Apply(c, Message{Who: Assistant}, t0)
	if len(c.Turns) != 2 || c.Turns[1].Who != Assistant || len(c.Turns[1].Blocks) != 0 {
		t.Fatalf("an empty assistant turn starts: %+v", c.Turns)
	}
}

func TestReasoningGrowsThenFoldsWithItsDuration(t *testing.T) {
	c := play(Message{Who: Assistant}, Reasoning{Text: "The field "}, Reasoning{Text: "is read twice."})
	b := lastBlock(t, c)
	if b.Kind != ReasoningBlock || b.Text != "The field is read twice." || b.Ended || c.State != StateThinking {
		t.Fatalf("got %+v, state %v", b, c.State)
	}
	c = Apply(c, ReasoningEnd{}, t0.Add(5*time.Second))
	b = lastBlock(t, c)
	if !b.Ended || b.Took != 4*time.Second || b.Open {
		t.Fatalf("the reasoning folds with how long it took: %+v", b)
	}
	if !b.Foldable() {
		t.Fatal("an ended reasoning folds and unfolds")
	}
}

func TestTextMakesTheAnswerGrow(t *testing.T) {
	c := play(Message{Who: Assistant}, Reasoning{Text: "Hm."}, Text{Piece: "I'll rename "}, Text{Piece: "it."})
	if len(c.Turns[0].Blocks) != 2 {
		t.Fatalf("reasoning, then one text block: %+v", c.Turns[0].Blocks)
	}
	if !c.Turns[0].Blocks[0].Ended {
		t.Fatal("text arriving ends the reasoning")
	}
	if b := lastBlock(t, c); b.Text != "I'll rename it." || c.State != StateWriting {
		t.Fatalf("got %q, %v", b.Text, c.State)
	}
	c = Apply(Apply(c, ToolStart{ID: "1", Name: "read_file"}, t0), Text{Piece: "Done."}, t0)
	if n := len(c.Turns[0].Blocks); n != 4 || lastBlock(t, c).Text != "Done." {
		t.Fatalf("text after a tool call is a new block: %d blocks", n)
	}
}

func TestThePlanIsReplacedWhereItStands(t *testing.T) {
	c := play(Message{Who: Assistant}, Plan{Tasks: []Task{{"Read", MarkRunning}, {"Write", MarkWaiting}}}, Text{Piece: "Then."})
	c = Apply(c, Plan{Tasks: []Task{{"Read", MarkDone}, {"Write", MarkRunning}}}, t0)
	bs := c.Turns[0].Blocks
	if len(bs) != 2 || bs[0].Kind != PlanBlock || bs[0].Tasks[0].Mark != MarkDone || bs[0].Tasks[1].Mark != MarkRunning {
		t.Fatalf("got %+v", bs)
	}
}

func TestAToolCallRunsThenEnds(t *testing.T) {
	c := play(Message{Who: Assistant}, ToolStart{ID: "c1", Name: "read_file", Summary: "src/settings.rs"})
	call, ok := c.Call("c1")
	if !ok || call.Mark != MarkRunning || call.Summary != "src/settings.rs" || c.State != StateRunningTool {
		t.Fatalf("got %+v, %v", call, c.State)
	}
	diff := &Diff{Path: "a.rs", Lines: []DiffLine{{Removed, 1, "a"}, {Added, 1, "b"}}}
	c = Apply(c, ToolEnd{ID: "c1", Mark: MarkDone, Result: Result{Diff: diff}}, t0.Add(3*time.Second))
	call, _ = c.Call("c1")
	if call.Mark != MarkDone || call.Result.Diff != diff || call.Took != 2*time.Second {
		t.Fatalf("the call takes its final state, measured when the event has no duration: %+v", call)
	}
	c = Apply(c, ToolEnd{ID: "c1", Mark: MarkFailed, Took: 300 * time.Millisecond}, t0)
	if call, _ = c.Call("c1"); call.Took != 300*time.Millisecond || call.Mark != MarkFailed {
		t.Fatalf("a duration given is kept: %+v", call)
	}
}

func TestAnApprovalWaitsForAnAnswer(t *testing.T) {
	c := play(Message{Who: Assistant}, ToolStart{ID: "c2", Name: "edit_file"},
		Ask{ID: "c2", Tool: "edit_file", Touches: "src/settings.rs  +1 -1", Risk: RiskHigh})
	call, ok := c.Pending()
	if !ok || call.ID != "c2" || call.Risk != RiskHigh || c.State != StateWaitingApproval {
		t.Fatalf("got %+v, %v", call, c.State)
	}
	if lastBlock(t, c).Foldable() {
		t.Fatal("a call waiting for an answer does not fold")
	}
	once := Respond(c, "c2", AllowOnce, t0)
	if _, waiting := once.Pending(); waiting || once.State != StateRunningTool {
		t.Fatal("Allow once lets the call run")
	}
	if once.Always["edit_file"] {
		t.Fatal("Allow once is not remembered")
	}
	denied := Respond(c, "c2", Deny, t0.Add(10*time.Second))
	if call, _ := denied.Call("c2"); call.Mark != MarkCancelled || call.Answer != Deny {
		t.Fatalf("Deny cancels the call: %+v", call)
	}
	if again := Respond(denied, "c2", AllowOnce, t0); !reflect.DeepEqual(again, denied) {
		t.Fatal("an answered approval takes no second answer")
	}
}

func TestAlwaysAllowSparesTheNextQuestion(t *testing.T) {
	c := play(Message{Who: Assistant}, ToolStart{ID: "c2", Name: "edit_file"}, Ask{ID: "c2", Tool: "edit_file"})
	c = Respond(c, "c2", AllowAlways, t0)
	if !c.Always["edit_file"] {
		t.Fatal("Always allow is remembered for the run")
	}
	c = Apply(c, ToolStart{ID: "c4", Name: "edit_file"}, t0)
	c = Apply(c, Ask{ID: "c4", Tool: "edit_file"}, t0)
	if _, waiting := c.Pending(); waiting || c.State != StateRunningTool {
		t.Fatal("the second call of the same tool runs without asking")
	}
	if call, _ := c.Call("c4"); call.Answer != AllowAlways {
		t.Fatalf("its line says why: %+v", call)
	}
	c = Apply(c, ToolStart{ID: "c5", Name: "run_tests"}, t0)
	if c = Apply(c, Ask{ID: "c5", Tool: "run_tests"}, t0); c.State != StateWaitingApproval {
		t.Fatal("another tool still asks")
	}
}

func TestUsageMovesTheMeter(t *testing.T) {
	c := play(Usage{Used: 12_400, Limit: 200_000})
	if c.Used != 12_400 || c.Limit != 200_000 || len(c.Turns) != 0 {
		t.Fatalf("got %+v", c)
	}
}

func TestTheTurnEnds(t *testing.T) {
	base := play(Message{Who: You, Text: "Go"}, Message{Who: Assistant}, Reasoning{Text: "Hm"},
		ToolStart{ID: "c1", Name: "run_tests"})
	done := Apply(base, Done{}, t0.Add(9*time.Second))
	if done.State != StateReady || done.State.Busy() {
		t.Fatal("done: the composer takes text again")
	}
	stopped := Apply(base, Stopped{}, t0.Add(9*time.Second))
	if stopped.State != StateStopped || stopped.State.Busy() {
		t.Fatal("stopped: the composer takes text again")
	}
	if call, _ := stopped.Call("c1"); call.Mark != MarkCancelled {
		t.Fatalf("a running call is cancelled: %+v", call)
	}
	if b := lastBlock(t, stopped); b.Kind != NoteBlock || b.Note != NoteStopped {
		t.Fatalf("the turn says it stopped: %+v", b)
	}
	failed := Apply(base, Error{Message: "the model is gone"}, t0)
	if failed.State != StateError || lastBlock(t, failed).Text != "the model is gone" || lastBlock(t, failed).Note != NoteError {
		t.Fatalf("got %+v", lastBlock(t, failed))
	}
	if call, _ := failed.Call("c1"); call.Mark != MarkFailed {
		t.Fatal("an error fails the running call")
	}
}

func TestApplyLeavesWhatItWasGivenAsItWas(t *testing.T) {
	c := play(Message{Who: Assistant}, Text{Piece: "a"}, Plan{Tasks: []Task{{"x", MarkRunning}}},
		ToolStart{ID: "c1", Name: "edit_file"}, Ask{ID: "c1", Tool: "edit_file"})
	before := c.clone()
	for _, e := range []Event{Text{Piece: "b"}, Plan{Tasks: []Task{{"x", MarkDone}}}, ToolEnd{ID: "c1", Mark: MarkDone},
		Stopped{}, Error{Message: "x"}, Done{}, Usage{Used: 1, Limit: 2}, Message{Who: You, Text: "y"}} {
		_ = Apply(c, e, t0)
	}
	_ = Respond(c, "c1", AllowAlways, t0)
	_ = c.Toggle(Ref{0, 0})
	if !reflect.DeepEqual(c, before) {
		t.Fatal("Apply, Respond and Toggle must not change the conversation they are given")
	}
}

func TestFoldingTheBlocks(t *testing.T) {
	c := play(Message{Who: Assistant}, Reasoning{Text: "Hm"}, ReasoningEnd{}, Text{Piece: "a"},
		ToolStart{ID: "c1", Name: "read_file"}, ToolStart{ID: "c2", Name: "edit_file"}, Ask{ID: "c2", Tool: "edit_file"})
	refs := c.Foldables()
	if len(refs) != 2 || refs[0] != (Ref{0, 0}) || refs[1] != (Ref{0, 2}) {
		t.Fatalf("the reasoning and the call that does not wait fold: %v", refs)
	}
	if c = c.Toggle(refs[1]); !c.Turns[0].Blocks[2].Open {
		t.Fatal("Toggle unfolds")
	}
	if c = c.Toggle(Ref{0, 1}); c.Turns[0].Blocks[1].Open {
		t.Fatal("text does not fold")
	}
}
