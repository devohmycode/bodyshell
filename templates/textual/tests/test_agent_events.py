"""The Agent page's data (module agents): each event through `apply`, folding, the fences of code in a text, and the
demo's script played on a clock moved by hand, without a terminal."""

from __future__ import annotations

import pytest

from bodyshell.agents.clock import ManualClock
from bodyshell.agents.demo import FIRST, SECOND, DemoAgent
from bodyshell.agents.events import (
    ApprovalAnswered,
    ApprovalAsked,
    Chat,
    CodeResult,
    DiffLine,
    DiffResult,
    Event,
    NoteBlock,
    PlanBlock,
    PlanSet,
    ReasoningBlock,
    ReasoningEnded,
    ReasoningPiece,
    Task,
    TextBlock,
    TextPiece,
    TextResult,
    ToolBlock,
    ToolEnded,
    ToolStarted,
    TurnDone,
    TurnFailed,
    TurnStarted,
    TurnStopped,
    UsageSet,
    apply,
    foldable,
    toggled,
)
from bodyshell.agents.message import segments
from bodyshell.agents.session import AgentSession

pytestmark = pytest.mark.agents


def play(*events: Event, chat: Chat | None = None, now: float = 0.0) -> Chat:
    chat = chat or Chat(limit=200_000)
    for event in events:
        chat = apply(chat, event, now)
    return chat


def blocks(chat: Chat) -> tuple[object, ...]:
    return chat.turns[-1].blocks


def test_a_message_starts_a_turn() -> None:
    chat = play(TurnStarted("user", "Hello"))
    assert [turn.who for turn in chat.turns] == ["user"]
    assert blocks(chat) == (TextBlock("Hello"),)
    assert chat.status == "thinking" and chat.busy
    chat = play(TurnStarted("assistant"), chat=chat)
    assert [turn.who for turn in chat.turns] == ["user", "assistant"]
    assert blocks(chat) == ()


def test_reasoning_grows_then_folds_with_how_long_it_took() -> None:
    chat = play(TurnStarted("user", "Hi"))
    chat = apply(chat, ReasoningPiece("The field "), now=10.0)
    chat = apply(chat, ReasoningPiece("is read twice."), now=11.0)
    (reasoning,) = blocks(chat)
    assert reasoning == ReasoningBlock("The field is read twice.", started=10.0, seconds=None, folded=True)
    assert chat.turns[-1].who == "assistant"  # a reasoning starts the assistant's turn when none is open
    assert chat.status == "thinking"
    chat = apply(chat, ReasoningEnded(), now=14.0)
    (reasoning,) = blocks(chat)
    assert isinstance(reasoning, ReasoningBlock)
    assert reasoning.seconds == 4.0 and reasoning.folded and not reasoning.running


def test_text_grows_and_ends_a_reasoning_still_running() -> None:
    chat = play(TurnStarted("assistant"))
    chat = apply(chat, ReasoningPiece("Hmm."), now=1.0)
    chat = apply(chat, TextPiece("I'll "), now=3.0)
    chat = apply(chat, TextPiece("do it."), now=3.5)
    reasoning, text = blocks(chat)
    assert isinstance(reasoning, ReasoningBlock) and reasoning.seconds == 2.0
    assert text == TextBlock("I'll do it.", streaming=True)
    assert chat.status == "writing"


def test_the_plan_is_replaced_in_place() -> None:
    first = (Task("Read", "running"), Task("Write"))
    chat = play(TurnStarted("assistant"), PlanSet(first), TextPiece("Reading."))
    chat = apply(chat, PlanSet((Task("Read", "done"), Task("Write", "running"))))
    plan, text = blocks(chat)
    assert isinstance(plan, PlanBlock) and plan.done == 1 and [task.state for task in plan.tasks] == ["done", "running"]
    assert text == TextBlock("Reading.", streaming=True)  # replaced above it, the plan leaves the text arriving


