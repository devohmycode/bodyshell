"""The Components page (module gallery): the 24 base components, each driven with the keyboard and with the mouse."""

from __future__ import annotations

from collections.abc import Callable

import pytest
from conftest import click, find, focus, page, press, read, settle, type_text, wait_until
from PySide6.QtCore import QObject, QPointF, Qt
from PySide6.QtGui import QColor, QKeySequence
from PySide6.QtQuick import QQuickItem
from PySide6.QtTest import QTest

from bodyshell import theme
from bodyshell.app import Running
from bodyshell.theme import colours_of, contrast

pytestmark = pytest.mark.gallery

OpenApp = Callable[..., Running]

BASE = [
    "button", "text-field", "textarea", "checkbox", "switch", "radio-group", "select", "slider", "tabs", "list",
    "table", "dialog", "confirm-dialog", "dropdown-menu", "tooltip", "progress-bar", "spinner", "toast", "alert",
    "badge", "empty-state", "card", "separator", "collapsible",
]  # fmt: skip
"""The base components of a windowed app (docs/gui-components.md of bodyshell), in the order of that list."""

SHOWN = {
    "button": "gallery-button",
    "text-field": "gallery-field",
    "textarea": "gallery-area",
    "checkbox": "gallery-check",
    "switch": "gallery-switch",
    "radio-group": "gallery-radio",
    "select": "gallery-combo",
    "slider": "gallery-slider",
    "tabs": "gallery-tabs",
    "list": "gallery-list",
    "table": "gallery-table",
    "dialog": "gallery-modal-open",
    "confirm-dialog": "gallery-dialog-open",
    "dropdown-menu": "gallery-menu",
    "tooltip": "gallery-tooltip-target",
    "progress-bar": "gallery-progress",
    "spinner": "gallery-spinner",
    "toast": "gallery-toast-info",
    "alert": "gallery-alert-info",
    "badge": "gallery-badge-accent",
    "empty-state": "gallery-empty",
    "card": "gallery-card",
    "separator": "gallery-separator",
    "collapsible": "gallery-collapsible",
}
"""What shows each base component on the page. The template marks each card for create-bodyshell, which takes the
marks out of the projects it makes."""


@pytest.fixture
def gallery(open_app: OpenApp) -> Running:
    """The app on the Components page."""
    app = open_app(1100, 1400)
    app.shell.page = "components"
    wait_until(page(app.window, "components").isVisible, "the Components page")
    settle(app.window)
    return app


def item(app: Running, name: str) -> QQuickItem:
    return find(app.window, name)


def text_of(app: Running, name: str) -> str:
    return str(item(app, name).property("text"))


def child(app: Running, name: str) -> QObject:
    """An object of the page that is not drawn itself, such as a pop-up: found by its objectName."""
    found = app.window.findChild(QObject, name)
    assert found is not None, f"no object named {name!r}"
    return found


def shown(app: Running, name: str) -> QQuickItem:
    """An item scrolled into view, as the keyboard's focus would bring it: the page follows the focus.

    The page is laid out first: before that, it does not know how far it can scroll.
    """
    target = item(app, name)
    settle(app.window)
    target.forceActiveFocus(Qt.FocusReason.TabFocusReason)
    settle(app.window)
    top, bottom = edges(target)
    height = app.window.height()
    if top < 0 or bottom > height:
        # Taller than what the focus brings into view (a list shows its current row): scrolled into view whole.
        scroll = page(app.window, "components").property("item")
        read(scroll, f"contentItem.contentY += {bottom - height + 16 if bottom > height else top - 16}")
        settle(app.window)
        top, bottom = edges(target)
    assert 0 <= top and bottom <= height, f"{name} is not in view"
    return target


def edges(target: QQuickItem) -> tuple[float, float]:
    """Where an item starts and ends, down the window."""
    return target.mapToScene(QPointF(0, 0)).y(), target.mapToScene(QPointF(0, target.height())).y()


def focused(app: Running) -> str:
    current = app.window.activeFocusItem()
    return current.objectName() if current is not None else ""


def hex_of(colour: object) -> str:
    assert isinstance(colour, QColor)
    return colour.name()


# The page as a whole


def test_the_pane_opens_the_page(open_app: OpenApp) -> None:
    app = open_app()
    row = find(app.window, "nav-components")
    assert row.property("text") == "Components"
    click(app.window, row)
    wait_until(lambda: app.shell.page == "components", "the Components page")
    assert find(page(app.window, "components"), "page-title").property("text") == "Components"


def test_the_home_page_opens_the_page(open_app: OpenApp) -> None:
    app = open_app()
    focus(find(app.window, "home-components"))
    press(app.window, Qt.Key.Key_Return)
    wait_until(lambda: app.shell.page == "components", "the Components page")


def test_the_page_shows_each_base_component(gallery: Running) -> None:
    assert list(SHOWN) == BASE
    settle(gallery.window)
    for component, name in SHOWN.items():
        found = item(gallery, name)
        assert found.isVisible() and found.width() > 0 and found.height() > 0, component


