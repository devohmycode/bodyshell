//! Appearance > Shortcuts: everything a key can run, with its key, which the person changes by pressing another one. A
//! key that already runs something is not taken in silence: the row says what it does and asks. The shortcuts are kept in
//! the user layer (`custom::keys`) through its change engine, so each change is in its history and can be undone.

use gpui_kit::assets::IconName as L;
use gpui_kit::component::{Icon, h_flex, v_flex};
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::*;

use super::appearance::Tab;
use crate::app::{Page, Shell, act};
use crate::controls::{self, ButtonKind, Tone};
use crate::custom::keys::{self, Action, Chord};
use crate::custom::{self, changes};
use crate::i18n::{tr, tr_key, tr_with};
use crate::theme::Palette;

/// The state of the tab.
#[derive(Default)]
pub struct ShortcutsState {
    recording: Option<Recording>,
    /// Why the last change could not be written.
    error: Option<String>,
}

/// The actions whose key is being chosen, and what came of the last key pressed.
struct Recording {
    actions: Vec<Action>,
    answer: Option<Answer>,
}

enum Answer {
    /// The key runs these actions already.
    Taken(Chord, Vec<Action>),
    /// The key cannot be a shortcut: a title and why.
    Refused(String, String),
}

impl ShortcutsState {
    /// Leaves the recording, if there is one: the page or the tab changes.
    pub fn stop(&mut self) {
        self.recording = None;
        self.error = None;
    }
}

/// A shortcut as the person reads it: `Ctrl + Shift + K`.
pub fn label(chord: &Chord) -> String {
    let part = |part: &str| match part {
        "ctrl" => "Ctrl".to_string(),
        "alt" => "Alt".to_string(),
        "shift" => tr("Shift").to_string(),
        "cmd" => if cfg!(target_os = "macos") { "Cmd" } else { "Win" }.to_string(),
        "left" => "←".to_string(),
        "right" => "→".to_string(),
        "up" => "↑".to_string(),
        "down" => "↓".to_string(),
        "home" => tr("Home key").to_string(),
        "end" => tr("End").to_string(),
        "pageup" => tr("Page Up").to_string(),
        "pagedown" => tr("Page Down").to_string(),
        "space" => tr("Space").to_string(),
        "backspace" => tr("Backspace").to_string(),
        "delete" => tr("Del").to_string(),
        "insert" => tr("Ins").to_string(),
        "enter" => tr("Enter").to_string(),
        "tab" => "Tab".to_string(),
        "escape" => tr("Escape").to_string(),
        "plus" => "+".to_string(),
        // (a letter with an accent stays as it is on its key)
        other => other.to_ascii_uppercase(),
    };
    chord.0.split('+').map(part).collect::<Vec<_>>().join(" + ")
}

/// What an action of the app itself does, in a few English words, as the code writes them.
pub fn title_en(action: Action) -> Option<&'static str> {
    Some(match action {
        Action::Palette => tr_key("Open or close the command palette"),
        Action::TogglePane => tr_key("Fold or open the navigation pane"),
        Action::ToggleTheme => tr_key("Switch between the light and the dark theme"),
        Action::Undo => tr_key("Undo the last customization"),
        Action::Reload => tr_key("Read the customizations again"),
        Action::Page(_) | Action::Entry(_) => return None,
        // @bodyshell:if agents
        Action::Plugin(_) => return None,
        // @bodyshell:end
    })
}

/// What an action does, in a few words.
pub fn title(action: Action) -> String {
    match action {
        Action::Page(page) => page.title().to_string(),
        Action::Entry(n) => tr_with("Entry {n} of the navigation pane", &[("n", &n)]),
        // @bodyshell:if agents
        Action::Plugin(key) => crate::custom::plugins::command(key).map_or_else(|| key.to_string(), |c| crate::i18n::localized(c.title_en, c.title_fr)),
        // @bodyshell:end
        _ => title_en(action).map(tr).unwrap_or_default().to_string(),
    }
}

