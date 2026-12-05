"""Code block: code with the name of its language above it and line numbers."""

from __future__ import annotations

from textual.content import Content

from .marks import Drawn, Part, line, mark


class CodeBlock(Drawn):
    """Code, uncoloured, each line with its number; a line that does not hold is cut with an ellipsis. While
    `streaming`, the last line ends with the `▍` mark."""

    KIND = "code"

    def __init__(
        self,
        language: str,
        code: str,
        streaming: bool = False,
        *,
        id: str | None = None,
        classes: str | None = None,
    ) -> None:
        super().__init__(id=id, classes=classes)
        self.language = language
        self.code = code
        self.streaming = streaming

    def show(self, language: str, code: str, streaming: bool) -> None:
        if (language, code, streaming) != (self.language, self.code, self.streaming):
            self.language, self.code, self.streaming = language, code, streaming
            self.refresh(layout=True)

    def rows(self, width: int) -> list[Content]:
        code = self.code[:-1] if self.code.endswith("\n") else self.code
        code_lines = code.split("\n") if code else []
        digits = len(str(max(1, len(code_lines))))
        rows = [line(self, [(self.language, "$text-muted")], width=width)] if self.language else []
        for number, text in enumerate(code_lines, start=1):
            parts: list[Part] = [(f"{number:>{digits}}", "$text-muted"), ("  ", ""), (text.expandtabs(4), "")]
            if self.streaming and number == len(code_lines):
                parts.append((mark(self, "arriving"), "$accent"))
            rows.append(line(self, parts, width=width))
        if self.streaming and not code_lines:
            rows.append(line(self, [(mark(self, "arriving"), "$accent")], width=width))
        return rows