def test_the_page_scrolls_to_the_control_in_focus(open_app: OpenApp) -> None:
    app = open_app(1000, 480)
    app.shell.page = "components"
    opener = find(app.window, "gallery-dialog-open")
    wait_until(page(app.window, "components").isVisible, "the Components page")
    settle(app.window)
    assert opener.mapToScene(QPointF(0, 0)).y() > app.window.height(), "the button starts below the window"
    focus(opener)
    wait_until(lambda: opener.mapToScene(QPointF(0, opener.height())).y() <= app.window.height(), "the button in view")
    focus(find(app.window, "gallery-button"))
    wait_until(lambda: find(app.window, "gallery-button").mapToScene(QPointF(0, 0)).y() >= 0, "the first button in view")


def test_the_page_speaks_french(gallery: Running) -> None:
    gallery.shell.language = "fr"
    wait_until(lambda: text_of(gallery, "gallery-button") == "Secondaire", "French texts")
    assert text_of(gallery, "gallery-presses") == "Appuis : 0"
    assert item(gallery, "gallery-combo").property("displayText") == "Pomme"
    assert read(item(gallery, "gallery-switch"), "Accessible.description") == "Désactivé"
    assert find(gallery.window, "nav-components").property("text") == "Composants"


# Acting and typing


def test_a_button_answers_the_mouse_space_and_enter(gallery: Running) -> None:
    button = shown(gallery, "gallery-button")
    assert text_of(gallery, "gallery-presses") == "Presses: 0"
    click(gallery.window, button)
    wait_until(lambda: text_of(gallery, "gallery-presses") == "Presses: 1", "the click counted")
    focus(button)
    press(gallery.window, Qt.Key.Key_Space)
    wait_until(lambda: text_of(gallery, "gallery-presses") == "Presses: 2", "Space counted")
    press(gallery.window, Qt.Key.Key_Return)
    wait_until(lambda: text_of(gallery, "gallery-presses") == "Presses: 3", "Enter counted")
    press(gallery.window, Qt.Key.Key_Tab)
    wait_until(item(gallery, "gallery-button-flat").hasActiveFocus, "the focus on the next button")
    press(gallery.window, Qt.Key.Key_Space)
    wait_until(lambda: text_of(gallery, "gallery-presses") == "Presses: 4", "the quiet button counted")


def test_buttons_wear_their_looks(gallery: Running) -> None:
    colours = colours_of("light")
    accent, danger = item(gallery, "gallery-button-accent"), item(gallery, "gallery-button-danger")
    assert read(accent, "palette.button") == QColor(colours["accent"])
    assert read(danger, "palette.button") == QColor(colours["danger"])
    assert read(danger, "palette.buttonText") == QColor(colours["danger-text"])
    assert item(gallery, "gallery-button-flat").property("flat") is True
    alone = item(gallery, "gallery-button-icon-only")
    assert read(alone, "display") == 0  # AbstractButton.IconOnly
    assert read(alone, "Accessible.name") == "Menu"


def test_a_button_switched_off_answers_nothing_and_looks_it(gallery: Running) -> None:
    button = shown(gallery, "gallery-button-disabled")
    assert not button.isEnabled()
    click(gallery.window, button)
    press(gallery.window, Qt.Key.Key_Space)
    assert text_of(gallery, "gallery-presses") == "Presses: 0"
    colours = colours_of("light")
    assert read(button, "palette.buttonText") == QColor(colours["text-disabled"])
    assert read(item(gallery, "gallery-button"), "palette.buttonText") == QColor(colours["text"])


def test_a_text_field_shows_what_is_typed(gallery: Running) -> None:
    field = shown(gallery, "gallery-field")
    assert text_of(gallery, "gallery-echo") == "Nothing typed yet"
    click(gallery.window, field)
    wait_until(field.hasActiveFocus, "the focus in the field")
    type_text(gallery.window, "qt quick")
    wait_until(lambda: text_of(gallery, "gallery-echo") == "You typed: qt quick", "the text echoed")
    press(gallery.window, Qt.Key.Key_Backspace)
    wait_until(lambda: field.property("text") == "qt quic", "a letter erased")


def test_a_text_field_has_its_label_hint_and_error(gallery: Running) -> None:
    name = item(gallery, "gallery-name")
    field = item(gallery, "gallery-field")
    assert read(field, "Accessible.name") == "Name"
    assert find(name, "field-note").property("text") == "As it appears on your profile."
    focus(item(gallery, "gallery-button"))
    shown(gallery, "gallery-name")
    click(gallery.window, find(name, "field-label"))
    wait_until(field.hasActiveFocus, "the label puts the focus in the field")

    email = item(gallery, "gallery-email")
    note = find(email, "field-note")
    assert note.property("text") == "Only used to answer you."
    focus(item(gallery, "gallery-email-field"))
    type_text(gallery.window, "nobody")
    wait_until(lambda: note.property("text") == "An email address holds an @.", "the error under the field")
    assert note.property("color") == QColor(colours_of("light")["danger"])
    assert read(item(gallery, "gallery-email-field"), "Accessible.description") == "An email address holds an @."
    type_text(gallery.window, "@example.com")
    wait_until(lambda: note.property("text") == "Only used to answer you.", "the hint again")
    assert not item(gallery, "gallery-field-disabled").isEnabled()


