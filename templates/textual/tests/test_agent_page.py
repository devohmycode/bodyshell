"""The Agent page in the shell (module agents): its size, its keys, and the demo played on a clock the test moves."""

from __future__ import annotations

import pytest
from conftest import screen_lines, strips, wait_for
from textual.pilot import Pilot
from textual.widgets import Input

from bodyshell import ASCII_VARIABLE
from bodyshell.actions import Actions
from bodyshell.i18n import t
from bodyshell.agents.approval import Approval
from bodyshell.agents.clock import ManualClock
from bodyshell.agents.composer import ComposerInput
from bodyshell.agents.conversation import Conversation
from bodyshell.agents.events import PlanBlock, ToolBlock
from bodyshell.app import ShellApp
from bodyshell.pages import PAGES
from bodyshell.pages.agent import AgentPage
from bodyshell.shell import HelpScreen, NavList
from bodyshell.terminal import Depth
from bodyshell.theme import palette

pytestmark = pytest.mark.agents

MESSAGE = "Rename the settings module and update its tests."

# docs/tui-agent.md, the page at 80 x 24 waiting for an approval: the content area (from column 20) and the status bar.
WAITING = """\
┌──────────────────────────────────────────────────────────┐
│ You                                                      │
│   Rename the settings module and update its tests.       │
│                                                          │
│ Assistant                                                │
│   ▸ Thought for 4 s                                      │
│   I'll rename the module, then run the tests.            │
│   Plan 1/3                                               │
│     ✓ Read the module                                    │
│     ● Rename it                                          │
│     ○ Run the tests                                      │
│   ✓ read_file  src/settings.rs                     0.2 s │
│   ┌ Allow edit_file? ───────────────────── low risk ─┐   │
│   │ src/settings.rs  +1 -1                           │   │
│   │ [ Allow once ]  [ Always allow ]  [ Deny ]       │   │
│   └──────────────────────────────────────────────────┘   │
│                                                          │
│                                                          │
│ ──────────────────────────────────────────────────────── │
│ > Waiting for your answer…                               │
│   demo-model · 12.4k / 200k (6%) · waiting for approval  │
└──────────────────────────────────────────────────────────┘""".split("\n")


@pytest.fixture
def clock(monkeypatch: pytest.MonkeyPatch) -> ManualClock:
    """The clock the demo plays on, moved by the test."""
    clock = ManualClock()
    monkeypatch.setattr(AgentPage, "CLOCK", lambda app: clock)
    return clock


def page(app: ShellApp) -> AgentPage:
    return app.query_one(AgentPage)


async def open_agent(pilot: Pilot[None]) -> None:
    await pilot.press(str([p for p, _ in PAGES].index("agent") + 1))
    assert await wait_for(pilot, lambda: isinstance(pilot.app.focused, ComposerInput))


async def write(pilot: Pilot[None], text: str) -> None:
    await pilot.press(*["space" if c == " " else c for c in text])


async def advance(pilot: Pilot[None], clock: ManualClock, seconds: float) -> None:
    clock.advance(seconds)
    await pilot.pause()
    await pilot.pause()


async def send(pilot: Pilot[None], clock: ManualClock, text: str = MESSAGE) -> None:
    await write(pilot, text)
    await pilot.press("enter")
    await advance(pilot, clock, 60)  # the demo plays up to its approval
    assert await wait_for(pilot, lambda: isinstance(pilot.app.focused, Approval))


async def choose(pilot: Pilot[None], key: str) -> None:
    await pilot.press("ctrl+p")
    assert await wait_for(pilot, lambda: isinstance(pilot.app.screen, Actions) and isinstance(pilot.app.focused, Input))
    pilot.app.screen.query_one(Input).value = t(key)
    assert await wait_for(pilot, lambda: pilot.app.screen.matches and pilot.app.screen.matches[0].label == t(key))
    await pilot.press("enter")
    assert await wait_for(pilot, lambda: not isinstance(pilot.app.screen, Actions))


async def test_stale_approval_does_not_run(clock):
    app = ShellApp()
    async with app.run_test(size=(80, 24)) as pilot:
        await open_agent(pilot)
        await send(pilot, clock, "x")
        session = page(app).session
        await pilot.press("ctrl+p")
        assert app.screen.matches[0].label == t("agent.allow_once")
        session.stop()
        await pilot.pause()
        await pilot.press("enter")
        assert isinstance(app.screen, Actions)
        assert t("actions.no_approval") in "\n".join(screen_lines(app))
        assert session.chat.status == "stopped"
        await pilot.press("escape")
        assert await wait_for(pilot, lambda: isinstance(app.focused, ComposerInput))