def test_a_tool_call_starts_running_and_ends_with_its_result() -> None:
    chat = play(TurnStarted("assistant"), ToolStarted("t1", "read_file", "a.txt", "path: a.txt"))
    (tool,) = blocks(chat)
    assert tool == ToolBlock("t1", "read_file", "a.txt", "path: a.txt", state="running")
    assert chat.status == "tool"
    diff = DiffResult("a.txt", (DiffLine("-", 1, "old"), DiffLine("+", 1, "new"), DiffLine("+", 2, "more")))
    chat = apply(chat, ToolEnded("t1", "done", diff, 0.3))
    (tool,) = blocks(chat)
    assert isinstance(tool, ToolBlock) and tool.state == "done" and tool.duration == 0.3 and tool.result == diff
    assert (diff.added, diff.removed) == (2, 1)
    assert chat.status == "thinking"
    chat = apply(chat, ToolEnded("unknown", "failed"))
    assert blocks(chat) == (tool,)


def test_an_approval_waits_then_takes_the_answer() -> None:
    chat = play(TurnStarted("assistant"), ApprovalAsked("t2", "edit_file", "a.txt  +1 -1", "high"))
    asked = chat.asking()
    assert asked is not None and asked.id == "t2" and asked.state == "waiting" and asked.name == "edit_file"
    assert chat.status == "approval" and chat.busy
    once = apply(chat, ApprovalAnswered("t2", "once"))
    assert once.asking() is None and once.status == "tool"
    tool = blocks(once)[0]
    assert isinstance(tool, ToolBlock) and tool.approval is not None and tool.approval.answer == "once"
    assert once.always == frozenset()
    started = apply(once, ToolStarted("t2", "edit_file", "a.txt"))
    tool = blocks(started)[0]
    assert isinstance(tool, ToolBlock) and tool.state == "running" and tool.approval is not None


def test_deny_cancels_the_call() -> None:
    chat = play(TurnStarted("assistant"), ApprovalAsked("t2", "edit_file", "a.txt"), ApprovalAnswered("t2", "deny"))
    tool = blocks(chat)[0]
    assert isinstance(tool, ToolBlock) and tool.state == "cancelled" and tool.approval is not None
    assert tool.approval.answer == "deny"
    assert chat.asking() is None


def test_always_allow_spares_the_next_question() -> None:
    chat = play(TurnStarted("assistant"), ApprovalAsked("t2", "edit_file", "a.txt"), ApprovalAnswered("t2", "always"))
    assert chat.always == frozenset({"edit_file"})
    chat = play(TurnDone(), TurnStarted("user", "Again"), TurnStarted("assistant"), ApprovalAsked("t4", "edit_file", "b.txt"), chat=chat)
    tool = blocks(chat)[0]
    assert isinstance(tool, ToolBlock) and tool.approval is not None and tool.approval.answer == "always"
    assert chat.asking() is None and chat.status == "tool"
    # Another tool still asks.
    chat = apply(chat, ApprovalAsked("t5", "delete_file", "c.txt", "high"))
    assert chat.asking() is not None and chat.status == "approval"


def test_usage_moves_the_meter() -> None:
    assert play(UsageSet(12_400, 200_000)).used == 12_400


def test_done_ends_the_turn() -> None:
    chat = play(TurnStarted("assistant"), TextPiece("Done."), TurnDone())
    assert blocks(chat) == (TextBlock("Done.", streaming=False),)
    assert chat.status == "ready" and not chat.busy


def test_stopped_cancels_what_runs_and_what_waits() -> None:
    chat = play(TurnStarted("assistant"), ToolStarted("t1", "run_tests"), ApprovalAsked("t2", "edit_file", "a.txt"))
    chat = apply(chat, TurnStopped())
    states = [block.state for block in blocks(chat) if isinstance(block, ToolBlock)]
    assert states == ["cancelled", "cancelled"]
    assert chat.asking() is None and chat.status == "stopped" and not chat.busy


def test_an_error_ends_the_turn_with_its_message() -> None:
    chat = play(TurnStarted("assistant"), ToolStarted("t1", "run_tests"), TurnFailed("The model is unreachable."))
    tool, note = blocks(chat)
    assert isinstance(tool, ToolBlock) and tool.state == "failed"
    assert note == NoteBlock("The model is unreachable.", "error")
    assert chat.status == "error" and not chat.busy