pub fn icon(actions: &[Action]) -> L {
    match actions {
        [Action::Page(page)] => page.icon(),
        [Action::Palette] => L::Search,
        [Action::Entry(_)] | [Action::TogglePane] => L::PanelLeftOpen,
        [Action::ToggleTheme] => L::SunMoon,
        [Action::Undo] => L::Undo2,
        [Action::Reload] => L::RotateCcw,
        // @bodyshell:if agents
        [Action::Plugin(_)] => L::Puzzle,
        // @bodyshell:end
        _ => L::Sparkles,
    }
}

fn titles(actions: &[Action]) -> String {
    actions.iter().map(|a| title(*a)).collect::<Vec<_>>().join(", ")
}

/// Takes a key pressed while a shortcut is being chosen. False when it is not for it: the key goes on as usual.
pub fn capture(shell: &mut Shell, k: &Keystroke, cx: &mut Context<Shell>) -> bool {
    if shell.page != Page::Appearance || shell.look_tab != Tab::Shortcuts || controls::covered(cx) {
        return false;
    }
    let Some(recording) = &mut shell.shortcuts.recording else { return false };
    let bare = !(k.modifiers.control || k.modifiers.alt || k.modifiers.platform);
    match k.key.as_str() {
        // (a modifier pressed and released alone)
        "shift" | "control" | "alt" | "platform" | "function" => return false,
        "escape" if bare => {
            shell.shortcuts.stop();
            cx.notify();
            return true;
        }
        // (they still reach the buttons)
        "enter" | "space" | "tab" if bare => return false,
        _ => {}
    }
    let chord = Chord::of_keystroke(&keys::pressed(k));
    let actions = recording.actions.clone();
    if let Some(why) = refusal(&chord, k) {
        recording.answer = Some(Answer::Refused(tr_with("{keys} cannot be used", &[("keys", &label(&chord))]), why));
    } else {
        match custom::current().keys.find(&chord) {
            Some(own) if own == actions => shell.shortcuts.stop(),
            Some(other) => recording.answer = Some(Answer::Taken(chord, other.to_vec())),
            None => assign(shell, &actions, Some(&chord), cx),
        }
    }
    cx.notify();
    true
}

/// Why a key pressed cannot be a shortcut, if it cannot.
fn refusal(chord: &Chord, k: &Keystroke) -> Option<String> {
    if let Some(does) = keys::used(chord) {
        return Some(tr_with("It always does this: “{action}”.", &[("action", &tr(does))]));
    }
    if keys::types_a_sign(k) {
        return Some(tr_with("It types “{character}” on this keyboard.", &[("character", &k.key_char.as_deref().unwrap_or_default())]));
    }
    if !(k.modifiers.control || k.modifiers.alt || k.modifiers.platform || keys::is_function_key(&k.key)) {
        return Some(tr("Add Ctrl or Alt, or choose a function key.").to_string());
    }
    keys::parse_chord(&chord.0).err().map(|_| tr("This key is not one a shortcut can have.").to_string())
}

/// Starts to choose a key for some actions.
fn record(shell: &mut Shell, actions: Vec<Action>, answer: Option<Answer>, cx: &mut Context<Shell>) {
    shell.shortcuts.stop();
    shell.shortcuts.recording = Some(Recording { actions, answer });
    cx.notify();
}

/// Gives an action back the key it has at first, or asks when that key runs something else now.
fn restore(shell: &mut Shell, action: Action, cx: &mut Context<Shell>) {
    let Some(chord) = action.default_key(&keys::asked()) else { return };
    match custom::current().keys.find(&chord) {
        Some(other) if other != [action] => record(shell, vec![action], Some(Answer::Taken(chord, other.to_vec())), cx),
        _ => assign(shell, &[action], Some(&chord), cx),
    }
}

