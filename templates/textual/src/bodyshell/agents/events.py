"""The conversation as plain data, the events that change it, and `apply`, the pure function that applies one.

An agent (the demo, or your own) sends events; the page keeps a `Chat` and replaces it with `apply(chat, event, now)`
for each one, then draws the result. `apply` reads no clock and touches no terminal: `now` (seconds, any origin) is
given by the caller, so that a test can feed events and look at the result.

| Event | What changes |
| --- | --- |
| `TurnStarted(who, text)` | a turn starts (`user` or `assistant`) |
| `ReasoningPiece(text)`, `ReasoningEnded()` | the reasoning grows; then it folds, with how long it took |
| `TextPiece(text)` | the answer grows |
| `PlanSet(tasks)` | the plan is replaced |
| `ToolStarted(id, name, summary, arguments)` | a tool call appears, running |
| `ApprovalAsked(id, tool, touches, risk)` | the agent waits for an answer (none when the tool is always allowed) |
| `ApprovalAnswered(id, answer)` | the person's answer: `once`, `always` or `deny` (sent by the page) |
| `ToolEnded(id, state, result, duration)` | the call takes its final state; its result is text, a diff or code |
| `UsageSet(used, limit)` | the context meter moves |
| `TurnDone()`, `TurnStopped()`, `TurnFailed(message)` | the turn ends and the composer takes text again |
"""

from __future__ import annotations

from dataclasses import dataclass, replace
from typing import Literal, Union

Who = Literal["user", "assistant"]
TaskState = Literal["waiting", "running", "done", "failed", "cancelled"]
Risk = Literal["low", "medium", "high"]
Answer = Literal["once", "always", "deny"]
Status = Literal["ready", "thinking", "writing", "tool", "approval", "stopped", "error"]
"""What the agent is doing, as the status line says it."""

BUSY: frozenset[str] = frozenset({"thinking", "writing", "tool", "approval"})
"""The states in which the agent answers, and the composer takes no text."""


# ---------------------------------------------------------------------------------------------------- results


@dataclass(frozen=True)
class TextResult:
    """A tool's result as text: the call shows twelve lines of it at most."""

    text: str


@dataclass(frozen=True)
class DiffLine:
    sign: str
    """`+` for an added line, `-` for a removed one, a space for a line around them."""
    number: int
    text: str


@dataclass(frozen=True)
class DiffResult:
    """A change to a file."""

    path: str
    lines: tuple[DiffLine, ...]

    @property
    def added(self) -> int:
        return sum(1 for line in self.lines if line.sign == "+")

    @property
    def removed(self) -> int:
        return sum(1 for line in self.lines if line.sign == "-")


@dataclass(frozen=True)
class CodeResult:
    language: str
    code: str


Result = Union[TextResult, DiffResult, CodeResult]


@dataclass(frozen=True)
class Task:
    """A task of the agent's plan."""

    title: str
    state: TaskState = "waiting"


# ---------------------------------------------------------------------------------------------------- events


@dataclass(frozen=True)
class TurnStarted:
    who: Who
    text: str = ""


@dataclass(frozen=True)
class ReasoningPiece:
    text: str


@dataclass(frozen=True)
class ReasoningEnded:
    pass


@dataclass(frozen=True)
class TextPiece:
    text: str


@dataclass(frozen=True)
class PlanSet:
    tasks: tuple[Task, ...]


@dataclass(frozen=True)
class ToolStarted:
    id: str
    name: str
    summary: str = ""
    """One line about the arguments, shown beside the tool's name."""
    arguments: str = ""
    """The arguments in full, shown when the call is unfolded."""


@dataclass(frozen=True)
class ApprovalAsked:
    id: str
    """The tool call this approval is about (the same id as its `ToolStarted` and `ToolEnded`)."""
    tool: str
    touches: str
    """What the call would touch, in one line."""
    risk: Risk = "low"


@dataclass(frozen=True)
class ApprovalAnswered:
    id: str
    answer: Answer


@dataclass(frozen=True)
class ToolEnded:
    id: str
    state: TaskState = "done"
    result: Result | None = None
    duration: float | None = None
    """Seconds."""


@dataclass(frozen=True)
class UsageSet:
    used: int
    limit: int


@dataclass(frozen=True)
class TurnDone:
    pass


@dataclass(frozen=True)
class TurnStopped:
    pass


@dataclass(frozen=True)
class TurnFailed:
    message: str


Event = Union[
    TurnStarted,
    ReasoningPiece,
    ReasoningEnded,
    TextPiece,
    PlanSet,
    ToolStarted,
    ApprovalAsked,
    ApprovalAnswered,
    ToolEnded,
    UsageSet,
    TurnDone,
    TurnStopped,
    TurnFailed,
]


# ---------------------------------------------------------------------------------------------------- the conversation


@dataclass(frozen=True)
class TextBlock:
    text: str
    streaming: bool = False
    """Whether more is still arriving: its end then carries the `▍` mark."""


