"""The eleven components of the Agent page (module agents), each on its own in a small app with the template's theme:
how it renders with Unicode and with ASCII symbols, and its keys."""

from __future__ import annotations

from collections.abc import Callable, Iterable

import pytest
from conftest import screen_lines, wait_for
from textual.app import App, ComposeResult
from textual.binding import Binding
from textual.content import Content
from textual.message import Message as TextualMessage
from textual.widget import Widget

from bodyshell.agents import (
    STYLESHEET as AGENT_STYLESHEET,
)
from bodyshell.agents import (
    Approval,
    CodeBlock,
    Composer,
    Conversation,
    Diff,
    Message,
    Plan,
    Reasoning,
    StatusLine,
    StreamingText,
    ToolCall,
)
from bodyshell.agents.composer import ComposerInput
from bodyshell.agents.events import (
    Approval as ApprovalData,
)
from bodyshell.agents.events import (
    Chat,
    CodeResult,
    DiffLine,
    DiffResult,
    PlanBlock,
    ReasoningBlock,
    Task,
    TextBlock,
    TextResult,
    ToolBlock,
    Turn,
)
from bodyshell.agents.status_line import meter_style
from bodyshell.components import STYLESHEET
from bodyshell.symbols import ASCII, UNICODE, Symbols
from bodyshell.theme import all_themes

pytestmark = pytest.mark.agents

BOTH = pytest.mark.parametrize("symbols", [UNICODE, ASCII], ids=["unicode", "ascii"])

DIFF = DiffResult(
    "src/settings.rs",
    (
        DiffLine(" ", 12, "pub struct Settings {"),
        DiffLine("-", 13, "    pub theme: String,"),
        DiffLine("+", 13, "    pub theme: Theme,"),
        DiffLine(" ", 14, "    pub language: String,"),
    ),
)


class Harness(App[None]):
    """A few components, the theme, both stylesheets, and the shell's `q` and `?`."""

    CSS_PATH = [STYLESHEET, AGENT_STYLESHEET]
    BINDINGS = [Binding("q", "quit"), Binding("question_mark", "helped")]

    def __init__(self, make: Callable[[], Iterable[Widget]], symbols: Symbols = UNICODE) -> None:
        super().__init__()
        self.make = make
        self.symbols = symbols
        self.messages: list[TextualMessage] = []
        self.helped = False
        for theme in all_themes():
            self.register_theme(theme)
        self.theme = "shell-dark"

    def compose(self) -> ComposeResult:
        yield from self.make()

    def action_helped(self) -> None:
        self.helped = True

    def on_approval_answered(self, message: Approval.Answered) -> None:
        self.messages.append(message)

    def on_approval_stopped(self, message: Approval.Stopped) -> None:
        self.messages.append(message)

    def on_composer_submitted(self, message: Composer.Submitted) -> None:
        self.messages.append(message)

    def on_composer_stopped(self, message: Composer.Stopped) -> None:
        self.messages.append(message)

    def on_conversation_folded(self, message: Conversation.Folded) -> None:
        self.messages.append(message)


def rows(app: App[object], first: int = 0, count: int | None = None) -> list[str]:
    lines = [line.rstrip() for line in screen_lines(app)]
    return lines[first : None if count is None else first + count]


def plain(widget: Widget) -> str:
    rendered = widget.render()
    return rendered.plain if isinstance(rendered, Content) else str(rendered)


# ---------------------------------------------------------------------------------------------------- text and code


@BOTH
async def test_streaming_text(symbols: Symbols) -> None:
    app = Harness(lambda: [StreamingText("It is an enum", streaming=True)], symbols)
    async with app.run_test(size=(40, 4)) as pilot:
        text = app.query_one(StreamingText)
        assert plain(text) == "It is an enum" + ("▍" if symbols is UNICODE else "_")
        text.show("It is an enum with three choices, which wraps at the width of the area.", streaming=False)
        await pilot.pause()
        assert rows(app, 0, 2) == ["It is an enum with three choices, which", "wraps at the width of the area."]