def test_a_text_area_grows_then_scrolls_and_tab_leaves_it(gallery: Running) -> None:
    area = shown(gallery, "gallery-area")
    box = item(gallery, "gallery-area-box")
    settle(gallery.window)
    lowest = box.height()
    type_text(gallery.window, "one")
    for _ in range(2):
        press(gallery.window, Qt.Key.Key_Return)
    settle(gallery.window)
    assert box.height() > lowest, "the area grows with its lines"
    for _ in range(8):
        press(gallery.window, Qt.Key.Key_Return)
    settle(gallery.window)
    highest = box.height()
    # Within a pixel: layouts may round the height to whole pixels (they do on Linux).
    assert highest == pytest.approx(box.property("highest"), abs=1)
    press(gallery.window, Qt.Key.Key_Return)
    settle(gallery.window)
    assert box.height() == highest, "past its last line the area scrolls"
    press(gallery.window, Qt.Key.Key_Tab)
    wait_until(item(gallery, "gallery-check").hasActiveFocus, "the focus on the next control")
    assert str(area.property("text")).startswith("one\n")


# Choosing


def test_a_check_box_and_a_switch(gallery: Running) -> None:
    for name in ("gallery-check", "gallery-switch"):
        control = shown(gallery, name)
        assert control.property("checked") is False
        click(gallery.window, control)
        wait_until(lambda control=control: control.property("checked") is True, f"{name} ticked by the mouse")
        focus(control)
        press(gallery.window, Qt.Key.Key_Space)
        wait_until(lambda control=control: control.property("checked") is False, f"{name} cleared by Space")


def test_a_check_box_can_be_mixed(gallery: Running) -> None:
    mixed = shown(gallery, "gallery-check-mixed")
    assert mixed.property("checkState") == Qt.CheckState.PartiallyChecked
    press(gallery.window, Qt.Key.Key_Space)
    wait_until(lambda: mixed.property("checkState") == Qt.CheckState.Checked, "checked from mixed")


def test_a_switch_says_its_state_in_words(gallery: Running) -> None:
    switch = shown(gallery, "gallery-switch")
    assert read(switch, "Accessible.description") == "Off"
    press(gallery.window, Qt.Key.Key_Space)
    wait_until(lambda: read(switch, "Accessible.description") == "On", "the state in words")


def test_a_radio_group_is_one_tab_stop_moved_by_the_arrows(gallery: Running) -> None:
    radios = [item(gallery, f"gallery-radio-{index}") for index in range(3)]
    group = item(gallery, "gallery-radio")
    assert [radio.property("checked") for radio in radios] == [True, False, False]
    shown(gallery, "gallery-radio-0")
    press(gallery.window, Qt.Key.Key_Down)
    wait_until(radios[1].hasActiveFocus, "the focus on the second choice")
    assert [radio.property("checked") for radio in radios] == [False, True, False]
    press(gallery.window, Qt.Key.Key_Up)
    press(gallery.window, Qt.Key.Key_Up)
    wait_until(lambda: group.property("currentIndex") == 2, "round to the last choice")
    assert radios[2].hasActiveFocus()
    press(gallery.window, Qt.Key.Key_Tab)
    wait_until(lambda: not any(radio.hasActiveFocus() for radio in radios), "Tab leaves the group")
    press(gallery.window, Qt.Key.Key_Backtab, Qt.KeyboardModifier.ShiftModifier)
    wait_until(radios[2].hasActiveFocus, "Shift+Tab comes back to the chosen one")
    click(gallery.window, radios[0])
    wait_until(lambda: group.property("currentIndex") == 0, "the mouse chooses too")


def test_a_combo_box_follows_the_arrows_and_opens(gallery: Running) -> None:
    combo = shown(gallery, "gallery-combo")
    assert (combo.property("currentIndex"), combo.property("displayText")) == (0, "Apple")
    press(gallery.window, Qt.Key.Key_Down)
    wait_until(lambda: (combo.property("currentIndex"), combo.property("displayText")) == (1, "Pear"), "the next item")

    press(gallery.window, Qt.Key.Key_Space)
    wait_until(lambda: combo.property("down") is True, "the list open")
    press(gallery.window, Qt.Key.Key_Down)
    press(gallery.window, Qt.Key.Key_Return)
    wait_until(lambda: combo.property("down") is False, "the list closed")
    assert (combo.property("currentIndex"), combo.property("displayText")) == (2, "Plum")
    assert combo.hasActiveFocus()

    click(gallery.window, combo)
    wait_until(lambda: combo.property("down") is True, "the list opened by the mouse")
    press(gallery.window, Qt.Key.Key_Escape)
    wait_until(lambda: combo.property("down") is False, "the list closed by Escape")
    assert combo.property("currentIndex") == 2


