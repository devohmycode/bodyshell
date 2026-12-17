"""The app: the shell of docs/tui-shell.md (header, navigation pane, content area, status bar) around `pages/`."""

from __future__ import annotations

import os
from collections.abc import Mapping, Sequence
from dataclasses import replace
from pathlib import Path
from typing import ClassVar, TextIO

from textual import events, on
from textual.app import App
from textual.binding import Binding, BindingType
from textual.containers import Container, Horizontal, Vertical
from textual.content import Content
from textual.filter import LineFilter
from textual.widget import Widget
from textual.widgets import Button, ContentSwitcher, Input, OptionList, Tabs
from textual.widgets.option_list import Option

from . import APP_NAME
from .actions import Action, Actions
# @bodyshell:if agents || component:agent-model
from .agents import STYLESHEET as AGENT_STYLESHEET
# @bodyshell:end
from .components import STYLESHEET
from .i18n import LANGUAGE_NAMES, current_language, set_language, t
from .pages import PAGES, Page
from .settings import Settings, load, save, settings_path
from .shell import Header, HelpScreen, Hint, NavList, StatusBar, TooSmall
from .symbols import ASCII, UNICODE, Symbols, use_scrollbar_symbols
from .terminal import Depth, ascii_reason, background_is_dark, colour_depth, system_language
from .theme import ReverseSelection, Xterm256, all_themes, theme_name

MIN_WIDTH, MIN_HEIGHT = 60, 20
"""Below this size the app shows only the "too small" notice."""
FOLD_BELOW = 70
"""Below this width the pane folds by itself, and comes back when the terminal widens again."""

DEPTH_KEYS = {"truecolor": "colours.truecolor", "256": "colours.256", "16": "colours.16"}


def pane_width(columns: int) -> int:
    """The pane's width: 20 columns at 80 wide, 26 at 120, in proportion in between."""
    return round(20 + (min(max(columns, 80), 120) - 80) * 6 / 40)


