"""Diff: a change to a file, its path and `+2 -1`, then the lines with their numbers."""

from __future__ import annotations

from textual.content import Content

from .events import DiffResult
from .marks import Drawn, Part, line

SIGN_STYLES = {"+": "$success", "-": "$danger", " ": ""}


def counts(diff: DiffResult) -> list[Part]:
    """`+2 -1`: the lines added, then removed, always written so."""
    return [(f"+{diff.added}", "$success"), (" ", ""), (f"-{diff.removed}", "$danger")]


class Diff(Drawn):
    """The path (with the counts unless `counts` is false, as in a tool call whose line shows them), then each line
    with its number and its sign: `+` added, `-` removed. The signs carry the meaning, so it reads the same without
    colours; a line that does not hold is cut with an ellipsis."""

    KIND = "diff"

    def __init__(self, diff: DiffResult, counts: bool = True, *, id: str | None = None, classes: str | None = None) -> None:
        super().__init__(id=id, classes=classes)
        self.diff = diff
        self.counts = counts

    def show(self, diff: DiffResult, counts: bool = True) -> None:
        if (diff, counts) != (self.diff, self.counts):
            self.diff, self.counts = diff, counts
            self.refresh(layout=True)

    def rows(self, width: int) -> list[Content]:
        head: list[Part] = [(self.diff.path, "bold")]
        if self.counts:
            head += [("  ", ""), *counts(self.diff)]
        rows = [line(self, head, width=width)]
        digits = max((len(str(diff_line.number)) for diff_line in self.diff.lines), default=1)
        for diff_line in self.diff.lines:
            style = SIGN_STYLES.get(diff_line.sign, "")
            parts: list[Part] = [
                (f"{diff_line.number:>{digits}}", "$text-muted"),
                (" ", ""),
                (diff_line.sign, style),
                (" ", ""),
                (diff_line.text.expandtabs(4), style),
            ]
            rows.append(line(self, parts, width=width))
        return rows