def test_a_combo_box_opens_with_enter_and_alt_down_and_finds_by_letters(gallery: Running) -> None:
    combo = shown(gallery, "gallery-combo")
    press(gallery.window, Qt.Key.Key_Return)
    wait_until(lambda: combo.property("down") is True, "Enter opens the list")
    press(gallery.window, Qt.Key.Key_Down)
    press(gallery.window, Qt.Key.Key_Escape)
    wait_until(lambda: combo.property("down") is False, "Escape closes it")
    assert combo.property("currentIndex") == 0, "Escape changes nothing"
    press(gallery.window, Qt.Key.Key_Down, Qt.KeyboardModifier.AltModifier)
    wait_until(lambda: combo.property("down") is True, "Alt+Down opens the list")
    press(gallery.window, Qt.Key.Key_Escape)
    wait_until(lambda: combo.property("down") is False, "closed again")
    type_text(gallery.window, "pl")
    wait_until(lambda: combo.property("displayText") == "Plum", "the item that starts with the letters")


def test_a_slider_moves_with_the_arrows_the_page_keys_and_the_mouse(gallery: Running) -> None:
    slider = shown(gallery, "gallery-slider")
    progress = item(gallery, "gallery-progress")
    assert (slider.property("value"), progress.property("value")) == (40, 40)
    press(gallery.window, Qt.Key.Key_Right)
    wait_until(lambda: slider.property("value") == 45, "one step to the right")
    assert progress.property("value") == 45 and text_of(gallery, "gallery-percent") == "45 %"
    press(gallery.window, Qt.Key.Key_Left)
    press(gallery.window, Qt.Key.Key_Left)
    wait_until(lambda: slider.property("value") == 35, "two steps to the left")
    press(gallery.window, Qt.Key.Key_PageUp)
    wait_until(lambda: slider.property("value") == 45, "a tenth of the range up")
    press(gallery.window, Qt.Key.Key_PageDown)
    press(gallery.window, Qt.Key.Key_PageDown)
    wait_until(lambda: slider.property("value") == 25, "two tenths down")
    press(gallery.window, Qt.Key.Key_End)
    wait_until(lambda: slider.property("value") == 100, "the end")
    press(gallery.window, Qt.Key.Key_Home)
    wait_until(lambda: slider.property("value") == 0, "the start")

    click(gallery.window, slider, across=0.9)
    wait_until(lambda: slider.property("value") == 90, "the handle under the pointer")
    assert progress.property("value") == 90


def test_a_spin_box_follows_the_arrows(gallery: Running) -> None:
    spin = shown(gallery, "gallery-spin")
    assert spin.property("value") == 3
    press(gallery.window, Qt.Key.Key_Up)
    wait_until(lambda: spin.property("value") == 4, "one more")
    press(gallery.window, Qt.Key.Key_Down)
    press(gallery.window, Qt.Key.Key_Down)
    wait_until(lambda: spin.property("value") == 2, "two fewer")


def test_tabs_follow_the_arrows_and_the_mouse(gallery: Running) -> None:
    tabs = item(gallery, "gallery-tabs")
    assert tabs.property("currentIndex") == 0
    click(gallery.window, shown(gallery, "gallery-tab-three"))
    wait_until(lambda: tabs.property("currentIndex") == 2, "the third tab")
    focus(item(gallery, "gallery-tab-three"))
    press(gallery.window, Qt.Key.Key_Left)
    wait_until(lambda: tabs.property("currentIndex") == 1, "the second tab")
    assert item(gallery, "gallery-tab-two").hasActiveFocus()
    press(gallery.window, Qt.Key.Key_Left)
    wait_until(lambda: tabs.property("currentIndex") == 0, "the first tab")
    press(gallery.window, Qt.Key.Key_Right)
    wait_until(lambda: tabs.property("currentIndex") == 1, "the second tab again")


def test_the_tab_row_is_one_tab_stop(gallery: Running) -> None:
    names = ("gallery-tab-one", "gallery-tab-two", "gallery-tab-three")
    shown(gallery, "gallery-tab-one")
    press(gallery.window, Qt.Key.Key_Tab)
    wait_until(lambda: focused(gallery) not in names, "Tab leaves the row")
    press(gallery.window, Qt.Key.Key_Backtab, Qt.KeyboardModifier.ShiftModifier)
    wait_until(item(gallery, "gallery-tab-one").hasActiveFocus, "Shift+Tab comes back to the selected tab")


def rows_of(app: Running, name: str) -> list[str]:
    return str(read(item(app, name), "selection.map(row => model[row]).join('|')")).split("|")