async def test_actions_follow_the_focused_control(clock):
    app = ShellApp()
    async with app.run_test(size=(80, 24)) as pilot:
        await open_agent(pilot)
        field = app.query_one(ComposerInput)
        await send(pilot, clock, "x")
        await pilot.press("n")
        await advance(pilot, clock, 60)
        await choose(pilot, "actions.recall")
        await choose(pilot, "actions.line")
        assert field.text == "x\n"
        await pilot.press("tab")
        log = app.query_one(Conversation)
        assert app.focused is log
        original = log.chat
        await choose(pilot, "actions.fold")
        assert log.chat != original
        await choose(pilot, "actions.latest")
        assert log.following and app.focused is log


@pytest.mark.parametrize("size", [(80, 24), (120, 40)])
@pytest.mark.parametrize("language", ["en", "fr"])
async def test_contextual_actions_and_recovery(clock, monkeypatch, size, language):
    monkeypatch.setenv("LANG", language)
    monkeypatch.setenv(ASCII_VARIABLE, "1")
    monkeypatch.setenv("NO_COLOR", "1")
    app = ShellApp()
    async with app.run_test(size=size) as pilot:
        await open_agent(pilot)
        field = app.query_one(ComposerInput)
        session = page(app).session
        await pilot.press("x", "ctrl+p")
        assert await wait_for(pilot, lambda: isinstance(app.screen, Actions) and isinstance(app.focused, Input))
        assert app.screen.matches[0].label == t("actions.send")
        assert await wait_for(pilot, lambda: t("actions.unavailable") in "\n".join(screen_lines(app)))
        lines = "\n".join(screen_lines(app))
        assert t("actions.keys") in lines and t("actions.unavailable") in lines
        assert (t("actions.item") in lines.split(t("actions.send"))[0]) == (size[0] == 120)
        await pilot.press("down", "up", "z", "z")
        assert await wait_for(pilot, lambda: t("actions.empty") in "\n".join(screen_lines(app)))
        await pilot.press("escape")
        assert app.focused is field and field.text == "x"
        await choose(pilot, "actions.send")
        assert await wait_for(pilot, lambda: session.chat.busy)
        await advance(pilot, clock, 60)
        assert await wait_for(pilot, lambda: isinstance(app.focused, Approval))
        await choose(pilot, "agent.deny")
        await advance(pilot, clock, 60)
        assert any(isinstance(block, ToolBlock) and block.state == "cancelled" for block in session.chat.turns[-1].blocks)
        await send(pilot, clock, "y")
        await choose(pilot, "actions.fail")
        assert await wait_for(pilot, lambda: session.chat.status == "error" and app.focused is field)
        assert await wait_for(pilot, lambda: t("actions.error") in "\n".join(screen_lines(app)))
        failed = session.chat.turns[-1]
        await pilot.press("d")
        await choose(pilot, "actions.resume")
        assert await wait_for(pilot, lambda: session.chat.busy)
        await advance(pilot, clock, 60)
        assert session.chat.turns[-2] == failed
        assert await wait_for(pilot, lambda: isinstance(app.focused, Approval))
        await pilot.press("ctrl+p", "escape")
        assert session.chat.asking()
        await pilot.press("escape")
        assert session.chat.status == "stopped"
        await choose(pilot, "actions.resume")
        assert await wait_for(pilot, lambda: session.chat.busy)
        await advance(pilot, clock, 60)
        assert await wait_for(pilot, lambda: isinstance(app.focused, Approval))
        await choose(pilot, "agent.allow_once")
        await advance(pilot, clock, 60)
        assert session.chat.status == "ready" and field.text == "d" and app.focused is field


async def test_the_page_at_80_by_24_waiting_for_an_approval(clock: ManualClock) -> None:
    app = ShellApp()
    async with app.run_test(size=(80, 24)) as pilot:
        await open_agent(pilot)
        await send(pilot, clock)
        await pilot.pause()
        lines = screen_lines(app)
        assert [line[20:] for line in lines[1:23]] == WAITING
        assert lines[23].rstrip() == " ←→ choose  Enter answer  y once  a always  n deny  ? help"


