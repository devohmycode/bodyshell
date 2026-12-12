"""The Appearance page: theme, language, symbols, colour depth, the settings file, "Restore the defaults".

Each change applies at once and is saved in `settings.toml` (`ShellApp.change`).
"""

from __future__ import annotations

from textual import events, on
from textual.content import Content
from textual.widgets import Button, Rule, Static

from .. import ASCII_VARIABLE, CONFIG_DIR_VARIABLE
from ..components import ActionButton, Choice, Dropdown
from ..i18n import LANGUAGE_NAMES, t
from ..symbols import symbols_of
from .base import Field, Page, text

WIDE = 80
"""From this content width on, labels take a wider column; below `NARROW`, they go above their control."""
NARROW = 56


class AppearancePage(Page, can_focus=False):
    TITLE_KEY = "page.appearance"

    def compose(self):
        shell = self.shell
        settings = shell.settings
        yield text(t("appearance.title"), "page-title")

        yield Field(
            t("appearance.theme"),
            # @bodyshell-example radio-group
            Choice(
                [("system", t("theme.system")), ("dark", t("theme.dark")), ("light", t("theme.light"))],
                settings.theme,
                id="theme",
            ),
            # @bodyshell-example-end
        )
        yield text(t("appearance.theme_hint"), "hint")

        yield Field(
            t("appearance.language"),
            # @bodyshell-example select
            Dropdown(
                [("system", t("language.system")), ("en", LANGUAGE_NAMES["en"]), ("fr", LANGUAGE_NAMES["fr"])],
                settings.language,
                id="language",
            ),
            # @bodyshell-example-end
        )
        yield text(t("appearance.language_hint"), "hint")

        yield Field(
            t("appearance.symbols"),
            Choice([("unicode", "Unicode"), ("ascii", "ASCII")], settings.symbols, id="symbols"),
        )
        hint = t("appearance.symbols_hint")
        if shell.ascii_reason == ASCII_VARIABLE:
            hint = f"{hint} {t('appearance.symbols_forced', reason=ASCII_VARIABLE)}"
        elif shell.ascii_reason:
            hint = f"{hint} {t('appearance.symbols_forced', reason=t('appearance.no_utf8'))}"
        yield text(hint, "hint")

        yield Field(t("appearance.colours"), Static(Content(shell.colours_label), id="colours", classes="field-value"))
        yield text(t("appearance.colours_hint"), "hint")

        yield Rule(line_style="ascii" if symbols_of(self).name == "ascii" else "solid")
        yield Field(
            t("appearance.settings_file"),
            Static(Content(shell.settings_file_label), id="settings-file", classes="field-value"),
        )
        yield text(t("appearance.settings_file_hint", variable=CONFIG_DIR_VARIABLE), "hint")
        # @bodyshell-example button
        yield ActionButton(t("appearance.restore"), id="restore")
        # @bodyshell-example-end

    def on_resize(self, event: events.Resize) -> None:
        width = event.size.width
        self.set_class(width >= WIDE, "-wide")
        self.set_class(width < NARROW, "-narrow")

    @on(Choice.Changed, "#theme")
    async def _theme(self, event: Choice.Changed) -> None:
        await self.shell.change(theme=event.value)

    @on(Choice.Changed, "#symbols")
    async def _symbols(self, event: Choice.Changed) -> None:
        await self.shell.change(symbols=event.value)

    @on(Dropdown.Changed, "#language")
    async def _language(self, event: Dropdown.Changed) -> None:
        await self.shell.change(language=event.value)

    @on(Button.Pressed, "#restore")
    async def _restore(self, event: Button.Pressed) -> None:
        event.stop()
        await self.shell.restore_defaults()