def test_a_list_follows_the_arrows_home_end_and_typing(gallery: Running) -> None:
    box = item(gallery, "gallery-list")
    assert text_of(gallery, "gallery-picked") == "Selected: Amber"
    shown(gallery, "gallery-list")
    focus(item(gallery, "gallery-list-view"))
    press(gallery.window, Qt.Key.Key_Down)
    press(gallery.window, Qt.Key.Key_Down)
    wait_until(lambda: box.property("currentIndex") == 2, "the third row")
    assert text_of(gallery, "gallery-picked") == "Selected: Coral"
    press(gallery.window, Qt.Key.Key_End)
    wait_until(lambda: text_of(gallery, "gallery-picked") == "Selected: Purple", "the last row")
    press(gallery.window, Qt.Key.Key_Home)
    wait_until(lambda: text_of(gallery, "gallery-picked") == "Selected: Amber", "the first row")
    type_text(gallery.window, "gr")
    wait_until(lambda: text_of(gallery, "gallery-picked") == "Selected: Green", "the row typed")
    press(gallery.window, Qt.Key.Key_Return)
    wait_until(lambda: text_of(gallery, "gallery-opened") == "Opened: Green", "Enter opens the row")


def test_a_list_selects_with_the_mouse_one_or_several(gallery: Running) -> None:
    box = item(gallery, "gallery-list")
    shown(gallery, "gallery-list")
    focus(item(gallery, "gallery-list-view"))
    click(gallery.window, find(box, "gallery-list-row-1"))
    wait_until(lambda: text_of(gallery, "gallery-picked") == "Selected: Blue", "the row clicked")
    QTest.mouseClick(
        gallery.window,
        Qt.MouseButton.LeftButton,
        Qt.KeyboardModifier.ControlModifier,
        find(box, "gallery-list-row-3").mapToScene(QPointF(20, 10)).toPoint(),
    )
    wait_until(lambda: text_of(gallery, "gallery-picked") == "Selected: Blue, Green", "Ctrl+click adds a row")
    QTest.mouseClick(
        gallery.window,
        Qt.MouseButton.LeftButton,
        Qt.KeyboardModifier.ShiftModifier,
        find(box, "gallery-list-row-5").mapToScene(QPointF(20, 10)).toPoint(),
    )
    wait_until(lambda: rows_of(gallery, "gallery-list") == ["Green", "Indigo", "Lime"], "Shift+click a range")
    row = find(box, "gallery-list-row-4")
    assert row.property("color") == QColor(colours_of("light")["accent"]), "the selection wears the accent"
    QTest.mouseDClick(gallery.window, Qt.MouseButton.LeftButton, Qt.KeyboardModifier.NoModifier, row.mapToScene(QPointF(20, 10)).toPoint())
    wait_until(lambda: text_of(gallery, "gallery-opened") == "Opened: Indigo", "a double click opens the row")


def first_names(app: Running, count: int = 3) -> list[str]:
    table = item(app, "gallery-table")
    return [str(read(table, f"model.getRow({row}).name")) for row in range(count)]


def test_a_table_sorts_by_a_column_from_its_header(gallery: Running) -> None:
    table = shown(gallery, "gallery-table")
    assert first_names(gallery) == ["notes.txt", "budget.ods", "report.pdf"]
    size = find(table, "gallery-table-header-2")
    click(gallery.window, size)
    wait_until(lambda: first_names(gallery) == ["todo.txt", "notes.txt", "letter.odt"], "the smallest first")
    settle(gallery.window)
    size = find(table, "gallery-table-header-2")  # the header's cells are made again with the rows
    assert read(size, "Accessible.description") == "Sorted in ascending order"
    click(gallery.window, size)
    wait_until(lambda: first_names(gallery) == ["archive.zip", "photo.jpg", "cover.png"], "the largest first")
    focus(find(table, "gallery-table-header-0"))
    press(gallery.window, Qt.Key.Key_Return)
    wait_until(lambda: first_names(gallery) == ["archive.zip", "budget.ods", "cover.png"], "Enter sorts by name")
    # the rows made the header's cells again: the column's header has the focus back
    wait_until(lambda: find(table, "gallery-table-header-0").property("activeFocus"), "the header to keep the focus")
    press(gallery.window, Qt.Key.Key_Space)
    wait_until(lambda: first_names(gallery, 1) == ["todo.txt"], "Space sorts the other way")


def test_a_table_selects_a_row_with_the_mouse_and_the_arrows(gallery: Running) -> None:
    table = shown(gallery, "gallery-table")
    view = item(gallery, "gallery-table-view")
    assert text_of(gallery, "gallery-table-picked") == "No row selected"
    settle(gallery.window)
    cell = read(table, "view.itemAtCell(Qt.point(1, 2))")
    click(gallery.window, cell)
    wait_until(lambda: text_of(gallery, "gallery-table-picked") == "Selected: report.pdf", "the row clicked")
    assert cell.property("selected") is True
    assert view.hasActiveFocus()
    press(gallery.window, Qt.Key.Key_Down)
    wait_until(lambda: text_of(gallery, "gallery-table-picked") == "Selected: photo.jpg", "the next row")
    press(gallery.window, Qt.Key.Key_End)
    wait_until(lambda: text_of(gallery, "gallery-table-picked") == "Selected: todo.txt", "the last row")
    click(gallery.window, find(table, "gallery-table-header-0"))
    wait_until(lambda: first_names(gallery, 1) == ["archive.zip"], "sorted by name")
    assert text_of(gallery, "gallery-table-picked") == "Selected: todo.txt", "the selected row stays selected"
    assert table.property("currentRow") == 7