@dataclass(frozen=True)
class ReasoningBlock:
    text: str = ""
    started: float = 0.0
    seconds: float | None = None
    """How long it took, once it ended; None while the model thinks."""
    folded: bool = True

    @property
    def running(self) -> bool:
        return self.seconds is None


@dataclass(frozen=True)
class PlanBlock:
    tasks: tuple[Task, ...]

    @property
    def done(self) -> int:
        return sum(1 for task in self.tasks if task.state == "done")


@dataclass(frozen=True)
class Approval:
    tool: str
    touches: str
    risk: Risk = "low"
    answer: Answer | None = None


@dataclass(frozen=True)
class ToolBlock:
    id: str
    name: str
    summary: str = ""
    arguments: str = ""
    state: TaskState = "running"
    result: Result | None = None
    duration: float | None = None
    approval: Approval | None = None
    folded: bool = True

    @property
    def asking(self) -> bool:
        """Whether the call waits for the person's answer (its line is then the approval's card)."""
        return self.approval is not None and self.approval.answer is None and self.state in ("waiting", "running")


@dataclass(frozen=True)
class NoteBlock:
    text: str
    kind: Literal["note", "error"] = "note"


Block = Union[TextBlock, ReasoningBlock, PlanBlock, ToolBlock, NoteBlock]


@dataclass(frozen=True)
class Turn:
    who: Who
    blocks: tuple[Block, ...] = ()


@dataclass(frozen=True)
class Chat:
    """The whole conversation, as the page draws it."""

    turns: tuple[Turn, ...] = ()
    status: Status = "ready"
    used: int = 0
    limit: int = 0
    always: frozenset[str] = frozenset()
    """The tools the person allowed for as long as the app runs (Always allow); never saved."""

    @property
    def busy(self) -> bool:
        return self.status in BUSY

    def asking(self) -> ToolBlock | None:
        """The tool call that waits for an answer, if any."""
        for block in self.turns[-1].blocks if self.turns else ():
            if isinstance(block, ToolBlock) and block.asking:
                return block
        return None


# ---------------------------------------------------------------------------------------------------- applying an event


def _blocks(chat: Chat) -> tuple[Block, ...]:
    return chat.turns[-1].blocks if chat.turns else ()


def _with_blocks(chat: Chat, blocks: tuple[Block, ...]) -> Chat:
    last = chat.turns[-1]
    return replace(chat, turns=(*chat.turns[:-1], replace(last, blocks=blocks)))


def _assistant(chat: Chat) -> Chat:
    """The chat whose last turn is the assistant's, starting one when needed."""
    if chat.turns and chat.turns[-1].who == "assistant":
        return chat
    return replace(chat, turns=(*chat.turns, Turn("assistant")))


def _settled(blocks: tuple[Block, ...], now: float) -> tuple[Block, ...]:
    """The blocks with what was still arriving ended: the text's mark goes, the reasoning folds with its time."""
    out: list[Block] = []
    for block in blocks:
        if isinstance(block, TextBlock) and block.streaming:
            block = replace(block, streaming=False)
        elif isinstance(block, ReasoningBlock) and block.running:
            block = replace(block, seconds=max(0.0, now - block.started), folded=True)
        out.append(block)
    return tuple(out)


def _tool_index(blocks: tuple[Block, ...], id: str) -> int | None:
    for index, block in enumerate(blocks):
        if isinstance(block, ToolBlock) and block.id == id:
            return index
    return None


def _set(blocks: tuple[Block, ...], index: int, block: Block) -> tuple[Block, ...]:
    return (*blocks[:index], block, *blocks[index + 1 :])


def _end_turn(chat: Chat, now: float, status: Status, tools_become: TaskState | None, note: NoteBlock | None = None) -> Chat:
    if not chat.turns:
        return replace(chat, status=status)
    blocks = list(_settled(_blocks(chat), now))
    if tools_become is not None:
        for index, block in enumerate(blocks):
            if isinstance(block, ToolBlock) and block.state in ("waiting", "running"):
                blocks[index] = replace(block, state=tools_become)
    if note is not None:
        blocks.append(note)
    return replace(_with_blocks(chat, tuple(blocks)), status=status)