def test_blocks_fold_and_unfold() -> None:
    chat = play(
        TurnStarted("user", "Hi"),
        TurnStarted("assistant"),
        ReasoningPiece("Hmm."),
        ReasoningEnded(),
        TextPiece("Sure."),
        ToolStarted("t1", "read_file", "a.txt"),
        ToolEnded("t1", "done", TextResult("x"), 0.1),
    )
    assert foldable(chat) == [(1, 0), (1, 2)]
    tool = chat.turns[1].blocks[2]
    assert isinstance(tool, ToolBlock) and tool.folded
    unfolded = toggled(chat, (1, 2))
    tool = unfolded.turns[1].blocks[2]
    assert isinstance(tool, ToolBlock) and not tool.folded
    assert toggled(unfolded, (1, 2)) == chat
    assert toggled(chat, (1, 1)) == chat  # text does not fold
    assert toggled(chat, (5, 0)) == chat


def test_a_text_is_cut_at_its_fences_of_code() -> None:
    text = "It is an enum:\n```rust\npub enum Theme {\n    System,\n}\n```\nThat is all."
    assert segments(text) == [
        ("text", "", "It is an enum:"),
        ("code", "rust", "pub enum Theme {\n    System,\n}"),
        ("text", "", "That is all."),
    ]
    # A block whose closing fence has not arrived yet runs to the end.
    assert segments("Here:\n```python\nprint(1)\n") == [("text", "", "Here:"), ("code", "python", "print(1)\n")]
    assert segments("") == []


def test_code_results_are_kept_as_they_come() -> None:
    chat = play(TurnStarted("assistant"), ToolStarted("t1", "show"), ToolEnded("t1", "done", CodeResult("toml", "a = 1"), 0.1))
    tool = blocks(chat)[0]
    assert isinstance(tool, ToolBlock) and tool.result == CodeResult("toml", "a = 1")


# ---------------------------------------------------------------------------------------------------- the demo


def session() -> tuple[AgentSession, ManualClock]:
    clock = ManualClock()
    return AgentSession(DemoAgent(clock), clock), clock


def test_the_demo_plays_its_script_and_waits_for_the_approval() -> None:
    agent, clock = session()
    assert agent.send("Rename the settings module.")
    assert not agent.send("Twice?")  # the agent is answering
    clock.advance(60)
    asked = agent.chat.asking()
    assert asked is not None and asked.name == "edit_file"
    assert agent.chat.status == "approval"
    reasoning = agent.chat.turns[1].blocks[0]
    assert isinstance(reasoning, ReasoningBlock) and reasoning.seconds == pytest.approx(4.0)
    agent.answer(asked.id, "once")
    clock.advance(60)
    assert agent.chat.status == "ready" and clock.waiting == 0
    plan = next(block for block in agent.chat.turns[1].blocks if isinstance(block, PlanBlock))
    assert plan.done == 3
    assert agent.chat.used == 16_900 and agent.history == ["Rename the settings module."]


def test_deny_makes_the_demo_close_the_turn() -> None:
    agent, clock = session()
    agent.send("Rename it.")
    clock.advance(60)
    asked = agent.chat.asking()
    assert asked is not None
    agent.answer(asked.id, "deny")
    clock.advance(60)
    assert agent.chat.status == "ready"
    tools = [block for block in agent.chat.turns[1].blocks if isinstance(block, ToolBlock)]
    assert [tool.name for tool in tools] == ["read_file", "edit_file"]
    assert tools[1].state == "cancelled"
    plan = next(block for block in agent.chat.turns[1].blocks if isinstance(block, PlanBlock))
    assert [task.state for task in plan.tasks] == ["done", "cancelled", "cancelled"]


def test_stop_drops_the_rest_of_the_script() -> None:
    agent, clock = session()
    agent.send("Rename it.")
    clock.advance(1.0)
    agent.stop()
    assert agent.chat.status == "stopped"
    clock.advance(60)
    assert agent.chat.status == "stopped" and clock.waiting == 0


def test_the_second_exchange_runs_the_same_tool_without_asking_once_always_allowed() -> None:
    agent, clock = session()
    agent.send("Rename it.")
    clock.advance(60)
    asked = agent.chat.asking()
    assert asked is not None
    agent.answer(asked.id, "always")
    clock.advance(60)
    agent.send("Show me the new type.")
    clock.advance(60)
    assert agent.chat.status == "ready"
    tools = [block for block in agent.chat.turns[-1].blocks if isinstance(block, ToolBlock)]
    assert [(tool.name, tool.state) for tool in tools] == [("edit_file", "done")]
    assert tools[0].approval is not None and tools[0].approval.answer == "always"
    assert len(SECOND.steps) < len(FIRST.steps)