@pytest.mark.parametrize("colours", ["truecolor", "16"])
async def test_the_focused_choice_is_drawn_as_a_selection(clock: ManualClock, colours: str) -> None:
    app = ShellApp(depth=Depth(colours, "TERM"))
    async with app.run_test(size=(80, 24)) as pilot:
        await open_agent(pilot)
        await send(pilot, clock)
        await pilot.pause()
        style = next(s for text, s, _ in strips(app)[15] if text == "[ Allow once ]" and s is not None)
        if colours == "16":
            assert style.reverse  # reverse video on the terminal's own colours
        else:
            assert style.bgcolor is not None and style.bgcolor.triplet is not None
            assert "#{:02x}{:02x}{:02x}".format(*style.bgcolor.triplet) == palette("dark")["colors"]["accent"]


async def test_the_page_at_60_by_20_keeps_the_composer_at_the_bottom(clock: ManualClock) -> None:
    app = ShellApp()
    async with app.run_test(size=(60, 20)) as pilot:
        await open_agent(pilot)
        lines = screen_lines(app)
        assert lines[1].startswith("┌───")  # the pane folds by itself below 70 columns
        assert lines[15].startswith("│ ─────")
        assert lines[16].startswith("│ > Write a message")
        assert lines[17].startswith("│   demo-model · 0 / 200k (0%) · ready")
        assert lines[18].startswith("└")
        await send(pilot, clock)
        await pilot.press("y")
        await advance(pilot, clock, 60)
        await pilot.pause()
        lines = screen_lines(app)
        assert lines[16].startswith("│ > Write a message")
        # The conversation follows the latest line, which shows just above the composer.
        assert any("tests pass." in line for line in lines[12:15])


async def test_a_path_by_keyboard(clock: ManualClock) -> None:
    app = ShellApp()
    async with app.run_test(size=(100, 30)) as pilot:
        await open_agent(pilot)
        field = app.query_one(ComposerInput)
        await write(pilot, MESSAGE)
        await pilot.press("enter")
        assert field.text == "" and field.read_only  # sent; the composer takes no text while the agent answers
        await advance(pilot, clock, 2)
        assert "Thinking… 1 s" in "\n".join(screen_lines(app)) or "Thinking… 2 s" in "\n".join(screen_lines(app))
        await advance(pilot, clock, 60)
        assert await wait_for(pilot, lambda: isinstance(app.focused, Approval))  # the approval takes the focus
        await pilot.press("y")
        assert await wait_for(pilot, lambda: app.focused is field)  # and gives it back
        await advance(pilot, clock, 60)
        assert page(app).session.chat.status == "ready"
        assert not field.read_only
        text = "\n".join(screen_lines(app))
        assert "allowed once" in text and "12 tests pass." in text and "· ready" in text
        await write(pilot, "Thanks")
        assert field.text == "Thanks"


async def test_escape_stops_a_turn(clock: ManualClock) -> None:
    app = ShellApp()
    async with app.run_test(size=(100, 30)) as pilot:
        await open_agent(pilot)
        await write(pilot, MESSAGE)
        await pilot.press("enter")
        await advance(pilot, clock, 5.5)
        await pilot.press("escape")
        await pilot.pause()
        chat = page(app).session.chat
        assert chat.status == "stopped" and not chat.busy
        assert isinstance(app.focused, ComposerInput) and not app.focused.read_only
        await advance(pilot, clock, 60)
        assert page(app).session.chat.status == "stopped"  # nothing more arrives
        assert "· stopped" in "\n".join(screen_lines(app))


async def test_escape_on_the_approval_cancels_the_call(clock: ManualClock) -> None:
    app = ShellApp()
    async with app.run_test(size=(100, 30)) as pilot:
        await open_agent(pilot)
        await send(pilot, clock)
        await pilot.press("escape")
        assert await wait_for(pilot, lambda: isinstance(app.focused, ComposerInput))
        chat = page(app).session.chat
        tool = next(b for b in chat.turns[-1].blocks if isinstance(b, ToolBlock) and b.name == "edit_file")
        assert tool.state == "cancelled" and chat.status == "stopped"


async def test_deny_cancels_the_call_and_closes_the_turn(clock: ManualClock) -> None:
    app = ShellApp()
    async with app.run_test(size=(100, 30)) as pilot:
        await open_agent(pilot)
        await send(pilot, clock)
        await pilot.press("n")
        await advance(pilot, clock, 60)
        chat = page(app).session.chat
        assert chat.status == "ready"
        tool = next(b for b in chat.turns[-1].blocks if isinstance(b, ToolBlock) and b.name == "edit_file")
        assert tool.state == "cancelled"
        plan = next(b for b in chat.turns[-1].blocks if isinstance(b, PlanBlock))
        assert [task.state for task in plan.tasks] == ["done", "cancelled", "cancelled"]
        text = "\n".join(screen_lines(app))
        assert "– edit_file" in text and "denied" in text


