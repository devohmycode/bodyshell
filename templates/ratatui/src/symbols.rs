//! The characters the interface draws with: Unicode by default, ASCII for terminals without it (the app chooses, from
//! a setting, an environment variable or a locale that is not UTF-8: see `terminal::Env`).
//!
//! A few of them belong to the agent components: each sits in a block of its own, as the component that draws it.

use ratatui::symbols::border;

/// One set of drawing characters.
#[derive(Debug)]
pub struct Symbols {
    /// Boxes: panes, cards, dialogs.
    pub border: border::Set<'static>,
    /// Horizontal rules.
    pub rule: &'static str,
    /// The current page in the pane, the selected row of a list.
    pub pointer: &'static str,
    pub radio_on: &'static str,
    pub radio_off: &'static str,
    pub check_on: &'static str,
    pub check_off: &'static str,
    pub ellipsis: &'static str,
    /// The arrow of a dropdown list.
    pub dropdown: &'static str,
    /// Between the app's name and the page, in the header.
    pub chevron: &'static str,
    /// Between the values of the header's state.
    pub dot: &'static str,
    /// Between two dimensions (`60 × 20`).
    pub times: &'static str,
    /// Between the tabs of a tab bar.
    pub divider: &'static str,
    /// The filled and the empty part of a progress bar.
    pub bar_full: &'static str,
    pub bar_empty: &'static str,
    /// The thumb of a scroll bar.
    pub thumb: &'static str,
    /// The frames of a spinner, one every tenth of a second.
    pub spinner: &'static [&'static str],
    /// The arrow keys, as the status bar and the hints name them.
    pub up_down: &'static str,
    pub left_right: &'static str,
    // @bodyshell:if component:plan
    /// The state of a task or a tool call: waiting, running, done, failed, cancelled.
    pub states: [&'static str; 5],
    // @bodyshell:end
    // @bodyshell:if component:code-block
    /// The end of a text still arriving.
    pub caret: &'static str,
    // @bodyshell:end
    // @bodyshell:if component:conversation
    /// Something new below, in the conversation.
    pub below: &'static str,
    // @bodyshell:end
}

pub const UNICODE: Symbols = Symbols {
    border: border::PLAIN,
    rule: "─",
    pointer: "▸",
    radio_on: "(•)",
    radio_off: "( )",
    check_on: "[✓]",
    check_off: "[ ]",
    ellipsis: "…",
    dropdown: "▾",
    chevron: "›",
    dot: "·",
    times: "×",
    divider: "│",
    bar_full: "█",
    bar_empty: "░",
    thumb: "█",
    spinner: &["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"],
    up_down: "↑↓",
    left_right: "←→",
    // @bodyshell:if component:plan
    states: ["○", "●", "✓", "✗", "–"],
    // @bodyshell:end
    // @bodyshell:if component:code-block
    caret: "▍",
    // @bodyshell:end
    // @bodyshell:if component:conversation
    below: "↓",
    // @bodyshell:end
};

pub const ASCII: Symbols = Symbols {
    border: border::Set {
        top_left: "+",
        top_right: "+",
        bottom_left: "+",
        bottom_right: "+",
        vertical_left: "|",
        vertical_right: "|",
        horizontal_top: "-",
        horizontal_bottom: "-",
    },
    rule: "-",
    pointer: ">",
    radio_on: "(*)",
    radio_off: "( )",
    check_on: "[x]",
    check_off: "[ ]",
    ellipsis: "...",
    dropdown: "v",
    chevron: ">",
    dot: "-",
    times: "x",
    divider: "|",
    bar_full: "#",
    bar_empty: "-",
    thumb: "#",
    spinner: &["|", "/", "-", "\\"],
    up_down: "Up/Down",
    left_right: "Left/Right",
    // @bodyshell:if component:plan
    states: ["o", "*", "+", "x", "-"],
    // @bodyshell:end
    // @bodyshell:if component:code-block
    caret: "_",
    // @bodyshell:end
    // @bodyshell:if component:conversation
    below: "v",
    // @bodyshell:end
};

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_ascii_set_holds_only_ascii() {
        let b = ASCII.border;
        let all = [
            b.top_left,
            b.top_right,
            b.bottom_left,
            b.bottom_right,
            b.vertical_left,
            b.vertical_right,
            b.horizontal_top,
            b.horizontal_bottom,
            ASCII.rule,
            ASCII.pointer,
            ASCII.radio_on,
            ASCII.radio_off,
            ASCII.check_on,
            ASCII.check_off,
            ASCII.ellipsis,
            ASCII.dropdown,
            ASCII.chevron,
            ASCII.dot,
            ASCII.times,
            ASCII.divider,
            ASCII.bar_full,
            ASCII.bar_empty,
            ASCII.thumb,
            ASCII.up_down,
            ASCII.left_right,
            // @bodyshell:if component:plan
            ASCII.states[0],
            ASCII.states[1],
            ASCII.states[2],
            ASCII.states[3],
            ASCII.states[4],
            // @bodyshell:end
            // @bodyshell:if component:code-block
            ASCII.caret,
            // @bodyshell:end
            // @bodyshell:if component:conversation
            ASCII.below,
            // @bodyshell:end
        ];
        for s in all.iter().chain(ASCII.spinner) {
            assert!(s.is_ascii(), "{s:?} is not ASCII");
        }
    }
}
