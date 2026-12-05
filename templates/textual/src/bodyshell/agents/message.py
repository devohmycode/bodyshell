"""Message: one turn, who speaks (`You`, `Assistant`), then its blocks in the order they came."""

from __future__ import annotations

from dataclasses import dataclass

from textual.containers import Vertical
from textual.content import Content
from textual.widget import Widget
from textual.widgets import Static

from ..i18n import t
from .code_block import CodeBlock
from .events import NoteBlock, PlanBlock, ReasoningBlock, TextBlock, ToolBlock, Turn
from .plan import Plan
from .reasoning import Reasoning
from .streaming_text import StreamingText
from .tool_call import ToolCall

WHO_KEYS = {"user": "agent.you", "assistant": "agent.assistant"}

FENCE = "```"


def segments(text: str) -> list[tuple[str, str, str]]:
    """A text cut into its plain parts and its fenced code blocks: (`text`, "", body) or (`code`, language, body).
    A block whose closing fence has not arrived yet runs to the end. Nothing else of Markdown is read."""
    out: list[tuple[str, str, str]] = []
    plain: list[str] = []
    code: list[str] | None = None
    language = ""

    def flush_plain() -> None:
        body = "\n".join(plain).strip("\n")
        if body:
            out.append(("text", "", body))
        plain.clear()

    for row in text.split("\n"):
        if code is None and row.startswith(FENCE):
            flush_plain()
            code, language = [], row[len(FENCE) :].strip()
        elif code is not None and row.strip() == FENCE:
            out.append(("code", language, "\n".join(code)))
            code = None
        elif code is not None:
            code.append(row)
        else:
            plain.append(row)
    if code is not None:
        out.append(("code", language, "\n".join(code)))
    flush_plain()
    return out


@dataclass(frozen=True)
class Item:
    """What one widget of a message shows."""

    kind: str
    block: int
    data: object
    streaming: bool = False


def items(turn: Turn) -> list[Item]:
    out: list[Item] = []
    for index, block in enumerate(turn.blocks):
        if isinstance(block, TextBlock):
            parts = segments(block.text)
            if not parts and block.streaming:
                parts = [("text", "", "")]
            for number, part in enumerate(parts):
                last = block.streaming and number == len(parts) - 1
                out.append(Item(part[0], index, part, last))
        elif isinstance(block, ReasoningBlock):
            out.append(Item("reasoning", index, block))
        elif isinstance(block, PlanBlock):
            out.append(Item("plan", index, block))
        elif isinstance(block, ToolBlock):
            out.append(Item("tool", index, block))
        elif isinstance(block, NoteBlock):
            out.append(Item("note", index, block))
    return out


class Note(Static):
    """A line of the conversation that is neither text nor a block: an error, for instance."""

    KIND = "note"


class Message(Vertical):
    """A speaker's name on its own line, then its content indented by two columns: text that wraps, reasoning, a
    plan, tool calls, code. `show` updates the widgets in place and adds the new ones, so that the focus and the
    folds stay as they are while an answer arrives."""

    KIND = "message"

    def __init__(self, turn: Turn, position: int, *, now: float = 0.0, selected: tuple[int, int] | None = None) -> None:
        super().__init__(classes=f"message -{turn.who}")
        self.turn = turn
        self.position = position
        self.now = now
        self.selected = selected

    def compose(self):
        yield Static(Content(t(WHO_KEYS[self.turn.who])), classes="message-who")
        yield Vertical(*[self._widget(item) for item in items(self.turn)], classes="message-blocks")

    def _is_selected(self, item: Item) -> bool:
        return self.selected == (self.position, item.block)

    def _widget(self, item: Item) -> Widget:
        if item.kind == "text":
            return StreamingText(item.data[2], item.streaming)  # type: ignore[index]
        if item.kind == "code":
            return CodeBlock(item.data[1], item.data[2], item.streaming)  # type: ignore[index]
        if item.kind == "reasoning":
            return Reasoning(item.data, self.now, self._is_selected(item))  # type: ignore[arg-type]
        if item.kind == "plan":
            return Plan(item.data)  # type: ignore[arg-type]
        if item.kind == "tool":
            return ToolCall(item.data, self._is_selected(item))  # type: ignore[arg-type]
        note = item.data
        assert isinstance(note, NoteBlock)
        return Note(Content(note.text), classes=f"note -{note.kind}")

    def _update(self, widget: Widget, item: Item) -> None:
        if isinstance(widget, StreamingText):
            widget.show(item.data[2], item.streaming)  # type: ignore[index]
        elif isinstance(widget, CodeBlock):
            widget.show(item.data[1], item.data[2], item.streaming)  # type: ignore[index]
        elif isinstance(widget, Reasoning):
            widget.show(item.data, self.now, self._is_selected(item))  # type: ignore[arg-type]
        elif isinstance(widget, Plan):
            widget.show(item.data)  # type: ignore[arg-type]
        elif isinstance(widget, ToolCall):
            widget.show(item.data, self._is_selected(item))  # type: ignore[arg-type]

    def show(self, turn: Turn, now: float = 0.0, selected: tuple[int, int] | None = None) -> None:
        if (turn, int(now), selected) == (self.turn, int(self.now), self.selected):
            return
        self.turn, self.now, self.selected = turn, now, selected
        if not self.is_mounted:
            return
        container = self.query_one(".message-blocks", Vertical)
        children = list(container.children)
        wanted = items(turn)
        for index, item in enumerate(wanted):
            if index < len(children) and getattr(children[index], "KIND", None) == item.kind:
                self._update(children[index], item)
                continue
            for extra in children[index:]:
                extra.remove()
            container.mount_all([self._widget(rest) for rest in wanted[index:]])
            return
        for extra in children[len(wanted) :]:
            extra.remove()

    def block_widget(self, block: int) -> Widget | None:
        """The widget that shows the turn's block number `block` (the first one, for a text cut in parts)."""
        container = self.query_one(".message-blocks", Vertical)
        for child, item in zip(container.children, items(self.turn)):
            if item.block == block:
                return child
        return None
