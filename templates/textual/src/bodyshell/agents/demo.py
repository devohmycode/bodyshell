"""The demo agent: a script of events, each after a wait, played on a clock. No model, no network, no key.

Sending a message plays `FIRST`, and every later message `SECOND`, a shorter exchange that calls the same tool (with
Always allow, it then runs without asking). An approval holds the script until the person answers; Deny plays the
script's `denied` steps instead of the rest, and `stop()` drops what is left.

The sample exchange (messages, file names, code) is data, in English only; the labels around it are in the catalogues.
To plug a real agent in, see `AgentSource` in `session.py`.
"""

from __future__ import annotations

import re
from collections.abc import Callable
from dataclasses import dataclass

from .clock import Clock, Pending
from .events import (
    Answer,
    ApprovalAsked,
    DiffLine,
    DiffResult,
    Event,
    PlanSet,
    ReasoningEnded,
    ReasoningPiece,
    Task,
    TextPiece,
    TextResult,
    ToolEnded,
    ToolStarted,
    TurnDone,
    TurnFailed,
    TurnStarted,
    TurnStopped,
    UsageSet,
)

MODEL = "demo-model"
CONTEXT_LIMIT = 200_000


@dataclass(frozen=True)
class Step:
    delay: float
    """Seconds to wait before the event."""
    event: Event


@dataclass(frozen=True)
class Script:
    steps: tuple[Step, ...]
    denied: tuple[Step, ...] = ()
    """What follows a Deny instead of the rest: the call is cancelled and the turn closes."""


def _stream(text: str, every: float = 0.04) -> tuple[Step, ...]:
    """A text sent word by word, as a model streams it."""
    return tuple(Step(every, TextPiece(piece)) for piece in re.findall(r"\S+\s*|\s+", text))


SETTINGS_RS = """//! The user's settings, kept in settings.toml.
//!
//! A missing or unreadable file gives the defaults.

use std::path::PathBuf;

use serde::{Deserialize, Serialize};

/// What the Appearance page changes.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(default)]
pub struct Settings {
    pub theme: String,
    pub language: String,
    pub symbols: String,
    pub pane: bool,
}

/// Where the file lives.
pub fn path() -> PathBuf {"""

TEST_OUTPUT = """running 12 tests
test settings::tests::defaults ... ok
test settings::tests::unknown_theme ... ok
test theme::tests::system_follows_the_terminal ... ok
test result: ok. 12 passed; 0 failed; finished in 3.38s"""

TASKS = ("Read the module", "Rename it", "Run the tests")


def _plan(*states: str) -> PlanSet:
    return PlanSet(tuple(Task(title, state) for title, state in zip(TASKS, states)))  # type: ignore[arg-type]


FIRST = Script(
    steps=(
        Step(0.3, TurnStarted("assistant")),
        Step(0.1, UsageSet(3_100, CONTEXT_LIMIT)),
        Step(0.2, ReasoningPiece("The field is read in two places, ")),
        Step(1.5, ReasoningPiece("and one test names it.")),
        Step(2.5, ReasoningEnded()),
        *_stream("I'll rename the module, then run the tests."),
        Step(0.3, _plan("running", "waiting", "waiting")),
        Step(0.2, ToolStarted("t1", "read_file", "src/settings.rs", "path: src/settings.rs")),
        Step(0.2, ToolEnded("t1", "done", TextResult(SETTINGS_RS), 0.2)),
        Step(0.1, UsageSet(12_400, CONTEXT_LIMIT)),
        Step(0.2, _plan("done", "running", "waiting")),
        Step(0.3, ApprovalAsked("t2", "edit_file", "src/settings.rs  +1 -1", "low")),
        Step(0.1, ToolStarted("t2", "edit_file", "src/settings.rs")),
        Step(
            0.1,
            ToolEnded(
                "t2",
                "done",
                DiffResult(
                    "src/settings.rs",
                    (
                        DiffLine(" ", 12, "pub struct Settings {"),
                        DiffLine("-", 13, "    pub theme: String,"),
                        DiffLine("+", 13, "    pub theme: Theme,"),
                        DiffLine(" ", 14, "    pub language: String,"),
                    ),
                ),
                0.1,
            ),
        ),
        Step(0.2, _plan("done", "done", "running")),
        Step(0.2, ToolStarted("t3", "run_tests", "cargo test", "command: cargo test")),
        Step(3.4, ToolEnded("t3", "done", TextResult(TEST_OUTPUT), 3.4)),
        Step(0.2, _plan("done", "done", "done")),
        *_stream("Done: `Settings.theme` is now a `Theme`, and the 12 tests pass."),
        Step(0.1, UsageSet(16_900, CONTEXT_LIMIT)),
        Step(0.1, TurnDone()),
    ),
    denied=(
        Step(0.2, _plan("done", "cancelled", "cancelled")),
        *_stream("All right: I left src/settings.rs as it was."),
        Step(0.1, TurnDone()),
    ),
)