def test_a_table_keeps_its_header_in_sight(gallery: Running) -> None:
    table = shown(gallery, "gallery-table")
    view, header = item(gallery, "gallery-table-view"), item(gallery, "gallery-table-columns")
    settle(gallery.window)
    top = header.mapToScene(QPointF(0, 0)).y()
    view.setProperty("contentY", 80.0)
    settle(gallery.window)
    assert view.property("contentY") > 0, "the rows scrolled"
    assert header.mapToScene(QPointF(0, 0)).y() == top and header.isVisible()


# On top of the page


def test_a_dialog_keeps_the_focus_and_gives_it_back(gallery: Running) -> None:
    opener = shown(gallery, "gallery-modal-open")
    assert text_of(gallery, "gallery-modal-answer") == "No answer yet"
    press(gallery.window, Qt.Key.Key_Return)
    field = item(gallery, "gallery-modal-field")
    wait_until(field.hasActiveFocus, "the dialog open, the focus in its field")
    assert field.property("text") == "Spring newsletter"
    press(gallery.window, Qt.Key.Key_Tab)
    wait_until(item(gallery, "gallery-modal-cancel").hasActiveFocus, "Tab to Cancel")
    press(gallery.window, Qt.Key.Key_Tab)
    wait_until(item(gallery, "gallery-modal-save").hasActiveFocus, "Tab to Save")
    press(gallery.window, Qt.Key.Key_Tab)
    wait_until(field.hasActiveFocus, "the focus kept in the dialog")
    press(gallery.window, Qt.Key.Key_Escape)
    wait_until(opener.hasActiveFocus, "Escape closes it and gives the focus back")
    assert child(gallery, "gallery-modal").property("visible") is False

    press(gallery.window, Qt.Key.Key_Space)
    wait_until(field.hasActiveFocus, "open again")
    press(gallery.window, Qt.Key.Key_End)
    type_text(gallery.window, " 2")
    press(gallery.window, Qt.Key.Key_Return)
    wait_until(lambda: text_of(gallery, "gallery-modal-answer") == "Title: Spring newsletter 2", "the title saved")
    wait_until(opener.hasActiveFocus, "the focus back on the button")


def test_the_confirm_dialog_with_the_keyboard(gallery: Running) -> None:
    opener = shown(gallery, "gallery-dialog-open")
    assert text_of(gallery, "gallery-answer") == "No answer yet"
    press(gallery.window, Qt.Key.Key_Return)
    wait_until(lambda: item(gallery, "dialog-cancel").hasActiveFocus(), "the dialog open, on Cancel")
    confirm = item(gallery, "dialog-confirm")
    assert confirm.property("text") == "Delete"
    assert read(confirm, "palette.button") == QColor(colours_of("light")["danger"]), "the destructive answer in danger"
    press(gallery.window, Qt.Key.Key_Tab)
    wait_until(lambda: item(gallery, "dialog-confirm").hasActiveFocus(), "the focus on Delete")
    press(gallery.window, Qt.Key.Key_Tab)
    wait_until(lambda: item(gallery, "dialog-cancel").hasActiveFocus(), "the focus kept in the dialog")
    press(gallery.window, Qt.Key.Key_Backtab, Qt.KeyboardModifier.ShiftModifier)
    wait_until(lambda: item(gallery, "dialog-confirm").hasActiveFocus(), "the focus back on Delete")
    press(gallery.window, Qt.Key.Key_Return)
    wait_until(lambda: text_of(gallery, "gallery-answer") == "Deleted", "the answer")
    wait_until(opener.hasActiveFocus, "the focus back on the button")

    press(gallery.window, Qt.Key.Key_Space)
    wait_until(lambda: item(gallery, "dialog-cancel").hasActiveFocus(), "the dialog open again")
    press(gallery.window, Qt.Key.Key_Escape)
    wait_until(lambda: text_of(gallery, "gallery-answer") == "Kept", "Escape cancels")
    wait_until(opener.hasActiveFocus, "the focus back on the button")


def test_the_confirm_dialog_with_the_mouse(gallery: Running) -> None:
    opener = shown(gallery, "gallery-dialog-open")
    click(gallery.window, opener)
    wait_until(lambda: item(gallery, "dialog-cancel").hasActiveFocus(), "the dialog open")
    click(gallery.window, item(gallery, "dialog-confirm"))
    wait_until(lambda: text_of(gallery, "gallery-answer") == "Deleted", "the answer")
    click(gallery.window, opener)
    wait_until(lambda: item(gallery, "dialog-cancel").hasActiveFocus(), "the dialog open again")
    click(gallery.window, item(gallery, "dialog-cancel"))
    wait_until(lambda: text_of(gallery, "gallery-answer") == "Kept", "the other answer")


