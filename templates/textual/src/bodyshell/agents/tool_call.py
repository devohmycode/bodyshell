"""Tool call: one line with its state mark, its name, a summary of its arguments and its duration; unfolded, its
arguments and its result."""

from __future__ import annotations

from textual.containers import Vertical
from textual.content import Content
from textual.widget import Widget

from ..i18n import t
from ..symbols import symbols_of
from .approval import Approval
from .code_block import CodeBlock
from .diff import Diff, counts
from .events import CodeResult, DiffResult, TextResult, ToolBlock
from .marks import Drawn, Part, duration, line, state_mark

MAX_LINES = 12
"""An unfolded result shows this many lines at most, then how many more there are."""

NOTE_KEYS = {"once": "agent.allowed_once", "always": "agent.always_allowed", "deny": "agent.denied"}


class ToolLine(Drawn):
    """The call's one line: `✓ edit_file  src/settings.rs  +1 -1` and, on the right, the answer to its approval and
    its duration (`allowed once · 0.1 s`)."""

    def __init__(self, block: ToolBlock) -> None:
        super().__init__()
        self.block = block

    def rows(self, width: int) -> list[Content]:
        block = self.block
        plain = self.has_class("-selected")
        left: list[Part] = [state_mark(self, block.state), (" ", ""), (block.name, "bold")]
        if block.summary:
            left += [("  ", ""), (block.summary, "")]
        if isinstance(block.result, DiffResult):
            left += [("  ", ""), *counts(block.result)]
        right: list[Part] = []
        if block.approval is not None and block.approval.answer is not None:
            right.append((t(NOTE_KEYS[block.approval.answer]), "$text-muted"))
        if block.duration is not None:
            if right:
                right.append((f" {symbols_of(self).dot} ", "$text-muted"))
            right.append((duration(block.duration), "$text-muted"))
        if plain:
            left = [(text, "") for text, _ in left]
            right = [(text, "") for text, _ in right]
        return [line(self, left, right, width=width)]


class ResultText(Drawn):
    """Text lines, twelve at most, then `… 8 more lines`; each line cut at the right edge."""

    def __init__(self, text: str, style: str = "") -> None:
        super().__init__()
        self.text = text
        self.style = style

    def rows(self, width: int) -> list[Content]:
        text_lines = self.text.rstrip("\n").split("\n")
        rows = [line(self, [(text.expandtabs(4), self.style)], width=width) for text in text_lines[:MAX_LINES]]
        if len(text_lines) > MAX_LINES:
            more = t("agent.more_lines", ellipsis=symbols_of(self).ellipsis, count=len(text_lines) - MAX_LINES)
            rows.append(line(self, [(more, "$text-muted")], width=width))
        return rows


class ToolCall(Vertical):
    """A tool call. While it waits for an approval, the approval's card stands in for its line; once answered, the
    answer is a note on the line. Enter or Space on the block (in the focused conversation) unfolds its arguments and
    its result: text, a diff (`Diff`) or code (`CodeBlock`)."""

    KIND = "tool"

    def __init__(self, block: ToolBlock, selected: bool = False, *, id: str | None = None) -> None:
        super().__init__(id=id)
        self.block = block
        self.selected = selected
        self._shape: tuple[object, ...] | None = None

    def compose(self):
        yield from self._widgets()

    def on_mount(self) -> None:
        self._shape = self._shape_of(self.block)
        self._mark()

    @staticmethod
    def _shape_of(block: ToolBlock) -> tuple[object, ...]:
        return (block.asking, block.folded, type(block.result), bool(block.arguments))

    def _widgets(self) -> list[Widget]:
        block = self.block
        if block.asking:
            assert block.approval is not None
            approval = block.approval
            return [Approval(block.id, approval.tool, approval.touches, approval.risk, id="agent-approval")]
        widgets: list[Widget] = [ToolLine(block)]
        if not block.folded:
            details: list[Widget] = []
            if block.arguments:
                details.append(ResultText(block.arguments, "$text-muted"))
            result = block.result
            if isinstance(result, TextResult):
                details.append(ResultText(result.text))
            elif isinstance(result, DiffResult):
                details.append(Diff(result, counts=False))
            elif isinstance(result, CodeResult):
                details.append(CodeBlock(result.language, result.code))
            if details:
                widgets.append(Vertical(*details, classes="tool-details"))
        return widgets

    def show(self, block: ToolBlock, selected: bool = False) -> None:
        if (block, selected) == (self.block, self.selected):
            return
        self.block, self.selected = block, selected
        if not self.is_mounted:
            return
        shape = self._shape_of(block)
        if shape != self._shape:
            self._shape = shape
            self.remove_children()
            self.mount_all(self._widgets())
            self.call_after_refresh(self._mark)
            return
        for child in self.query(ToolLine):
            child.block = block
            child.refresh()
        for diff in self.query(Diff):
            if isinstance(block.result, DiffResult):
                diff.show(block.result, counts=False)
        self._mark()

    def _mark(self) -> None:
        for child in self.query(ToolLine):
            child.set_class(self.selected, "-selected")
            child.refresh()