SECOND = Script(
    steps=(
        Step(0.3, TurnStarted("assistant")),
        Step(0.1, UsageSet(18_200, CONTEXT_LIMIT)),
        *_stream("It is an enum with the three choices of the Appearance page:\n"),
        *(
            Step(0.15, TextPiece(line))
            for line in ("```rust\n", "pub enum Theme {\n", "    System,\n", "    Dark,\n", "    Light,\n", "}\n", "```\n")
        ),
        *_stream("I'll say where it is set, in a comment above it."),
        Step(0.3, ApprovalAsked("t4", "edit_file", "src/theme.rs  +1 -0", "low")),
        Step(0.1, ToolStarted("t4", "edit_file", "src/theme.rs")),
        Step(
            0.1,
            ToolEnded(
                "t4",
                "done",
                DiffResult(
                    "src/theme.rs",
                    (
                        DiffLine("+", 1, "/// Set on the Appearance page, kept in settings.toml."),
                        DiffLine(" ", 2, "pub enum Theme {"),
                    ),
                ),
                0.1,
            ),
        ),
        Step(0.1, UsageSet(18_900, CONTEXT_LIMIT)),
        Step(0.1, TurnDone()),
    ),
    denied=(
        *_stream("All right: no comment, then."),
        Step(0.1, TurnDone()),
    ),
)


class DemoAgent:
    """Plays `FIRST`, then `SECOND` for every later message, on the clock it is given."""

    model = MODEL
    context_limit = CONTEXT_LIMIT

    def __init__(self, clock: Clock) -> None:
        self.clock = clock
        self.sent = 0
        self._script = FIRST
        self._steps: list[Step] = []
        self._pending: Pending | None = None
        self._waiting: str | None = None
        self._emit: Callable[[Event], None] = lambda event: None

    def send(self, text: str, emit: Callable[[Event], None]) -> None:
        self._script = FIRST if self.sent == 0 else SECOND
        self.sent += 1
        self._emit = emit
        self._steps = list(self._script.steps)
        self._next()

    def _next(self) -> None:
        if self._steps:
            self._pending = self.clock.later(self._steps[0].delay, self._play)

    def _play(self) -> None:
        self._pending = None
        if not self._steps:
            return
        event = self._steps.pop(0).event
        if isinstance(event, ApprovalAsked):
            # Waits for the answer, which may come at once, while the event is applied (a tool always allowed).
            self._waiting = event.id
            self._emit(event)
            return
        self._emit(event)
        self._next()

    def answer(self, id: str, answer: Answer) -> None:
        if self._waiting != id:
            return
        self._waiting = None
        if answer == "deny":
            self._steps = list(self._script.denied)
        self._next()

    def stop(self) -> None:
        self._cancel()
        self._emit(TurnStopped())

    def fail(self, message: str) -> None:
        """Simulate a recoverable failure without leaving a pending event on the clock."""
        self._cancel()
        self._emit(TurnFailed(message))

    def resume(self) -> None:
        """Replay the interrupted script in a fresh assistant turn, asking for permission again."""
        first, *self._steps = self._script.steps
        self._emit(first.event)
        self._next()

    def _cancel(self) -> None:
        if self._pending is not None:
            self._pending.cancel()
            self._pending = None
        self._steps = []
        self._waiting = None