@BOTH
async def test_code_block(symbols: Symbols) -> None:
    code = "pub enum Theme {\n    System,\n    Dark,\n    Light,\n}"
    app = Harness(lambda: [CodeBlock("rust", code)], symbols)
    async with app.run_test(size=(40, 8)):
        assert rows(app, 0, 6) == ["rust", "1  pub enum Theme {", "2      System,", "3      Dark,", "4      Light,", "5  }"]
    ellipsis = "…" if symbols is UNICODE else "..."
    app = Harness(lambda: [CodeBlock("rust", "let theme = Theme::System; // the default", streaming=True)], symbols)
    async with app.run_test(size=(20, 3)):
        assert rows(app, 0, 2) == ["rust", "1  let theme = Them" + ellipsis if symbols is UNICODE else "1  let theme = Th..."]


@BOTH
async def test_diff(symbols: Symbols) -> None:
    app = Harness(lambda: [Diff(DIFF)], symbols)
    async with app.run_test(size=(40, 6)):
        assert rows(app, 0, 5) == [
            "src/settings.rs  +1 -1",
            "12   pub struct Settings {",
            "13 -     pub theme: String,",
            "13 +     pub theme: Theme,",
            "14       pub language: String,",
        ]
    app = Harness(lambda: [Diff(DIFF, counts=False)], symbols)
    async with app.run_test(size=(40, 6)):
        assert rows(app, 0, 1) == ["src/settings.rs"]


# ---------------------------------------------------------------------------------------------------- blocks


@BOTH
async def test_plan(symbols: Symbols) -> None:
    tasks = (Task("Read", "done"), Task("Rename", "running"), Task("Test", "waiting"), Task("Push", "failed"), Task("Tag", "cancelled"))
    app = Harness(lambda: [Plan(PlanBlock(tasks))], symbols)
    async with app.run_test(size=(30, 7)):
        marks = "✓●○✗–" if symbols is UNICODE else "+*ox-"
        assert rows(app, 0, 6) == [
            "Plan 1/5",
            f"  {marks[0]} Read",
            f"  {marks[1]} Rename",
            f"  {marks[2]} Test",
            f"  {marks[3]} Push",
            f"  {marks[4]} Tag",
        ]


@BOTH
async def test_reasoning(symbols: Symbols) -> None:
    thinking = ReasoningBlock("The field is read in two places.", started=10.0)
    app = Harness(lambda: [Reasoning(thinking, now=13.4)], symbols)
    async with app.run_test(size=(40, 4)) as pilot:
        dots = "…" if symbols is UNICODE else "..."
        assert rows(app, 0, 1) == [f"Thinking{dots} 3 s"]
        reasoning = app.query_one(Reasoning)
        reasoning.show(ReasoningBlock(thinking.text, started=10.0, seconds=4.2, folded=True), now=20.0)
        await pilot.pause()
        folded, unfolded = ("▸", "▾") if symbols is UNICODE else (">", "v")
        assert rows(app, 0, 2) == [f"{folded} Thought for 4 s", ""]
        reasoning.show(ReasoningBlock(thinking.text, started=10.0, seconds=4.2, folded=False), now=20.0)
        await pilot.pause()
        assert rows(app, 0, 2) == [f"{unfolded} Thought for 4 s", "  The field is read in two places."]


@BOTH
async def test_tool_call(symbols: Symbols) -> None:
    done, dot = ("✓", "·") if symbols is UNICODE else ("+", "-")
    read = ToolBlock("t1", "read_file", "src/settings.rs", "path: src/settings.rs", "done", TextResult("\n".join(f"line {n}" for n in range(1, 21))), 0.2)
    app = Harness(lambda: [ToolCall(read)], symbols)
    async with app.run_test(size=(50, 20)) as pilot:
        assert rows(app, 0, 1) == [f"{done} read_file  src/settings.rs" + " " * 17 + "0.2 s"]
        call = app.query_one(ToolCall)
        call.show(ToolBlock(**{**read.__dict__, "folded": False}))
        await pilot.pause()
        lines = rows(app)
        assert lines[1:4] == ["    path: src/settings.rs", "    line 1", "    line 2"]
        more = "…" if symbols is UNICODE else "..."
        assert lines[14] == f"    {more} 8 more lines"  # twelve lines at most
        edit = ToolBlock("t2", "edit_file", "src/settings.rs", "", "done", DIFF, 0.1, ApprovalData("edit_file", "x", "low", "once"))
        call.show(edit)
        await pilot.pause()
        # Too long for 50 columns: the left part is cut with an ellipsis, the right one stays whole.
        cut = "src/settings.r…" if symbols is UNICODE else "src/settings..."
        assert rows(app, 0, 1) == [f"{done} edit_file  {cut}  allowed once {dot} 0.1 s"]


