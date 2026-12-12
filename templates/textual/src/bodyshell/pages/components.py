"""The Components page (module `gallery`): the nine base components of docs/tui-shell.md, live.

Remove the module with `--without gallery` when generating, or delete this file, its entry in `pages/__init__.py`,
its block in `app.tcss` and in both catalogues, and `tests/test_gallery.py`.
"""

from __future__ import annotations

from textual import on
from textual.content import Content
from textual.widgets import Button, Input, OptionList, Static
from textual.widgets.option_list import Option

from ..components import (
    ActionButton,
    CheckBox,
    ConfirmDialog,
    ProgressBar,
    SelectList,
    Spinner,
    TabPane,
    TabView,
    Table,
    TextField,
    toast,
)
from ..i18n import t
from .base import Page, text

ITEMS = ["gallery.item_inbox", "gallery.item_drafts", "gallery.item_sent", "gallery.item_archive", "gallery.item_trash"]
FILES = [
    ("notes.txt", "gallery.kind_text", "2 KB"),
    ("photo.png", "gallery.kind_image", "1.4 MB"),
    ("projects", "gallery.kind_folder", "-"),
    ("report.pdf", "gallery.kind_document", "320 KB"),
    ("todo.md", "gallery.kind_text", "1 KB"),
]


class ComponentsPage(Page, can_focus=False):
    TITLE_KEY = "gallery.title"
    TASK_STEPS = 10
    TASK_INTERVAL = 0.1

    def compose(self):
        yield text(t("gallery.title"), "page-title")
        yield text(t("gallery.intro"), "paragraph")

        yield text(t("gallery.list"), "section-title")
        # @bodyshell-example list
        yield SelectList(*[Option(Content(t(key)), id=key) for key in ITEMS], id="gallery-list")
        # @bodyshell-example-end
        yield Static(Content(t("gallery.list_none")), id="list-picked", classes="hint")

        yield text(t("gallery.table"), "section-title")
        yield Table(id="gallery-table")

        yield text(t("gallery.field"), "section-title")
        # @bodyshell-example text-field
        yield TextField(placeholder=t("gallery.field_placeholder"), id="gallery-field")
        # @bodyshell-example-end
        yield Static(Content(t("gallery.field_hint")), id="field-echo", classes="hint")

        yield text(t("gallery.checkbox"), "section-title")
        # @bodyshell-example checkbox
        yield CheckBox(t("gallery.checkbox_label"), id="gallery-checkbox")
        # @bodyshell-example-end

        yield text(t("gallery.tabs"), "section-title")
        # @bodyshell-example tabs
        with TabView(id="gallery-tabs"):
            with TabPane(t("gallery.tab_general"), id="tab-general"):
                yield text(t("gallery.tab_general_body"))
            with TabPane(t("gallery.tab_files"), id="tab-files"):
                yield text(t("gallery.tab_files_body"))
            with TabPane(t("gallery.tab_help"), id="tab-help"):
                yield text(t("gallery.tab_help_body"))
        # @bodyshell-example-end

        yield text(t("gallery.dialog"), "section-title")
        yield ActionButton(t("gallery.dialog_open"), variant="error", id="gallery-dialog")
        yield Static(Content(""), id="dialog-answer", classes="hint")

        yield text(t("gallery.progress"), "section-title")
        # @bodyshell-example progress-bar
        yield ProgressBar(id="gallery-progress")
        # @bodyshell-example-end
        yield ActionButton(t("gallery.task_run"), id="gallery-task")

        yield text(t("gallery.spinner"), "section-title")
        # @bodyshell-example spinner
        yield Spinner(t("gallery.spinner_label"), id="gallery-spinner")
        # @bodyshell-example-end
        yield ActionButton(t("gallery.spinner_start"), id="gallery-spin")

        yield text(t("gallery.notification"), "section-title")
        yield ActionButton(t("gallery.toast_show"), id="gallery-toast")

    def on_mount(self) -> None:
        # @bodyshell-example table
        table = self.query_one("#gallery-table", Table)
        table.add_columns(t("gallery.column_name"), t("gallery.column_kind"), t("gallery.column_size"))
        for name, kind, size in FILES:
            table.add_row(name, t(kind), size, key=name)
        # @bodyshell-example-end

    @on(OptionList.OptionSelected, "#gallery-list")
    def _picked(self, event: OptionList.OptionSelected) -> None:
        item = t(event.option.id or "")
        self.query_one("#list-picked", Static).update(Content(t("gallery.list_picked", item=item)))

    @on(Input.Submitted, "#gallery-field")
    def _typed(self, event: Input.Submitted) -> None:
        self.query_one("#field-echo", Static).update(Content(t("gallery.field_submitted", text=event.value)))

    @on(Button.Pressed, "#gallery-dialog")
    def _ask(self, event: Button.Pressed) -> None:
        event.stop()

        def answered(confirmed: bool | None) -> None:
            key = "gallery.dialog_deleted" if confirmed else "gallery.dialog_kept"
            self.query_one("#dialog-answer", Static).update(Content(t(key)))

        # @bodyshell-example dialog
        dialog = ConfirmDialog(
            t("gallery.dialog_title"),
            t("gallery.dialog_message"),
            confirm=t("gallery.dialog_confirm"),
            cancel=t("gallery.dialog_cancel"),
        )
        self.app.push_screen(dialog, answered)
        # @bodyshell-example-end

    @on(Button.Pressed, "#gallery-task")
    def _run(self, event: Button.Pressed) -> None:
        event.stop()
        bar = self.query_one("#gallery-progress", ProgressBar)
        bar.progress = 0.0
        done = 0

        def step() -> None:
            nonlocal done
            done += 1
            bar.progress = done / self.TASK_STEPS
            if done == self.TASK_STEPS:
                toast(self, t("gallery.task_done"), severity="information")
            else:
                # One timer after the other: an interval would skip the steps a busy machine is late for.
                self.set_timer(self.TASK_INTERVAL, step)

        self.set_timer(self.TASK_INTERVAL, step)

    @on(Button.Pressed, "#gallery-spin")
    def _spin(self, event: Button.Pressed) -> None:
        event.stop()
        spinner = self.query_one("#gallery-spinner", Spinner)
        spinner.spinning = not spinner.spinning
        label = t("gallery.spinner_stop") if spinner.spinning else t("gallery.spinner_start")
        event.button.label = Content(f"[ {label} ]")

    @on(Button.Pressed, "#gallery-toast")
    def _notify(self, event: Button.Pressed) -> None:
        event.stop()
        # @bodyshell-example toast
        toast(self, t("gallery.toast_message"), title=t("gallery.toast_title"))
        # @bodyshell-example-end