def menu_open(app: Running) -> bool:
    return bool(child(app, "gallery-menu-popup").property("visible"))


def every(root: QQuickItem, name: str) -> list[QQuickItem]:
    found, stack = [], [root]
    while stack:
        current = stack.pop()
        if current.objectName() == name:
            found.append(current)
        stack.extend(current.childItems())
    return found


def test_a_dropdown_menu_with_the_keyboard(gallery: Running) -> None:
    opener = shown(gallery, "gallery-menu")
    press(gallery.window, Qt.Key.Key_Space)
    wait_until(lambda: menu_open(gallery), "the menu open")
    shortcuts = sorted(str(label.property("text")) for label in every(gallery.window.contentItem(), "menu-shortcut") if label.isVisible())
    # Written the way the system writes them: Ctrl+D on Windows and Linux, the Command key on macOS.
    native = QKeySequence.SequenceFormat.NativeText
    assert shortcuts == sorted(QKeySequence(keys).toString(native) for keys in ("Ctrl+D", "Ctrl+Del", "Ctrl+E"))
    press(gallery.window, Qt.Key.Key_Down)
    press(gallery.window, Qt.Key.Key_Return)
    wait_until(lambda: not menu_open(gallery), "Enter chooses and closes")
    assert text_of(gallery, "gallery-menu-chosen") == "Chosen: Duplicate"
    wait_until(opener.hasActiveFocus, "the focus back on the button")

    press(gallery.window, Qt.Key.Key_Return)
    wait_until(lambda: menu_open(gallery), "Enter opens it too")
    press(gallery.window, Qt.Key.Key_Escape)
    wait_until(lambda: not menu_open(gallery), "Escape closes it")
    wait_until(opener.hasActiveFocus, "the focus back on the button")
    assert text_of(gallery, "gallery-menu-chosen") == "Chosen: Duplicate"


def test_a_dropdown_menu_holds_a_checked_and_a_disabled_item(gallery: Running) -> None:
    hidden = child(gallery, "gallery-menu-hidden")
    assert hidden.property("checkable") is True and hidden.property("checked") is True
    opener = shown(gallery, "gallery-menu")
    click(gallery.window, opener)
    wait_until(lambda: menu_open(gallery), "the menu open by the mouse")
    menu = child(gallery, "gallery-menu-popup")
    items = [read(opener, f"menu.itemAt({index})") for index in range(int(read(opener, "menu.count")))]
    by_text = {str(entry.property("text")): entry for entry in items if entry is not None and entry.property("text")}
    assert by_text["Delete"].property("enabled") is False
    click(gallery.window, by_text["Show hidden files"])
    wait_until(lambda: not menu_open(gallery), "the menu closed")
    assert hidden.property("checked") is False
    assert menu.property("visible") is False


def test_a_tooltip_shows_on_focus_and_on_hover_and_escape_hides_it(gallery: Running) -> None:
    target = shown(gallery, "gallery-tooltip-target")
    tip = child(gallery, "gallery-tooltip")
    wait_until(lambda: tip.property("visible") is True, "the tooltip on keyboard focus")
    assert tip.property("text") == "Shown after a short delay; Escape hides it."
    press(gallery.window, Qt.Key.Key_Escape)
    wait_until(lambda: tip.property("visible") is False, "Escape hides it")
    assert target.hasActiveFocus()
    focus(item(gallery, "gallery-menu"))
    wait_until(lambda: tip.property("wanted") is False, "the focus gone")
    QTest.mouseMove(gallery.window, target.mapToScene(QPointF(target.width() / 2, target.height() / 2)).toPoint())
    wait_until(lambda: tip.property("visible") is True, "the tooltip on hover")
    QTest.mouseMove(gallery.window, QPointF(2, 2).toPoint())
    wait_until(lambda: tip.property("visible") is False, "gone with the pointer")


# Telling what happens


def test_progress_bars_show_a_value_or_no_end(gallery: Running) -> None:
    progress = item(gallery, "gallery-progress")
    assert progress.property("value") == 40
    assert item(gallery, "gallery-progress-unknown").property("indeterminate") is True
    assert read(progress, "Accessible.name") == "Progress bar"


def test_a_spinner_turns_while_the_task_runs(gallery: Running) -> None:
    spinner = item(gallery, "gallery-spinner")
    assert spinner.property("running") is False
    assert read(spinner, "Accessible.name") == "Working…"
    click(gallery.window, shown(gallery, "gallery-task"))
    wait_until(lambda: spinner.property("running") is True, "the task started")
    assert spinner.property("turning") is True
    assert text_of(gallery, "gallery-task-state") == "Working…"
    wait_until(lambda: spinner.property("running") is False, "the task ended")
    assert text_of(gallery, "gallery-task-state") == "No task running"