@BOTH
async def test_approval(symbols: Symbols) -> None:
    app = Harness(lambda: [Approval("t2", "edit_file", "src/settings.rs  +1 -1", "low")], symbols)
    async with app.run_test(size=(60, 6)) as pilot:
        if symbols is UNICODE:
            expected = [
                "┌ Allow edit_file? ───────────────────── low risk ─┐",
                "│ src/settings.rs  +1 -1                           │",
                "│ [ Allow once ]  [ Always allow ]  [ Deny ]       │",
                "└──────────────────────────────────────────────────┘",
            ]
        else:
            expected = [
                "+ Allow edit_file? --------------------- low risk -+",
                "| src/settings.rs  +1 -1                           |",
                "| [ Allow once ]  [ Always allow ]  [ Deny ]       |",
                "+--------------------------------------------------+",
            ]
        assert rows(app, 0, 4) == expected
        card = app.query_one(Approval)
        card.focus()
        await pilot.press("right", "enter", "y", "n", "a")
        await pilot.press("q", "3")  # nothing while the question is open: q does not quit
        await pilot.press("escape")
        await pilot.press("question_mark")
        await pilot.pause()
        answers = [m.answer for m in app.messages if isinstance(m, Approval.Answered)]
        assert answers == ["always", "once", "deny", "always"]
        assert any(isinstance(m, Approval.Stopped) for m in app.messages)
        assert app.return_code is None and app.helped


async def test_approval_shows_a_high_risk() -> None:
    app = Harness(lambda: [Approval("t9", "delete_file", "the whole folder", "high")])
    async with app.run_test(size=(60, 6)):
        assert rows(app, 0, 1)[0].endswith(" high risk ─┐")


# ---------------------------------------------------------------------------------------------------- the turn and its parts


@BOTH
async def test_message(symbols: Symbols) -> None:
    turn = Turn(
        "assistant",
        (
            TextBlock("It is an enum:\n```rust\npub enum Theme {\n    Light,", streaming=True),
        ),
    )
    app = Harness(lambda: [Message(Turn("user", (TextBlock("Show me the new type."),)), 0), Message(turn, 1)], symbols)
    async with app.run_test(size=(40, 10)):
        mark = "▍" if symbols is UNICODE else "_"
        assert rows(app, 0, 8) == [
            "You",
            "  Show me the new type.",
            "",
            "Assistant",
            "  It is an enum:",
            "    rust",
            "    1  pub enum Theme {",
            f"    2      Light,{mark}",
        ]


@BOTH
async def test_conversation_follows_and_lets_go(symbols: Symbols) -> None:
    def chat(count: int) -> Chat:
        return Chat(turns=tuple(Turn("user" if n % 2 == 0 else "assistant", (TextBlock(f"Line {n}"),)) for n in range(count)))

    app = Harness(lambda: [Conversation()], symbols)
    async with app.run_test(size=(30, 8)) as pilot:
        conversation = app.query_one(Conversation)
        conversation.show(chat(2))
        await pilot.pause()
        assert rows(app, 0, 5) == ["You", "  Line 0", "", "Assistant", "  Line 1"]
        conversation.show(chat(6))
        assert await wait_for(pilot, lambda: conversation.scroll_y == conversation.max_scroll_y > 0)
        assert conversation.following
        conversation.scroll_home(animate=False)
        await pilot.pause()
        assert not conversation.following
        conversation.show(chat(8))
        await pilot.pause()
        more = "↓" if symbols is UNICODE else "v"
        assert rows(app)[-1].endswith(f"{more} new")
        conversation.focus()
        await pilot.press("end")
        assert await wait_for(pilot, lambda: conversation.following and conversation.scroll_y == conversation.max_scroll_y)
        assert not rows(app)[-1].endswith("new")