/// Writes the shortcut of some actions (none: they have none left), which the person can undo in the history.
fn assign(shell: &mut Shell, actions: &[Action], to: Option<&Chord>, cx: &mut Context<Shell>) {
    let shown = to.map_or_else(|| tr("None").to_string(), label);
    let summary = tr_with("Shortcut of “{action}”: {keys}", &[("action", &titles(actions)), ("keys", &shown)]);
    let written = (|| {
        let base = custom::base().ok_or_else(|| tr("The settings folder cannot be found.").to_string())?;
        // (a file that is there and cannot be read is not written over)
        let src = custom::try_read_text(&base, custom::KEYBINDINGS).map_err(|e| e.to_string())?;
        let text = keys::rebind(src.as_deref(), actions, to, &keys::asked()).map_err(|issue| issue.to_string())?;
        let edits = vec![changes::Edit { path: custom::KEYBINDINGS.into(), after: Some(text) }];
        let set = changes::ChangeSet { tool: "shortcuts".into(), summary, author: changes::Author::Person, edits };
        changes::apply(&base, set).map_err(|issues| issues.iter().map(|i| i.to_string()).collect::<Vec<_>>().join("\n"))
    })();
    shell.shortcuts.stop();
    shell.shortcuts.error = written.err();
    shell.sync_layer(cx);
}

/// A row: what the actions do, their keys, and the buttons that change them. Under it, what is asked while a key is
/// being chosen.
fn row(shell: &Shell, p: &Palette, at: usize, actions: Vec<Action>, desc: Option<String>, locked: bool, cx: &mut Context<Shell>) -> AnyElement {
    let bound = custom::current().keys.keys_of(&actions);
    let recording = shell.shortcuts.recording.as_ref().filter(|r| r.actions == actions);
    let mut control = h_flex().gap_2().items_center().flex_wrap();
    if recording.is_some() {
        control = control.child(controls::badge(p, tr("Press the new keys…")));
    } else if bound.is_empty() {
        control = control.child(div().text_sm().text_color(p.text_secondary).child(tr("None")));
    } else {
        control = control.children(bound.iter().map(|c| controls::chip(p, label(c))));
    }
    if !locked {
        let first = match actions[..] {
            [action] => action.default_key(&keys::asked()).filter(|key| bound != [key.clone()]).map(|_| action),
            _ => None,
        };
        let idle = recording.is_none();
        let (change, clear) = (actions.clone(), actions.clone());
        control = control
            // (the same button, so the keyboard's focus stays on it)
            .child(controls::button(
                ("shortcut-change", at),
                p,
                if idle { tr("Change") } else { tr("Cancel") },
                act(cx, move |this, cx| {
                    if idle {
                        record(this, change.clone(), None, cx);
                    } else {
                        this.shortcuts.stop();
                        cx.notify();
                    }
                }),
            ))
            .when_some(first, |d, action| {
                d.child(controls::icon_button(("shortcut-restore", at), p, L::RotateCcw, tr("Back to the default shortcut"), act(cx, move |this, cx| restore(this, action, cx))))
            })
            .when(!bound.is_empty(), |d| {
                d.child(controls::icon_button(("shortcut-clear", at), p, L::X, tr("Remove the shortcut"), act(cx, move |this, cx| assign(this, &clear, None, cx))))
            });
    }
    let answer = recording.and_then(|r| r.answer.as_ref()).map(|answer| {
        let note = match answer {
            Answer::Refused(title, why) => controls::alert(p, Tone::Warning, title.clone(), why.clone(), None),
            Answer::Taken(chord, other) => {
                let (chord, actions) = (chord.clone(), actions.clone());
                controls::alert(
                    p,
                    Tone::Warning,
                    tr_with("{keys} is already assigned", &[("keys", &label(&chord))]),
                    tr_with("It is the shortcut of “{action}”, which will lose it if you replace it.", &[("action", &titles(other))]),
                    Some(controls::button_of(
                        ("shortcut-replace", at),
                        p,
                        ButtonKind::Primary,
                        None,
                        tr("Replace"),
                        act(cx, move |this, cx| assign(this, &actions, Some(&chord), cx)),
                    )),
                )
            }
        };
        div().pl(px(50.)).pr_4().pb_3().child(note)
    });
    // (in the margin that `sub` leaves for it)
    let picture = div().absolute().left_4().top(px(16.)).child(Icon::new(icon(&actions)).size(px(16.)).text_color(p.text_secondary));
    v_flex()
        .id(("shortcut", at))
        .role(Role::Group)
        // (its buttons have the same names on every row)
        .aria_label(titles(&actions))
        .w_full()
        .child(div().relative().child(picture).child(controls::sub(p, &titles(&actions), desc.as_deref(), control.into_any_element())))
        .children(answer)
        .into_any_element()
}