def apply(chat: Chat, event: Event, now: float = 0.0) -> Chat:
    """The conversation once `event` has happened, at `now` seconds."""
    match event:
        case TurnStarted(who=who, text=text):
            if chat.turns:
                chat = _with_blocks(chat, _settled(_blocks(chat), now))
            turn = Turn(who, (TextBlock(text),) if text else ())
            return replace(chat, turns=(*chat.turns, turn), status="thinking")

        case ReasoningPiece(text=text):
            chat = _assistant(chat)
            blocks = _blocks(chat)
            if blocks and isinstance(blocks[-1], ReasoningBlock) and blocks[-1].running:
                last = blocks[-1]
                blocks = _set(blocks, len(blocks) - 1, replace(last, text=last.text + text))
            else:
                blocks = (*_settled(blocks, now), ReasoningBlock(text, started=now))
            return replace(_with_blocks(chat, blocks), status="thinking")

        case ReasoningEnded():
            if not chat.turns:
                return chat
            blocks = tuple(
                replace(b, seconds=max(0.0, now - b.started), folded=True) if isinstance(b, ReasoningBlock) and b.running else b
                for b in _blocks(chat)
            )
            return _with_blocks(chat, blocks)

        case TextPiece(text=text):
            chat = _assistant(chat)
            blocks = _blocks(chat)
            if blocks and isinstance(blocks[-1], TextBlock) and blocks[-1].streaming:
                last = blocks[-1]
                blocks = _set(blocks, len(blocks) - 1, replace(last, text=last.text + text))
            else:
                blocks = (*_settled(blocks, now), TextBlock(text, streaming=True))
            return replace(_with_blocks(chat, blocks), status="writing")

        case PlanSet(tasks=tasks):
            chat = _assistant(chat)
            blocks = _blocks(chat)
            for index, block in enumerate(blocks):
                if isinstance(block, PlanBlock):
                    return _with_blocks(chat, _set(blocks, index, PlanBlock(tasks)))
            return _with_blocks(chat, (*_settled(blocks, now), PlanBlock(tasks)))

        case ToolStarted(id=id, name=name, summary=summary, arguments=arguments):
            chat = _assistant(chat)
            blocks = _blocks(chat)
            index = _tool_index(blocks, id)
            if index is None:
                blocks = (*_settled(blocks, now), ToolBlock(id, name, summary, arguments))
            else:
                old = blocks[index]
                assert isinstance(old, ToolBlock)
                blocks = _set(blocks, index, replace(old, name=name, summary=summary, arguments=arguments, state="running"))
            return replace(_with_blocks(chat, blocks), status="tool")

        case ApprovalAsked(id=id, tool=tool, touches=touches, risk=risk):
            chat = _assistant(chat)
            answer: Answer | None = "always" if tool in chat.always else None
            approval = Approval(tool, touches, risk, answer)
            blocks = _blocks(chat)
            index = _tool_index(blocks, id)
            if index is None:
                blocks = (*_settled(blocks, now), ToolBlock(id, tool, state="waiting", approval=approval))
            else:
                old = blocks[index]
                assert isinstance(old, ToolBlock)
                blocks = _set(blocks, index, replace(old, approval=approval))
            return replace(_with_blocks(chat, blocks), status="tool" if answer else "approval")

        case ApprovalAnswered(id=id, answer=answer):
            blocks = _blocks(chat)
            index = _tool_index(blocks, id)
            if index is None:
                return chat
            old = blocks[index]
            assert isinstance(old, ToolBlock)
            if old.approval is None or old.approval.answer is not None:
                return chat
            block = replace(old, approval=replace(old.approval, answer=answer))
            if answer == "deny":
                block = replace(block, state="cancelled")
            always = chat.always | {old.approval.tool} if answer == "always" else chat.always
            status: Status = "thinking" if answer == "deny" else "tool"
            return replace(_with_blocks(chat, _set(blocks, index, block)), always=always, status=status)

        case ToolEnded(id=id, state=state, result=result, duration=duration):
            blocks = _blocks(chat)
            index = _tool_index(blocks, id)
            if index is None:
                return chat
            old = blocks[index]
            assert isinstance(old, ToolBlock)
            blocks = _set(blocks, index, replace(old, state=state, result=result, duration=duration))
            return replace(_with_blocks(chat, blocks), status="thinking" if chat.busy else chat.status)

        case UsageSet(used=used, limit=limit):
            return replace(chat, used=used, limit=limit)

        case TurnDone():
            return _end_turn(chat, now, "ready", None)

        case TurnStopped():
            return _end_turn(chat, now, "stopped", "cancelled")

        case TurnFailed(message=message):
            return _end_turn(chat, now, "error", "failed", NoteBlock(message, "error"))

    raise TypeError(f"not an event: {event!r}")


# ---------------------------------------------------------------------------------------------------- folding


def foldable(chat: Chat) -> list[tuple[int, int]]:
    """The blocks that fold (reasoning, tool calls), as (turn, block) positions, in reading order."""
    return [
        (t, b)
        for t, turn in enumerate(chat.turns)
        for b, block in enumerate(turn.blocks)
        if isinstance(block, (ReasoningBlock, ToolBlock))
    ]


def toggled(chat: Chat, position: tuple[int, int]) -> Chat:
    """The chat with the block at `position` folded if it was unfolded, unfolded otherwise."""
    t, b = position
    if not (0 <= t < len(chat.turns) and 0 <= b < len(chat.turns[t].blocks)):
        return chat
    turn = chat.turns[t]
    block = turn.blocks[b]
    if not isinstance(block, (ReasoningBlock, ToolBlock)):
        return chat
    turn = replace(turn, blocks=_set(turn.blocks, b, replace(block, folded=not block.folded)))
    return replace(chat, turns=_set(chat.turns, t, turn))  # type: ignore[arg-type]