async def test_conversation_moves_between_the_blocks_that_fold() -> None:
    turn = Turn(
        "assistant",
        (
            ReasoningBlock("Hmm.", seconds=1.0),
            TextBlock("Sure."),
            ToolBlock("t1", "read_file", "a.txt", state="done", duration=0.1),
        ),
    )
    app = Harness(lambda: [Conversation()])
    async with app.run_test(size=(40, 10)) as pilot:
        conversation = app.query_one(Conversation)
        conversation.show(Chat(turns=(turn,)))
        conversation.focus()
        await pilot.pause()
        assert conversation.selected == (0, 2)  # the latest block that folds
        await pilot.press("up", "enter", "down", "space")
        folded = [m.position for m in app.messages if isinstance(m, Conversation.Folded)]
        assert folded == [(0, 0), (0, 2)]


# ---------------------------------------------------------------------------------------------------- composer and status line


@BOTH
async def test_composer(symbols: Symbols) -> None:
    app = Harness(lambda: [Composer()], symbols)
    async with app.run_test(size=(40, 6)) as pilot:
        composer = app.query_one(Composer)
        assert rows(app, 0, 1) == ["> Write a message"]
        app.query_one(ComposerInput).focus()
        await pilot.press("q", "1", "question_mark")
        assert composer.input.text == "q1?"  # text, not keys of the shell
        assert app.return_code is None and not app.helped
        await pilot.press("ctrl+j", "x")
        assert await wait_for(pilot, lambda: composer.input.outer_size.height == 2)  # one line, growing
        await pilot.press("enter")
        submitted = [m.text for m in app.messages if isinstance(m, Composer.Submitted)]
        assert submitted == ["q1?\nx"]
        await pilot.press(*["ctrl+j"] * 7)
        assert await wait_for(pilot, lambda: composer.input.outer_size.height == 5)  # to five at most
        composer.clear()
        composer.history = ["Earlier"]
        await pilot.press("up")
        assert composer.input.text == "Earlier"
        composer.clear()
        composer.set_state(busy=True, waiting=True)
        await pilot.pause()
        dots = "…" if symbols is UNICODE else "..."
        assert rows(app, 0, 1) == [f"> Waiting for your answer{dots}"]
        await pilot.press("q", "w")
        assert composer.input.text == "" and app.return_code is None  # takes no text, and q does not quit
        await pilot.press("escape")
        assert any(isinstance(m, Composer.Stopped) for m in app.messages)


@BOTH
async def test_status_line(symbols: Symbols) -> None:
    app = Harness(lambda: [StatusLine("demo-model", 12_400, 200_000, "approval")], symbols)
    async with app.run_test(size=(70, 3)) as pilot:
        dot = "·" if symbols is UNICODE else "-"
        assert rows(app, 0, 1) == [f"  demo-model {dot} 12.4k / 200k (6%) {dot} waiting for approval"]
        app.query_one(StatusLine).show("demo-model", 18_200, 200_000, "writing")
        await pilot.pause()
        dots = "…" if symbols is UNICODE else "..."
        assert rows(app, 0, 1) == [f"  demo-model {dot} 18.2k / 200k (9%) {dot} writing{dots}"]


def test_the_context_meter_warns_then_alarms() -> None:
    assert [meter_style(p) for p in (6, 79, 80, 94, 95, 100)] == [
        "$text-muted",
        "$text-muted",
        "$warning",
        "$warning",
        "$danger",
        "$danger",
    ]


async def test_code_results_unfold_as_code() -> None:
    block = ToolBlock("t1", "show", "theme.toml", state="done", result=CodeResult("toml", 'theme = "dark"'), duration=0.1, folded=False)
    app = Harness(lambda: [ToolCall(block)])
    async with app.run_test(size=(40, 5)):
        assert rows(app, 1, 2) == ["    toml", '    1  theme = "dark"']