def test_a_spinner_barely_moves_where_the_system_asks_for_less_motion(open_app: OpenApp, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(theme, "system_reduces_motion", lambda: True)
    app = open_app(1100, 1400)
    app.shell.page = "components"
    spinner = item(app, "gallery-spinner")
    click(app.window, shown(app, "gallery-task"))
    wait_until(lambda: spinner.property("running") is True, "the task started")
    assert spinner.property("turning") is False


def test_a_toast_goes_away_by_itself_and_never_takes_the_focus(gallery: Running) -> None:
    host = child(gallery, "gallery-toasts")
    host.setProperty("duration", 400)
    button = shown(gallery, "gallery-toast-info")
    press(gallery.window, Qt.Key.Key_Space)
    wait_until(lambda: host.property("count") == 1, "a toast")
    toast = item(gallery, "toast-1")
    assert toast.property("text") == "A new version is ready."
    assert read(toast, "Accessible.role") == 0x08  # Accessible.AlertMessage
    assert button.hasActiveFocus(), "the focus stays where it was"
    wait_until(lambda: host.property("count") == 0, "the toast gone by itself")


def test_a_toast_stays_while_hovered_and_has_an_action(gallery: Running) -> None:
    host = child(gallery, "gallery-toasts")
    host.setProperty("duration", 400)
    button = shown(gallery, "gallery-toast-success")
    press(gallery.window, Qt.Key.Key_Space)
    wait_until(lambda: host.property("count") == 1, "a toast")
    toast = find(gallery.window.contentItem(), "toast-1")
    settle(gallery.window)
    QTest.mouseMove(gallery.window, toast.mapToScene(QPointF(30, toast.height() / 2)).toPoint())
    wait_until(lambda: toast.property("hovered") is True, "the pointer on the toast")
    QTest.qWait(800)
    assert host.property("count") == 1, "the toast stays while hovered"
    click(gallery.window, find(toast, "toast-1-action"))
    wait_until(lambda: text_of(gallery, "gallery-undone") == "The move was undone.", "the action taken")
    wait_until(lambda: host.property("count") == 0, "the toast gone with its action")
    assert button.hasActiveFocus(), "its action did not take the focus"


def test_alerts_have_four_looks_and_an_action(gallery: Running) -> None:
    colours = colours_of("light")
    info, error = item(gallery, "gallery-alert-info"), item(gallery, "gallery-alert-error")
    assert hex_of(info.property("tone")) == colours["accent"]
    assert hex_of(error.property("tone")) == colours["danger"]
    assert not find(info, "gallery-alert-info-action").isVisible()
    action = shown(gallery, "gallery-alert-error-action")
    assert action.isVisible() and action.property("text") == "Retry"
    assert read(error, "Accessible.name") == "Not sent"


@pytest.mark.parametrize("mode", ["light", "dark"])
def test_badges_keep_their_contrast(gallery: Running, mode: str) -> None:
    gallery.shell.themeMode = mode
    settle(gallery.window)
    for kind in ("neutral", "accent", "success", "warning", "danger"):
        badge = item(gallery, f"gallery-badge-{kind}")
        assert badge.property("kind") == kind
        text, ground = hex_of(badge.property("color")), hex_of(badge.property("ground"))
        assert contrast(text, ground) >= 4.5, f"{kind} in {mode}: {text} on {ground}"


def test_an_empty_state_has_an_icon_a_title_a_text_and_an_action(gallery: Running) -> None:
    empty = item(gallery, "gallery-empty")
    assert empty.property("title") == "No project yet"
    assert empty.property("text") == "The projects you create show up here."
    assert str(empty.property("icon").toString()).endswith("icons/empty.svg")
    assert find(empty, "gallery-empty-action").property("text") == "Create a project"


# Arranging


def test_a_card_holds_a_title_content_and_actions(gallery: Running) -> None:
    card = item(gallery, "gallery-card")
    assert card.property("title") == "Card"
    assert read(card, "background.color") == QColor(colours_of("light")["surface"])
    assert read(card, "actions.length") == 2


def test_separators_lie_and_stand(gallery: Running) -> None:
    settle(gallery.window)
    lying, standing = item(gallery, "gallery-separator"), item(gallery, "gallery-separator-vertical")
    assert lying.width() > 100 and lying.height() < 12
    assert standing.height() > standing.width()
    assert read(lying, "contentItem.color") == QColor(colours_of("light")["border"])


def test_a_collapsible_opens_with_a_click_enter_and_space(gallery: Running) -> None:
    collapsible = item(gallery, "gallery-collapsible")
    body = item(gallery, "gallery-collapsible-body")
    header = shown(gallery, "gallery-collapsible-header")
    assert collapsible.property("expanded") is False and not body.isVisible()
    assert read(header, "Accessible.expanded") is False
    click(gallery.window, header)
    wait_until(body.isVisible, "open by a click")
    assert read(header, "Accessible.expanded") is True
    focus(header)
    press(gallery.window, Qt.Key.Key_Return)
    wait_until(lambda: not body.isVisible(), "closed by Enter")
    press(gallery.window, Qt.Key.Key_Space)
    wait_until(body.isVisible, "open by Space")
