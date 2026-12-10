"""Leaving gives the terminal back as it was: main screen, cursor, line mode, colours, no mouse or keyboard modes left
on. The app runs in a pseudo-terminal, the test presses a key there, then reads what the app wrote and how it left the
terminal's line settings: on q, on Ctrl+C, after a crash on a key and after a crash while starting.

A pseudo-terminal needs Linux or macOS: on Windows these tests are skipped (CI runs them on Linux and macOS)."""

from __future__ import annotations

import os
import re
import subprocess
import sys
import time
from dataclasses import dataclass

import pytest

import bodyshell

pytestmark = pytest.mark.skipif(sys.platform == "win32", reason="needs a pseudo-terminal, which Windows lacks")

if sys.platform != "win32":
    import fcntl
    import pty
    import select
    import struct
    import termios

PACKAGE = bodyshell.__name__
CRASH_MESSAGE = "a crash for the test"

# The app as `main()` runs it, with a ShellApp that fails: on F12 (`key`) or as soon as it is mounted (`start`).
CRASHING_APP = """
import sys

import {package}.app as app_module
from {package}.__main__ import main
from textual.binding import Binding


class CrashingApp(app_module.ShellApp):
    BINDINGS = [Binding("f12", "crash", priority=True)]

    def action_crash(self) -> None:
        raise RuntimeError("{message}")

    def on_mount(self) -> None:
        if "{when}" == "start":
            raise RuntimeError("{message}")


app_module.ShellApp = CrashingApp
sys.exit(main())
"""

F12 = "\x1b[24~"
CTRL_C = "\x03"

PRIVATE_MODE = re.compile(r"\x1b\[\?([\d;]+)([hl])")
"""A DEC private mode set (h) or reset (l): alternate screen, cursor, mouse, bracketed paste, focus, line wrap…"""
ON_BY_DEFAULT = {"7", "25"}
"""The modes a terminal starts with: line wrap and a visible cursor. Every other mode starts off."""
KEYBOARD_PUSH = re.compile(r"\x1b\[>\d*u")
KEYBOARD_POP = re.compile(r"\x1b\[<(\d*)u")
"""The kitty keyboard protocol: each push needs its pop."""
SGR = re.compile(r"\x1b\[([\d;:]*)m")
"""Select Graphic Rendition: colours and emphasis."""


@dataclass
class Run:
    output: str
    """Everything the app wrote to the terminal."""
    code: int
    """The process's exit code."""
    attributes_before: list[object]
    attributes_after: list[object]
    """The terminal's line settings (echo, line mode, signals…) before the app started and once it had ended."""


def run_in_terminal(command: list[str], keys: str = "", seconds: float = 30.0) -> Run:
    """Runs `command` in an 80 × 24 pseudo-terminal, presses `keys` once the app has drawn its screen, and waits for it
    to end. Without keys, only waits for it to end."""
    master, slave = pty.openpty()
    output = bytearray()

    def read(timeout: float) -> bool:
        ready, _, _ = select.select([master], [], [], timeout)
        if ready:
            output.extend(os.read(master, 65536))
        return bool(ready)

    try:
        fcntl.ioctl(slave, termios.TIOCSWINSZ, struct.pack("HHHH", 24, 80, 0, 0))
        before = termios.tcgetattr(slave)
        env = {**os.environ, "TERM": "xterm-256color"}
        terminal = {"stdin": slave, "stdout": slave, "stderr": slave}
        with subprocess.Popen(command, env=env, start_new_session=True, **terminal) as process:
            deadline = time.monotonic() + seconds
            if keys:
                # Drawn: the header shows the app's name, then nothing comes for a moment.
                name = bodyshell.APP_NAME.encode()
                quiet_since = time.monotonic()
                while time.monotonic() < deadline and process.poll() is None:
                    if read(0.05):
                        quiet_since = time.monotonic()
                    elif name in output and time.monotonic() - quiet_since > 0.5:
                        break
                assert name in output, f"the app drew nothing: {bytes(output[-2000:])!r}"
                os.write(master, keys.encode())
            while time.monotonic() < deadline and process.poll() is None:
                read(0.05)
            if process.poll() is None:
                process.kill()
                pytest.fail(f"the app did not end: {bytes(output[-2000:])!r}")
            while read(0.2):
                pass
            after = termios.tcgetattr(slave)
            return Run(output.decode("utf-8", "replace"), process.returncode, before, after)
    finally:
        os.close(master)
        os.close(slave)


def assert_terminal_given_back(run: Run) -> None:
    output = run.output
    assert "\x1b[?1049h" in output, "the app never entered the alternate screen: the test proves nothing"

    # Line mode, echo and signals: the settings are those the terminal had before.
    assert run.attributes_after == run.attributes_before, "the terminal's line settings were not given back"

    # Main screen, cursor shown, mouse, paste, focus and line-wrap modes as a terminal starts with them.
    last: dict[str, str] = {}
    for numbers, state in PRIVATE_MODE.findall(output):
        for number in numbers.split(";"):
            last[number] = state
    left = {number: state for number, state in last.items() if state != ("h" if number in ON_BY_DEFAULT else "l")}
    assert not left, f"modes left as the app set them: {left}"

    # The keyboard protocol popped as often as it was pushed.
    pushed = len(KEYBOARD_PUSH.findall(output))
    popped = sum(int(count or 1) for count in KEYBOARD_POP.findall(output))
    assert popped >= pushed, f"keyboard protocol pushed {pushed} times, popped {popped}"

    # Colours: whatever the app writes on the main screen ends with a reset.
    main_screen = output[output.rindex("\x1b[?1049l") :]
    colours = SGR.findall(main_screen)
    assert not colours or colours[-1] in ("", "0"), f"colours left on: {colours[-1]!r}"


def test_q_gives_the_terminal_back() -> None:
    run = run_in_terminal([sys.executable, "-m", PACKAGE], keys="q")
    assert run.code == 0
    assert_terminal_given_back(run)


def test_ctrl_c_gives_the_terminal_back() -> None:
    run = run_in_terminal([sys.executable, "-m", PACKAGE], keys=CTRL_C)
    assert run.code == 0
    assert_terminal_given_back(run)


@pytest.mark.parametrize("when", ["key", "start"])
def test_a_crash_gives_the_terminal_back_then_shows_the_error(when: str) -> None:
    script = CRASHING_APP.format(package=PACKAGE, message=CRASH_MESSAGE, when=when)
    run = run_in_terminal([sys.executable, "-c", script], keys=F12 if when == "key" else "")
    assert run.code == 1
    assert_terminal_given_back(run)
    # The error is printed on the main screen, where it stays once the app has ended.
    assert CRASH_MESSAGE in run.output[run.output.rindex("\x1b[?1049l") :]