async def test_always_allow_spares_the_second_question(clock: ManualClock) -> None:
    app = ShellApp()
    async with app.run_test(size=(100, 30)) as pilot:
        await open_agent(pilot)
        await send(pilot, clock)
        await pilot.press("a")
        await advance(pilot, clock, 60)
        await write(pilot, "Show me the new type.")
        await pilot.press("enter")
        for _ in range(40):
            await advance(pilot, clock, 0.5)
            assert not app.query(Approval)  # no question this time
        chat = page(app).session.chat
        assert chat.status == "ready"
        tools = [b for b in chat.turns[-1].blocks if isinstance(b, ToolBlock)]
        assert [(tool.name, tool.approval.answer if tool.approval else None) for tool in tools] == [("edit_file", "always")]
        assert "always allowed" in "\n".join(screen_lines(app))


async def test_the_conversation_follows_lets_go_and_comes_back(clock: ManualClock) -> None:
    app = ShellApp()
    async with app.run_test(size=(80, 20)) as pilot:
        await open_agent(pilot)
        await send(pilot, clock)
        await pilot.press("y")
        await advance(pilot, clock, 60)
        conversation = app.query_one(Conversation)
        assert await wait_for(pilot, lambda: conversation.max_scroll_y > 0 and conversation.scroll_y == conversation.max_scroll_y)
        assert conversation.following
        await pilot.press("pageup")  # from the composer: the conversation scrolls up and lets go
        assert await wait_for(pilot, lambda: not conversation.following)
        await write(pilot, "Show me the new type.")
        await pilot.press("enter")
        await advance(pilot, clock, 1)
        # The conversation's last row, just above the composer's rule.
        assert await wait_for(pilot, lambda: screen_lines(app)[14].rstrip(" │").endswith("↓ new"))
        await pilot.press("tab")  # to the conversation
        assert app.focused is conversation
        await pilot.press("end")
        assert await wait_for(pilot, lambda: conversation.following and conversation.scroll_y == conversation.max_scroll_y)
        assert "new" not in screen_lines(app)[14]


async def test_letters_digits_and_question_mark_are_text_in_the_composer(clock: ManualClock) -> None:
    app = ShellApp()
    async with app.run_test() as pilot:
        await open_agent(pilot)
        await pilot.press("q", "1", "question_mark")
        assert app.query_one(ComposerInput).text == "q1?"
        assert app.return_code is None and app.page_id == "agent" and not isinstance(app.screen, HelpScreen)
        await pilot.press("ctrl+c")
        await pilot.pause()
    assert app.return_code == 0


async def test_tab_escape_and_the_last_message(clock: ManualClock) -> None:
    app = ShellApp()
    async with app.run_test(size=(100, 30)) as pilot:
        await open_agent(pilot)
        await send(pilot, clock, "First")
        await pilot.press("y")
        await advance(pilot, clock, 60)
        field = app.query_one(ComposerInput)
        assert await wait_for(pilot, lambda: app.focused is field)
        await pilot.press("up")  # in an empty composer: the last message sent
        assert field.text == "First"
        await pilot.press("tab")
        assert isinstance(app.focused, Conversation)
        await pilot.press("up", "enter")  # unfolds the edit_file call: its diff shows
        await pilot.pause()
        assert "13 +     pub theme: Theme," in "\n".join(screen_lines(app))
        await pilot.press("tab")
        assert app.focused is field
        field.clear()
        await pilot.press("escape")  # nothing to stop: back to the pane
        assert isinstance(app.focused, NavList)


async def test_the_page_in_french(clock: ManualClock, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("LANG", "fr_FR.UTF-8")
    app = ShellApp()
    async with app.run_test(size=(100, 30)) as pilot:
        await open_agent(pilot)
        text = "\n".join(screen_lines(app))
        assert "> Écrivez un message" in text and "· prêt" in text
        await send(pilot, clock)
        text = "\n".join(screen_lines(app))
        for words in ("Vous", "Assistant", "Réflexion de 4 s", "Plan 1/3", "Autoriser edit_file ?", "risque faible"):
            assert words in text
        assert "[ Une fois ]  [ Toujours ]  [ Refuser ]" in text
        assert "En attente de votre réponse…" in text and "en attente d'accord" in text
        assert "12,4k / 200k (6 %)" in text