/// The cards of the tab.
pub fn tab(shell: &mut Shell, p: &Palette, cx: &mut Context<Shell>) -> Vec<AnyElement> {
    let layer = custom::current();
    // (in the safe mode the person's shortcuts are not read: changing them here would show nothing)
    let locked = custom::safe_mode();
    // the lists of several actions, which only a file or an agent makes
    let mut series: Vec<Vec<Action>> = Vec::new();
    for binding in layer.keys.bindings.iter().filter(|b| b.actions.len() > 1) {
        if !series.contains(&binding.actions) {
            series.push(binding.actions.clone());
        }
    }
    let each = |actions: &mut dyn Iterator<Item = Action>| actions.map(|a| vec![a]).collect::<Vec<_>>();
    let pages = Page::ALL.iter().copied();
    // @bodyshell:if agents
    let pages = pages.chain(Page::plugin_pages());
    // @bodyshell:end
    let groups = vec![
        (tr("Application"), each(&mut Action::OWN.into_iter())),
        (tr("Navigation pane"), each(&mut (1..=9).map(Action::Entry))),
        (tr("Open a page"), each(&mut pages.map(Action::Page))),
        // @bodyshell:if agents
        (tr("Commands of the plugins"), each(&mut custom::plugins::commands().iter().map(|c| Action::Plugin(c.key)))),
        // @bodyshell:end
        (tr("Several actions at once"), series),
    ];
    let mut els = Vec::new();
    if locked {
        els.push(controls::info_bar(p, L::Info, tr("The safe mode is on: your own shortcuts are off, and cannot be changed here until you turn the customizations back on."), false));
    }
    if let Some(error) = &shell.shortcuts.error {
        els.push(controls::alert(p, Tone::Danger, tr("The shortcut could not be changed"), error.clone(), None));
    }
    let pages = layer.layout.pages();
    let mut at = 0;
    for (name, rows) in groups {
        if rows.is_empty() {
            continue;
        }
        els.push(controls::section(p, name));
        let mut card = controls::shell(p).py_1();
        for actions in rows {
            // (the entries of the pane move with it: what the key opens now)
            let desc = match actions[..] {
                [Action::Entry(n)] => Some(match pages.get(usize::from(n) - 1) {
                    Some(page) => tr_with("Now: {page}", &[("page", &page.title())]),
                    None => tr("The pane has no such entry now").to_string(),
                }),
                _ => None,
            };
            card = card.child(row(shell, p, at, actions, desc, locked, cx));
            at += 1;
        }
        els.push(card.into_any_element());
    }
    els
}

#[cfg(test)]
mod tests {
    use super::{Chord, label};

    #[test]
    fn a_shortcut_is_written_for_the_person() {
        let of = |chord: &str| label(&Chord(chord.into()));
        assert_eq!(of("ctrl+k"), "Ctrl + K");
        assert_eq!(of("ctrl+alt+f5"), "Ctrl + Alt + F5");
        assert_eq!((of("ctrl+ù"), of("ctrl+plus")), ("Ctrl + ù".into(), "Ctrl + +".into()));
    }
}
