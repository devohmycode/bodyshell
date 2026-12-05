"""The clock the agent page and the demo run on: Textual's timers in the app, a clock the tests move by hand."""

from __future__ import annotations

import heapq
import time
from collections.abc import Callable
from typing import Protocol

from textual.app import App
from textual.timer import Timer


class Pending(Protocol):
    def cancel(self) -> None: ...


class Clock(Protocol):
    def now(self) -> float:
        """Seconds, from any origin."""
        ...

    def later(self, seconds: float, callback: Callable[[], None]) -> Pending:
        """Calls `callback` once, `seconds` from now."""
        ...


class _TimerPending:
    def __init__(self, timer: Timer) -> None:
        self._timer = timer

    def cancel(self) -> None:
        self._timer.stop()


class AppClock:
    """Real time, with the app's timers (they outlive the page, which the shell may compose again)."""

    def __init__(self, app: App[object]) -> None:
        self._app = app

    def now(self) -> float:
        return time.monotonic()

    def later(self, seconds: float, callback: Callable[[], None]) -> Pending:
        return _TimerPending(self._app.set_timer(seconds, callback))


class _ManualPending:
    def __init__(self) -> None:
        self.cancelled = False

    def cancel(self) -> None:
        self.cancelled = True


class ManualClock:
    """A clock that moves only when told to: `advance(seconds)` runs, in their order, the calls that fall due."""

    def __init__(self, start: float = 0.0) -> None:
        self._now = start
        self._queue: list[tuple[float, int, _ManualPending, Callable[[], None]]] = []
        self._count = 0

    def now(self) -> float:
        return self._now

    def later(self, seconds: float, callback: Callable[[], None]) -> Pending:
        pending = _ManualPending()
        self._count += 1
        heapq.heappush(self._queue, (self._now + max(0.0, seconds), self._count, pending, callback))
        return pending

    @property
    def waiting(self) -> int:
        """How many calls are still to come."""
        return sum(1 for _, _, pending, _ in self._queue if not pending.cancelled)

    def advance(self, seconds: float) -> None:
        end = self._now + seconds
        while self._queue and self._queue[0][0] <= end:
            due, _, pending, callback = heapq.heappop(self._queue)
            self._now = max(self._now, due)
            if not pending.cancelled:
                callback()
        self._now = end