class ShellApp(App[None]):
    TITLE = APP_NAME
    CSS_PATH: ClassVar[list[str | Path]] = [
        Path(__file__).with_name("app.tcss"),
        STYLESHEET,
        # @bodyshell:if agents || component:agent-model
        AGENT_STYLESHEET,
        # @bodyshell:end
    ]
    ENABLE_COMMAND_PALETTE = False
    BINDINGS: ClassVar[list[BindingType]] = [
        Binding("ctrl+c", "quit", show=False, priority=True),
        Binding("ctrl+p", "actions", show=False, priority=True),
        Binding("q", "quit", show=False),
        Binding("ctrl+b", "toggle_pane", show=False, priority=True),
        Binding("question_mark", "help", show=False),
        Binding("escape", "back", show=False),
        *[Binding(str(n), f"open_number({n})", show=False) for n in range(1, 10)],
    ]

    def __init__(self, *, depth: Depth | None = None, environ: Mapping[str, str] | None = None, stream: TextIO | None = None) -> None:
        """`environ` and `stream` stand for the environment and the terminal's output (tests pass their own); Textual
        itself reads `NO_COLOR` from the process's environment."""
        self.environ: Mapping[str, str] = os.environ if environ is None else environ
        self.depth = depth or colour_depth(self.environ)
        native = self.depth.colours == "16" or "NO_COLOR" in os.environ
        super().__init__(ansi_color=True if native else None)
        self.ansi = native
        """Whether the 16-colour themes are in use (16-colour terminal, or `NO_COLOR`)."""
        self.settings_file = settings_path(self.environ)
        self.settings = load(self.settings_file)
        self.ascii_reason = ascii_reason(self.environ, stream)
        """Why the symbols are ASCII whatever the setting says (`BODYSHELL_ASCII`, `encoding`), or None."""
        self.symbols: Symbols = UNICODE
        self.page_id = PAGES[0][0]
        self._narrow = False
        self._pane_forced = False
        self._xterm = Xterm256() if self.depth.colours == "256" and not native else None
        self._reverse = ReverseSelection() if native else None
        for theme in all_themes():
            self.register_theme(theme)
        self._apply_settings()

    # ------------------------------------------------------------------ what the settings mean

    @property
    def mode(self) -> str:
        """`dark` or `light`: the setting, or for "System" the terminal's background."""
        if self.settings.theme in ("dark", "light"):
            return self.settings.theme
        return "dark" if background_is_dark(self.environ) else "light"

    def _apply_settings(self) -> None:
        language = self.settings.language
        set_language(system_language(self.environ) if language == "system" else language)
        self.symbols = ASCII if self.settings.symbols == "ascii" or self.ascii_reason else UNICODE
        self.set_class(self.symbols is ASCII, "-ascii")
        use_scrollbar_symbols(self.symbols)
        self.theme = theme_name(self.mode, self.ansi)

    @property
    def colours_label(self) -> str:
        """The colour depth and what told it, for the Appearance page."""
        if self.no_color:
            return f"{t('colours.none')} (NO_COLOR)"
        depth = t(DEPTH_KEYS[self.depth.colours])
        if self.depth.source:
            return t("colours.from", depth=depth, source=self.depth.source)
        return depth

    @property
    def settings_file_label(self) -> str:
        """The settings file, with `~` for the home folder."""
        path = self.settings_file
        try:
            return str(Path("~") / path.relative_to(Path.home()))
        except ValueError:
            return str(path)

    def get_line_filters(self) -> Sequence[LineFilter]:
        # The selection becomes reverse video before NO_COLOR removes the colours; the xterm numbers come last.
        filters = [] if self._reverse is None else [self._reverse]
        filters += super().get_line_filters()
        if self._xterm is not None:
            filters.append(self._xterm)
        return filters

    async def change(self, **values: object) -> None:
        """Changes settings, applies them at once and saves them."""
        await self._settle(replace(self.settings, **values))  # type: ignore[arg-type]

    async def restore_defaults(self) -> None:
        """The defaults again, keeping the language and the fold of the pane."""
        await self._settle(self.settings.restored(), rebuild=True)

    async def _settle(self, settings: Settings, rebuild: bool = False) -> None:
        old = self.settings
        if settings == old and not rebuild:
            return
        self.settings = settings
        try:
            save(settings, self.settings_file)
        except OSError as error:
            self.notify(t("shell.save_failed", error=str(error)), severity="error", markup=False)
        self._apply_settings()
        if rebuild or settings.language != old.language or settings.symbols != old.symbols:
            # Later, from the app's own queue: the control that asked is among the widgets the rebuild removes,
            # and a widget cannot wait for its own removal.
            self.call_later(self._rebuild)
        else:
            self._refresh_shell()

    async def _rebuild(self) -> None:
        """Composes the shell again, so that every text and symbol follows the settings; the focus stays put."""
        focused = self.focused.id if self.focused is not None else None
        await self.recompose()
        self._refresh_shell()
        if focused:
            for widget in self.query(f"#{focused}"):
                widget.focus()
                break

    # ------------------------------------------------------------------ the shell

    def compose(self):
        yield Header(id="header")
        with Horizontal(id="body"):
            with Vertical(id="pane"):
                yield NavList(id="nav")
            with Container(id="content"):
                with ContentSwitcher(initial=self.page_id, id="pages"):
                    for page_id, page in PAGES:
                        yield page(id=page_id)
        yield StatusBar(id="status")
        yield TooSmall(id="too-small")

    def on_mount(self) -> None:
        self._refresh_shell()
        self.query_one(NavList).focus()
        self._resized(self.size.width, self.size.height)

    def _refresh_shell(self) -> None:
        self.query_one("#pane").border_title = t("shell.pages")
        s = self.symbols
        self.query_one(TooSmall).update(Content(t("shell.too_small", width=MIN_WIDTH, height=MIN_HEIGHT, times=s.times)))
        self._refresh_nav()
        self._refresh_header()
        self.refresh_status()
        self._apply_pane()

    def _refresh_nav(self) -> None:
        nav = self.query_one(NavList)
        prompts = []
        for index, (page_id, page) in enumerate(PAGES):
            title = t(page.TITLE_KEY)
            if page_id != self.page_id:
                prompts.append(Content(f"  {title}"))
                continue
            # The current page in the accent, except under the cursor of the focused pane, whose row is the accent.
            under_cursor = nav.has_focus and nav.highlighted == index
            prompts.append(Content.assemble((f"{self.symbols.pointer} {title}", "bold" if under_cursor else "bold $accent")))
        if nav.option_count == len(prompts):
            for index, prompt in enumerate(prompts):
                nav.replace_option_prompt_at_index(index, prompt)
            return
        nav.clear_options()
        nav.add_options([Option(prompt, id=page_id) for prompt, (page_id, _) in zip(prompts, PAGES)])
        nav.highlighted = [page_id for page_id, _ in PAGES].index(self.page_id)

    def _refresh_header(self) -> None:
        header = self.query_one(Header)
        page = dict(PAGES)[self.page_id]
        header.page_title = t(page.TITLE_KEY)
        state = [t("state.dark") if self.mode == "dark" else t("state.light"), LANGUAGE_NAMES[current_language()]]
        if self.page_id == "appearance":
            state.append(t("colours.none") if self.no_color else t(DEPTH_KEYS[self.depth.colours]))
        header.state = f" {self.symbols.dot} ".join(state)

    def refresh_status(self) -> None:
        """Shows in the status bar the keys of the focused widget; a page calls it when they change."""
        if self.screen is not self.screen_stack[0]:
            return
        self.query_one(StatusBar).hints = self._hints(self.focused)

    def _hints(self, focused: Widget | None) -> tuple[Hint, ...]:
        """The keys that work where the focus is, each with how much it matters (higher stays longer).

        A widget with a `status_hints()` method gives the whole list itself (key, what it does, how much it matters).
        """
        own_hints = getattr(focused, "status_hints", None)
        if callable(own_hints):
            return tuple(own_hints())
        s = self.symbols
        keys = {"updown": s.up_down, "leftright": s.left_right, "enter": "Enter"}
        hints: list[Hint] = []
        if focused is None or isinstance(focused, NavList):
            hints += [(s.up_down, t("hint.move"), 7), ("Enter", t("hint.open"), 6)]
        else:
            own: tuple[tuple[str, str], ...] = getattr(type(focused), "HINTS", ())
            if isinstance(focused, Tabs):
                own = (("leftright", "hint.switch"),)
            elif isinstance(focused, Button) and not own:
                own = (("enter", "hint.press"),)
            in_page = any(isinstance(node, Page) for node in focused.ancestors)
            if in_page and not any(key == "updown" for key, _ in own):
                # The page moves between its controls with ↑ ↓ when the control does not use them.
                own = (("updown", "hint.move"), *own)
            hints += [(keys[key], t(label), 7 - i) for i, (key, label) in enumerate(own)]
        hints.append(("Tab", t("hint.focus"), 3))
        if focused is not None and not isinstance(focused, NavList):
            hints.append(("Esc", t("hint.back"), 2))
        hints.append(("Ctrl+B", t("hint.pane"), 1))
        hints.append(("?", t("hint.help"), 9))
        hints.append(("Ctrl+C" if isinstance(focused, Input) else "q", t("hint.quit"), 8))
        return tuple(hints)

    def on_descendant_focus(self, event: events.DescendantFocus) -> None:
        self.call_after_refresh(self._focus_moved)

    def on_descendant_blur(self, event: events.DescendantBlur) -> None:
        self.call_after_refresh(self._focus_moved)

    def _focus_moved(self) -> None:
        if self.screen is self.screen_stack[0]:
            self._refresh_nav()
            self.refresh_status()

    @on(OptionList.OptionHighlighted, "#nav")
    def _nav_moved(self, event: OptionList.OptionHighlighted) -> None:
        self._refresh_nav()

    # ------------------------------------------------------------------ size and pane

    def on_resize(self, event: events.Resize) -> None:
        self._resized(event.size.width, event.size.height)

    def _resized(self, width: int, height: int) -> None:
        self.set_class(width < MIN_WIDTH or height < MIN_HEIGHT, "-too-small")
        narrow = width < FOLD_BELOW
        if narrow != self._narrow:
            self._narrow = narrow
            self._pane_forced = False
        self._apply_pane()

    @property
    def pane_visible(self) -> bool:
        return (self.settings.pane and not self._narrow) or self._pane_forced

    def _apply_pane(self) -> None:
        visible = self.pane_visible
        self.set_class(not visible, "-pane-folded")
        pane = self.query_one("#pane")
        pane.styles.width = pane_width(self.size.width)
        if not visible and self.focused is not None and pane in self.focused.ancestors_with_self:
            self._focus_page()

    def _focus_page(self) -> None:
        page = self.query_one(f"#{self.page_id}", Page)
        controls = page.controls()
        if controls:
            controls[0].focus()
        elif page.can_focus:
            page.focus()
        else:
            self.set_focus(None)

    # ------------------------------------------------------------------ navigation

    def open_page(self, page_id: str) -> None:
        if page_id not in dict(PAGES):
            return
        focused = self.focused
        was_in_page = focused is not None and any(isinstance(node, Page) for node in focused.ancestors)
        self.page_id = page_id
        self.query_one("#pages", ContentSwitcher).current = page_id
        self._refresh_nav()
        self._refresh_header()
        if was_in_page:
            if self.pane_visible:
                self.query_one(NavList).focus()
            else:
                self.call_after_refresh(self._focus_page)
        self.query_one(f"#{page_id}", Page).opened()

    @on(OptionList.OptionSelected, "#nav")
    def _nav_selected(self, event: OptionList.OptionSelected) -> None:
        event.stop()
        if event.option.id is not None:
            self.open_page(event.option.id)

    def action_open_number(self, number: int) -> None:
        if 1 <= number <= len(PAGES):
            self.open_page(PAGES[number - 1][0])
            self.query_one(NavList).highlighted = number - 1

    async def action_toggle_pane(self) -> None:
        if self.pane_visible:
            self._pane_forced = False
            await self.change(pane=False)
        else:
            self._pane_forced = self._narrow
            await self.change(pane=True)
        self._apply_pane()

    def action_back(self) -> None:
        if self.pane_visible:
            self.query_one(NavList).focus()

    def action_help(self) -> None:
        if not isinstance(self.screen, HelpScreen):
            self.push_screen(HelpScreen())

    def action_actions(self) -> None:
        if self.screen is not self.screen_stack[0]:
            return
        target = self.focused
        page = self.query_one(f"#{self.page_id}", Page)
        actions: list[Action] = []
        if isinstance(target, NavList) and target.highlighted is not None:
            number = target.highlighted + 1
            actions.append(Action(t(PAGES[number - 1][1].TITLE_KEY), "Enter",
                                  lambda: self.action_open_number(number), "actions.item"))
        elif isinstance(target, Button):
            actions.append(Action(str(target.label), "Enter", target.press, "actions.item",
                                  lambda: "" if target.is_attached and not target.disabled else t("actions.gone")))
        # @bodyshell:if agents
        from .pages.agent import AgentPage
        if isinstance(page, AgentPage):
            actions.extend(page.available_actions(target))
        # @bodyshell:end
        if isinstance(target, NavList):
            actions.append(Action(t("actions.focus"), "Tab", self._focus_page, "actions.page"))
        actions.extend(Action(t(cls.TITLE_KEY), str(index), lambda n=index: self.action_open_number(n),
                              keywords=t("actions.open")) for index, (_, cls) in enumerate(PAGES, 1))
        actions.extend([
            Action(t("help.pane"), "Ctrl+B", self.action_toggle_pane),
            Action(t("appearance.theme"), "", lambda: self.change(theme="dark" if self.mode == "light" else "light")),
            Action(t("appearance.language"), "", lambda: self.change(language="en" if current_language() == "fr" else "fr")),
            Action(t("help.help"), "?", self.action_help),
            Action(t("help.quit"), "Ctrl+C", self.exit),
        ])
        self.push_screen(Actions(actions), self._perform)

    def _perform(self, action: Action | None) -> None:
        if action and not action.reason():
            self.call_next(action.run)
