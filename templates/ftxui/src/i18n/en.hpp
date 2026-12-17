// The English texts, the reference: every key the interface uses is here, and fr.hpp holds the same keys.
// The i18n tests list the keys one catalogue lacks, the values that differ and the texts that nothing uses.
#pragma once

#include <array>

#include "i18n/text.hpp"

namespace app::i18n {

inline constexpr auto en = std::to_array<Text>({
    // The language's name, in itself
    {"lang.name", "English"},
    // The shell: pages, header, status bar
    {"page.home", "Home"},
    {"actions.title", "Actions"},
    {"actions.item", "This item"},
    {"actions.page", "This page"},
    {"actions.app", "App"},
    {"actions.disabled", "unavailable"},
    {"actions.activate", "Activate control"},
    {"actions.stale", "Target changed"},
    {"actions.search", "Search"},
    {"actions.empty", "No matches"},
    {"actions.keys", "Up/Down: select   Enter: run   Esc: back"},
    {"actions.theme", "Switch theme"},
    {"actions.language", "Switch language"},
    {"actions.focus", "Focus page"},
    // @bodyshell:if agents
    {"actions.failure", "Simulate a test failure"},
    {"actions.failed", "Tests failed"},
    {"actions.retry", "Retry interrupted work"},
    {"actions.resume", "Resume run"},
    {"actions.progress", "Steps"},
    {"actions.blank", "Write a message first"},
    {"actions.busy", "Wait for the answer"},
    {"actions.idle", "No answer in progress"},
    {"actions.nothing", "No interrupted run"},
    // @bodyshell:end
    // @bodyshell:if agents
    {"page.agent", "Agent"},
    // @bodyshell:end
    // @bodyshell:if gallery
    {"page.components", "Components"},
    // @bodyshell:end
    {"page.appearance", "Appearance"},
    {"page.about", "About"},
    {"pane.title", "Pages"},
    {"state.dark", "dark"},
    {"state.light", "light"},
    {"depth.256", "256 colours"},
    {"depth.16", "16 colours"},
    {"depth.none", "no colour"},
    {"shell.too_small", "The terminal is too small ({size} at least)"},
    {"settings.save_failed", "The settings could not be saved: {error}"},
    {"settings.restored", "Defaults restored"},
    {"settings.file", "Settings file"},
    {"settings.file.none", "none: the system has no configuration folder"},
    {"key.enter", "Enter"},
    {"key.esc", "Esc"},
    {"key.space", "Space"},
    {"hint.move", "move"},
    {"hint.change", "change"},
    {"hint.choose", "choose"},
    {"hint.open", "open"},
    {"hint.focus", "focus"},
    {"hint.back", "back"},
    {"hint.pane", "pane"},
    {"hint.help", "help"},
    {"hint.quit", "quit"},
    {"hint.press", "press"},
    {"hint.pick", "pick"},
    {"hint.scroll", "scroll"},
    {"hint.send", "send"},
    {"hint.tick", "tick"},
    {"hint.switch", "switch"},
    {"hint.fill", "fill"},
    {"hint.toggle", "start or stop"},
    {"hint.close", "close"},
    {"hint.confirm", "confirm"},
    {"hint.cancel", "cancel"},

    // The help
    {"help.title", "Keys"},
    {"help.keys.press", "Enter, Space"},
    {"help.keys.focus", "Tab, Shift+Tab"},
    {"help.keys.mouse", "Mouse"},
    {"help.move", "Move in a list or between settings"},
    {"help.change", "Change the value of a setting"},
    {"help.press", "Open the page, press the button, tick the box"},
    {"help.focus", "Move the focus: pane, content, then each control"},
    {"help.number", "Open the page with this number"},
    {"help.pane", "Fold or unfold the navigation pane"},
    {"help.esc", "Close the dialog or the help, else back to the pane"},
    {"help.help", "This help"},
    {"help.quit", "Quit (q only when no field has the focus)"},
    {"help.mouse", "A click opens a page or presses a control; the wheel scrolls"},
    {"help.close", "Esc closes this help."},

    // Home
    {"home.welcome", "Welcome to {app}"},
    {"home.intro",
     "A terminal starting point: a header, a navigation pane, a status bar with the shortcuts, themes and "
     "languages."},
    {"home.card.shell", "App shell"},
    {"home.card.shell.text", "Header, pane, status bar, a page per file."},
    {"home.card.theme", "Adjustable theme"},
    {"home.card.theme.text", "Light or dark, colour fallbacks, English and French."},
    {"home.start", "Getting started"},
    {"home.step.rename", "Rename the app (README, \"Renaming the app\")."},
    {"home.step.pages", "Add your pages next to those of the template (README, \"Adding a page\")."},
    {"home.step.verify", "Build and run ctest after each change."},

    // Appearance
    {"appearance.theme", "Theme"},
    {"choice.system", "System"},
    {"choice.dark", "Dark"},
    {"choice.light", "Light"},
    {"appearance.theme.hint", "Light or dark colours; System follows the terminal's own background."},
    {"appearance.language", "Language"},
    {"appearance.language.hint", "System follows the language of the device (LANG). Texts change at once."},
    {"appearance.symbols", "Symbols"},
    {"appearance.symbols.hint",
     "ASCII draws boxes with + - | and checks with [x], for terminals without Unicode."},
    {"appearance.symbols.forced", "ASCII is forced by BODYSHELL_ASCII or by a locale without UTF-8."},
    {"appearance.colours", "Colours"},
    {"appearance.depth.colorterm", "truecolor (from COLORTERM)"},
    {"appearance.depth.wt_session", "truecolor (from WT_SESSION)"},
    {"appearance.depth.term", "256 colours (from TERM)"},
    {"appearance.depth.no_color", "no colour (NO_COLOR)"},
    {"appearance.colours.hint",
     "NO_COLOR turns colours off; a 256- or 16-colour terminal gets the nearest colours."},
    {"appearance.file.hint", "BODYSHELL_CONFIG_DIR points the app at another folder."},
    {"appearance.restore", "Restore the defaults"},
    {"appearance.restore.title", "Restore the defaults?"},
    {"appearance.restore.text",
     "The theme and the symbols go back to their defaults; the language and the pane stay as they are."},
    {"appearance.restore.confirm", "Restore"},
    {"dialog.cancel", "Cancel"},

    // About
    {"about.name", "Name"},
    {"about.version", "Version"},
    {"about.runtime", "Runtime"},
    {"about.runtime.value", "C++20 ({compiler}) and FTXUI {ftxui}"},
    {"about.terminal", "Terminal"},
    {"about.terminal.unknown", "unknown terminal"},
    {"about.licences", "Licences"},
    {"about.licences.value", "MIT (LICENSE). FTXUI: MIT (THIRD_PARTY_NOTICES.md)."},
    {"about.made", "Made from the ftxui template of create-bodyshell."},
    // @bodyshell:if gallery

    // Components (the gallery)
    {"gallery.intro",
     "The nine base components, live. Tab goes from one to the next; each one says the keys it takes."},
    {"gallery.list", "Selectable list"},
    {"gallery.list.hint", "{keys} move, Enter picks."},
    {"gallery.list.title", "Folders"},
    {"gallery.folder.inbox", "Inbox"},
    {"gallery.folder.drafts", "Drafts"},
    {"gallery.folder.sent", "Sent"},
    {"gallery.folder.archive", "Archive"},
    {"gallery.folder.trash", "Trash"},
    {"gallery.list.picked", "Picked: {folder}"},
    {"gallery.list.none", "Nothing picked yet."},
    {"gallery.table", "Table"},
    {"gallery.table.hint", "{keys} move between the rows."},
    {"gallery.table.title", "Files"},
    {"gallery.table.file", "File"},
    {"gallery.table.lines", "Lines"},
    {"gallery.table.kind", "Kind"},
    {"gallery.field", "Text field"},
    {"gallery.field.hint", "Type, then Enter. While it has the focus, q and ? are typed too; Esc leaves it."},
    {"gallery.field.title", "Your name"},
    {"gallery.field.placeholder", "Type your name"},
    {"gallery.field.hello", "Hello, {name}!"},
    {"gallery.field.empty", "Type a name first."},
    {"gallery.checkbox", "Checkbox"},
    {"gallery.checkbox.hint", "Space or Enter ticks it."},
    {"gallery.checkbox.label", "Send me a weekly summary"},
    {"gallery.tabs", "Tabs"},
    {"gallery.tabs.hint", "{keys} open the tab before or after."},
    {"gallery.tab.general", "General"},
    {"gallery.tab.display", "Display"},
    {"gallery.tab.advanced", "Advanced"},
    {"gallery.tabs.open", "The {tab} tab is open."},
    {"gallery.dialog", "Dialog"},
    {"gallery.dialog.hint", "Enter opens a confirmation; Esc or Cancel keeps the draft."},
    {"gallery.dialog.button", "Delete the draft"},
    {"gallery.dialog.title", "Delete the draft?"},
    {"gallery.dialog.text", "The draft will be gone for good."},
    {"gallery.dialog.confirm", "Delete"},
    {"gallery.dialog.done", "Draft deleted"},
    {"gallery.dialog.deleted", "The draft was deleted."},
    {"gallery.dialog.kept", "The draft was kept."},
    {"gallery.progress", "Progress bar"},
    {"gallery.progress.hint", "{keys} change it, Enter fills it little by little."},
    {"gallery.spinner", "Spinner"},
    {"gallery.spinner.hint", "Enter starts or stops it."},
    {"gallery.spinner.working", "Working"},
    {"gallery.spinner.stopped", "Stopped"},
    {"gallery.toast", "Notification"},
    {"gallery.toast.hint", "A toast at the bottom right that goes away by itself after three seconds."},
    {"gallery.toast.button", "Show a notification"},
    {"gallery.toast.text", "This notification goes away by itself."},
    // @bodyshell:end
    // @bodyshell:if agents

    // Agent (a conversation with an AI agent)
    {"agent.waiting", "Waiting for your answer"},
    {"agent.placeholder", "Write a message; the demo plays a sample exchange"},
    {"key.page_up_down", "PgUp PgDn"},
    {"key.end", "End"},
    {"hint.answer", "answer"},
    {"hint.once", "once"},
    {"hint.always", "always"},
    {"hint.deny", "deny"},
    {"hint.stop", "stop"},
    {"hint.conversation", "conversation"},
    {"hint.composer", "composer"},
    {"hint.new_line", "new line"},
    {"hint.fold", "fold"},
    {"hint.unfold", "unfold"},
    {"hint.follow", "follow"},
    // @bodyshell:end
    // @bodyshell:if component:message
    {"agent.you", "You"},
    {"agent.assistant", "Assistant"},
    // @bodyshell:end
    // @bodyshell:if component:reasoning
    {"agent.thinking", "Thinking"},
    {"agent.thought", "Thought for {seconds} s"},
    // @bodyshell:end
    // @bodyshell:if component:plan
    {"agent.plan", "Plan {done}/{total}"},
    // @bodyshell:end
    // @bodyshell:if component:approval
    {"agent.allow", "Allow {tool}?"},
    {"agent.risk.low", "low risk"},
    {"agent.risk.medium", "medium risk"},
    {"agent.risk.high", "high risk"},
    {"agent.choice.once", "Allow once"},
    {"agent.choice.always", "Always allow"},
    {"agent.choice.deny", "Deny"},
    // @bodyshell:end
    // @bodyshell:if component:tool-call
    {"agent.note.once", "allowed once"},
    {"agent.note.always", "always allowed"},
    {"agent.note.denied", "denied"},
    {"agent.more.one", "1 more line"},
    {"agent.more", "{count} more lines"},
    // @bodyshell:end
    // @bodyshell:if component:conversation
    {"agent.new", "new"},
    // @bodyshell:end
    // @bodyshell:if component:status-line
    {"agent.meter", "{used} / {limit} ({percent}%)"},
    {"agent.state.ready", "ready"},
    {"agent.state.thinking", "thinking"},
    {"agent.state.writing", "writing"},
    {"agent.state.tool", "running a tool"},
    {"agent.state.approval", "waiting for approval"},
    {"agent.state.stopped", "stopped"},
    {"agent.state.error", "error"},
    // @bodyshell:end
});

}  // namespace app::i18n
