//! Keyboard shortcuts: `keybindings.json`.
//!
//! ```json
//! { "bindings": [
//!     { "key": "ctrl+1", "action": "page.chat" },
//!     { "key": "ctrl+alt+t", "action": ["theme.toggle", "page.appearance"] }
//! ] }
//! ```
//!
//! A key is its modifiers (`ctrl`, `alt`, `shift`, `cmd`) and one key, joined by `+`: a letter, a digit, a named key
//! (`f1`…`f24`, `left`, `space`, `plus` …) or the sign the key types (`,`, `ù`, `$` …). It needs `ctrl`, `alt` or `cmd`,
//! unless it is a function key, so that typing is never taken. A digit is its key in the row above the letters, whatever
//! the keyboard types with it ([`pressed`]).
//! The keys the app or text fields already use are kept for them ([`RESERVED`]). An action is a name of [`ACTIONS`], or
//! a list of them, run in order.
//!
//! A key does what the file says; else what a plugin that runs asks of it; else the app's own shortcut ([`DEFAULTS`]).
//! The action `none` only frees the key. Appearance > Shortcuts writes the file through [`rebind`].

use serde_json::{Value, json};

use super::Issue;
use crate::app::Page;
use crate::i18n::tr_key;

/// The actions a key may run, with what they do (`page.<id>` stands for each page).
pub const ACTIONS: &[(&str, &str)] = &[
    ("page.<id>", "Shows a page (its id as in layout.json: page.home, page.about …)"),
    // @bodyshell:if agents
    ("plugin:<plugin>/<command>", "Runs a command of an installed plugin that is on (its panels are pages: page.plugin:<plugin>/<panel>)"),
    // @bodyshell:end
    ("palette.toggle", "Opens or closes the command palette, which finds a page or an action"),
    ("pane.toggle", "Folds or opens the navigation pane"),
    ("pane.entry-<n>", "Shows the page of an entry of the navigation pane, from 1 to 9, in the pane's order"),
    ("theme.toggle", "Switches between the light and the dark theme"),
    ("history.undo", "Undoes the last change of the user layer that is not undone yet"),
    ("layer.reload", "Reads the user layer's files again"),
    ("none", "Does nothing, alone: frees a key that has a shortcut without this file"),
];

/// Keys kept for the app and for text fields, each with what it does.
pub const RESERVED: [(&str, &str); 13] = [
    ("escape", tr_key("Close what is open")),
    ("enter", tr_key("Confirm")),
    ("tab", tr_key("Go to the next control")),
    ("shift+tab", tr_key("Go to the previous control")),
    ("ctrl+s", tr_key("Save")),
    ("ctrl+a", tr_key("Select all")),
    ("ctrl+c", tr_key("Copy")),
    ("ctrl+v", tr_key("Paste")),
    ("ctrl+x", tr_key("Cut")),
    ("ctrl+z", tr_key("Undo")),
    ("ctrl+y", tr_key("Redo")),
    ("ctrl+shift+z", tr_key("Redo")),
    ("alt+f4", tr_key("Close the window")),
];

/// Keys that a text field, a list, a page or the window takes first, with what they do there. A file may bind them;
/// Appearance does not offer them, since the shortcut would work or not with where the keyboard is.
pub const TAKEN: &[(&str, &str)] = &[
    ("ctrl+enter", tr_key("Confirm")),
    ("ctrl+left", tr_key("Move by a word in a text")),
    ("ctrl+right", tr_key("Move by a word in a text")),
    ("ctrl+shift+left", tr_key("Select a word in a text")),
    ("ctrl+shift+right", tr_key("Select a word in a text")),
    ("alt+shift+left", tr_key("Select a word in a text")),
    ("alt+shift+right", tr_key("Select a word in a text")),
    ("ctrl+backspace", tr_key("Delete a word of a text")),
    ("ctrl+delete", tr_key("Delete a word of a text")),
    ("ctrl+home", tr_key("Go to one end of a text")),
    ("ctrl+end", tr_key("Go to one end of a text")),
    ("ctrl+shift+home", tr_key("Select up to one end of a text")),
    ("ctrl+shift+end", tr_key("Select up to one end of a text")),
    ("ctrl+alt+up", tr_key("Write on several lines of a text at once")),
    ("ctrl+alt+down", tr_key("Write on several lines of a text at once")),
    ("ctrl+[", tr_key("Move the lines of a text sideways")),
    ("ctrl+]", tr_key("Move the lines of a text sideways")),
    ("shift+f10", tr_key("Open the context menu")),
    ("alt+space", tr_key("Open the window's menu")),
    // @bodyshell:if agents
    // (on the Conversation page)
    ("ctrl+shift+y", tr_key("Replay offline session")),
    // @bodyshell:end
];

/// The app's own shortcuts, until the layer says otherwise (`cmd` stands for `ctrl` too: Command, on macOS).
pub static DEFAULTS: [(&str, Action); 11] = [
    ("ctrl+k", Action::Palette),
    ("ctrl+b", Action::TogglePane),
    ("ctrl+1", Action::Entry(1)),
    ("ctrl+2", Action::Entry(2)),
    ("ctrl+3", Action::Entry(3)),
    ("ctrl+4", Action::Entry(4)),
    ("ctrl+5", Action::Entry(5)),
    ("ctrl+6", Action::Entry(6)),
    ("ctrl+7", Action::Entry(7)),
    ("ctrl+8", Action::Entry(8)),
    ("ctrl+9", Action::Entry(9)),
];

/// An action of a binding.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Action {
    Page(Page),
    /// An entry of the navigation pane, counted from 1.
    Entry(u8),
    /// Opens or closes the command palette (`crate::command_palette`).
    Palette,
    TogglePane,
    ToggleTheme,
    Undo,
    Reload,
    // @bodyshell:if agents
    /// A plugin's command, by its key (`plugin:<plugin>/<command>`).
    Plugin(&'static str),
    // @bodyshell:end
}

impl Action {
    /// What the app does by itself, besides showing a page: the shortcuts and the command palette list them.
    pub const OWN: [Action; 5] = [Action::Palette, Action::TogglePane, Action::ToggleTheme, Action::Undo, Action::Reload];

    pub fn parse(name: &str) -> Option<Action> {
        // @bodyshell:if agents
        if name.starts_with("plugin:") {
            return super::plugins::command(name).map(|c| Action::Plugin(c.key));
        }
        // @bodyshell:end
        Self::parse_builtin(name)
    }

    /// The app's own actions only (what a plugin's command may run), its plugins' panels among the pages.
    pub fn parse_builtin(name: &str) -> Option<Action> {
        if let Some(id) = name.strip_prefix("page.") {
            return Page::from_id(id).map(Action::Page);
        }
        if let Some(n) = name.strip_prefix("pane.entry-") {
            return n.parse().ok().filter(|n| (1..=9).contains(n)).map(Action::Entry);
        }
        Some(match name {
            "palette.toggle" => Action::Palette,
            "pane.toggle" => Action::TogglePane,
            "theme.toggle" => Action::ToggleTheme,
            "history.undo" => Action::Undo,
            "layer.reload" => Action::Reload,
            _ => return None,
        })
    }

    /// The action's name in the file, which [`Action::parse`] reads.
    pub fn name(self) -> String {
        match self {
            Action::Page(page) => format!("page.{}", page.id()),
            Action::Entry(n) => format!("pane.entry-{n}"),
            Action::Palette => "palette.toggle".into(),
            Action::TogglePane => "pane.toggle".into(),
            Action::ToggleTheme => "theme.toggle".into(),
            Action::Undo => "history.undo".into(),
            Action::Reload => "layer.reload".into(),
            // @bodyshell:if agents
            Action::Plugin(key) => key.into(),
            // @bodyshell:end
        }
    }

    /// The key the action has when the file says nothing: the app's own, or the one a plugin asks for it ([`asked`]).
    pub fn default_key(self, asked: &[(Action, Chord)]) -> Option<Chord> {
        let own = DEFAULTS.iter().find(|(_, a)| *a == self).map(|(k, _)| Chord((*k).into()));
        own.or_else(|| asked.iter().find(|(a, _)| *a == self).map(|(_, chord)| chord.clone()))
    }
}

/// A key with its modifiers, written as the layer writes it: `ctrl+alt+shift+cmd+key`, modifiers in that order.
#[derive(Clone, Debug, PartialEq, Eq, Hash)]
pub struct Chord(pub String);

impl Chord {
    /// A chord from its parts (the key's name as GPUI gives it, in lower case; `+`, which joins them, is `plus`).
    pub fn of(ctrl: bool, alt: bool, shift: bool, cmd: bool, key: &str) -> Chord {
        let mut s = String::new();
        for (on, name) in [(ctrl, "ctrl+"), (alt, "alt+"), (shift, "shift+"), (cmd, "cmd+")] {
            if on {
                s.push_str(name);
            }
        }
        s.push_str(&if key == "+" { "plus".into() } else { key.to_lowercase() });
        Chord(s)
    }

    /// The chord of a key pressed.
    pub fn of_keystroke(k: &gpui_kit::Keystroke) -> Chord {
        Chord::of(k.modifiers.control, k.modifiers.alt, k.modifiers.shift, k.modifiers.platform, &k.key)
    }

    /// The same with `ctrl` in the place of `cmd`, which stands for it on macOS.
    fn with_ctrl(&self) -> Chord {
        match self.0.split_once("cmd+") {
            Some((others, key)) if !others.starts_with("ctrl+") => Chord(format!("ctrl+{others}{key}")),
            _ => self.clone(),
        }
    }
}

/// Whether a key pressed types a sign with Ctrl and Alt (AltGr: `@`, `€` …): that is typing, not a shortcut.
pub fn types_a_sign(k: &gpui_kit::Keystroke) -> bool {
    k.modifiers.control && k.modifiers.alt && k.key_char.is_some()
}

/// The key pressed, as the shortcuts read it: the row of digits gives its digits whatever the keyboard's layout. GPUI
/// names these keys by what they type, `&` for the 1 of a French keyboard, `!` for Shift and the 1 of an American one.
pub fn pressed(k: &gpui_kit::Keystroke) -> gpui_kit::Keystroke {
    with_digit(k, crate::platform::digit_key_down())
}

/// The digit of a key, given the one of the row of digits that is down and whether Shift is. A key that types a sign with
/// AltGr keeps its name. Pure.
fn with_digit(k: &gpui_kit::Keystroke, down: Option<(u8, bool)>) -> gpui_kit::Keystroke {
    let mut k = k.clone();
    // (a letter pressed while a digit is still down stays itself)
    let letter = k.key.chars().count() != 1 || k.key.chars().all(|c| c.is_ascii_alphabetic());
    if let Some((digit, shift)) = down.filter(|_| !letter && !types_a_sign(&k)) {
        k.key = digit.to_string();
        k.modifiers.shift = shift;
    }
    k
}

/// Whether a key's name is one the layer accepts: a named key, or the one sign a key types.
fn known_key(key: &str) -> bool {
    let named = [
        "left", "right", "up", "down", "home", "end", "pageup", "pagedown", "space", "backspace", "delete", "insert", "escape", "enter", "tab", "plus",
    ];
    let function = key.strip_prefix('f').and_then(|n| n.parse::<u8>().ok()).is_some_and(|n| (1..=24).contains(&n));
    let single = key.chars().count() == 1 && key.chars().all(|c| !c.is_whitespace() && !c.is_control());
    function || single || named.contains(&key)
}

pub fn is_function_key(key: &str) -> bool {
    key.len() > 1 && key.strip_prefix('f').is_some_and(|n| n.chars().all(|c| c.is_ascii_digit()))
}

/// Reads a key as the layer writes it (`Ctrl+Shift+K` too).
pub fn parse_chord(s: &str) -> Result<Chord, String> {
    let s = s.trim().to_lowercase();
    // ("ctrl++" is ctrl and the "+" key)
    let s = s.strip_suffix("++").map(|mods| format!("{mods}+plus")).unwrap_or(s);
    let parts: Vec<&str> = s.split('+').map(str::trim).collect();
    let (key, mods) = parts.split_last().ok_or("an empty key")?;
    if key.is_empty() || mods.iter().any(|m| m.is_empty()) {
        return Err(format!("\"{s}\" is no key; write modifiers and a key joined by +, such as ctrl+shift+k"));
    }
    let (mut ctrl, mut alt, mut shift, mut cmd) = (false, false, false, false);
    for m in mods {
        let slot = match *m {
            "ctrl" | "control" => &mut ctrl,
            "alt" | "option" => &mut alt,
            "shift" => &mut shift,
            "cmd" | "super" | "win" | "meta" | "platform" => &mut cmd,
            other => return Err(format!("\"{other}\" is no modifier (ctrl, alt, shift, cmd)")),
        };
        if *slot {
            return Err(format!("\"{m}\" is given twice"));
        }
        *slot = true;
    }
    if !known_key(key) {
        return Err(format!("\"{key}\" is no key name (a…z, 0…9, f1…f24, left, right, up, down, home, end, pageup, pagedown, space, backspace, delete, insert, plus, or the one sign the key types, such as , ; ù or $)"));
    }
    if !(ctrl || alt || cmd || is_function_key(key)) {
        return Err("a shortcut needs ctrl, alt or cmd (or a function key), so that typing is never taken".into());
    }
    Ok(Chord::of(ctrl, alt, shift, cmd, key))
}

/// What a chord of a list does, in English (`cmd` stands for `ctrl` on macOS).
fn does(list: &'static [(&str, &str)], c: &Chord) -> Option<&'static str> {
    let as_ctrl = c.with_ctrl();
    list.iter().find(|(k, _)| *k == c.0 || *k == as_ctrl.0).map(|(_, does)| *does)
}

/// What a chord kept for the app or text fields does, in English; none when it is free.
pub fn reserved(c: &Chord) -> Option<&'static str> {
    does(&RESERVED, c)
}

/// The same, with the keys that a field, a list or the window takes first: what a key the person cannot choose does.
pub fn used(c: &Chord) -> Option<&'static str> {
    reserved(c).or_else(|| does(TAKEN, c))
}

/// The keys that the plugins that run ask for their commands, until the person chooses others: each action with its key
/// (none in an app without plugins).
pub fn asked() -> Vec<(Action, Chord)> {
    let asked = std::iter::empty();
    // @bodyshell:if agents
    let asked = asked.chain(super::plugins::commands().into_iter().filter_map(|c| Some((Action::Plugin(c.key), parse_chord(c.chord.as_deref()?).ok()?))));
    // @bodyshell:end
    asked.collect()
}

/// The app's own shortcut on a key.
fn own(c: &Chord) -> Option<&'static Action> {
    DEFAULTS.iter().find(|(k, _)| *k == c.0).map(|(_, a)| a)
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Binding {
    pub chord: Chord,
    /// Empty for `none`: the key is free.
    pub actions: Vec<Action>,
}

/// The layer's shortcuts, and those the plugins ask for.
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct Keymap {
    pub bindings: Vec<Binding>,
}

impl Keymap {
    fn bound(&self, chord: &Chord) -> Option<&Binding> {
        self.bindings.iter().find(|b| b.chord == *chord)
    }

    /// The actions of a key, if it has some: the layer's, else the app's own.
    pub fn find(&self, chord: &Chord) -> Option<&[Action]> {
        let as_ctrl = chord.with_ctrl();
        match self.bound(chord) {
            Some(b) => Some(b.actions.as_slice()).filter(|a| !a.is_empty()),
            // (the key of one of the app's own shortcuts, given to something else, is so with Command too)
            None if self.bound(&as_ctrl).is_some() => None,
            None => own(&as_ctrl).map(std::slice::from_ref),
        }
    }

    /// The keys that run exactly these actions, in the layer or by the app's own shortcuts.
    pub fn keys_of(&self, actions: &[Action]) -> Vec<Chord> {
        let own = DEFAULTS.iter().map(|(k, _)| Chord((*k).into())).filter(|c| self.bound(c).is_none());
        self.bindings.iter().map(|b| b.chord.clone()).chain(own).filter(|c| self.find(c) == Some(actions)).collect()
    }

    /// Adds the keys that plugins ask for ([`asked`]), after the layer's own: a key the file gives to something else, or
    /// frees, stays so (Appearance > Shortcuts shows it). One of the app's own shortcuts gives way, which is said, as when
    /// two plugins ask for the same key.
    pub fn add_asked(&mut self, asked: &[(Action, Chord)]) -> Vec<Issue> {
        let mut issues = Vec::new();
        let of_the_file = self.bindings.len();
        for (action, chord) in asked {
            let mut say = |what: &str| issues.push(Issue::warning(action.name(), format!("the key it asks for, {}, {what}", chord.0)));
            match self.bindings.iter().position(|b| b.chord == *chord) {
                Some(at) if at < of_the_file => continue,
                Some(_) => {
                    say("is already that of another plugin's command, which keeps it");
                    continue;
                }
                None if own(chord).is_some() => say("was one of the app's own shortcuts, which gives way"),
                None => {}
            }
            self.bindings.push(Binding { chord: chord.clone(), actions: vec![*action] });
        }
        issues
    }
}

/// A shortcut as the file writes it (without an action: `none`).
pub fn written(chord: &Chord, actions: &[Action]) -> Value {
    let action = match actions {
        [] => json!("none"),
        [one] => json!(one.name()),
        several => json!(several.iter().map(|a| a.name()).collect::<Vec<_>>()),
    };
    json!({ "key": chord.0, "action": action })
}

/// The text of `keybindings.json` once `actions` run on the key `to` and on no other (on none at all without one).
/// What `to` ran before is replaced; a key that the app or a plugin gives by itself is freed and never goes back to its
/// first action on its own (`asked`: those of the plugins). The rest of the file stays. Pure.
pub fn rebind(src: Option<&str>, actions: &[Action], to: Option<&Chord>, asked: &[(Action, Chord)]) -> Result<String, Issue> {
    let mut doc = match src.filter(|s| !s.trim().is_empty()) {
        Some(s) => super::parse_json(super::KEYBINDINGS, s)?,
        None => json!({}),
    };
    let mut now = parse(&doc.to_string()).0;
    now.add_asked(asked);
    let left: Vec<Chord> = now.keys_of(actions).into_iter().filter(|c| Some(c) != to).collect();
    let mut list = doc.get("bindings").and_then(|b| b.as_array()).cloned().unwrap_or_default();
    list.retain(|entry| {
        let chord = entry.get("key").and_then(|k| k.as_str()).and_then(|k| parse_chord(k).ok());
        chord.is_none_or(|c| Some(&c) != to && !left.contains(&c))
    });
    // (what a key runs when the file says nothing of it)
    let by_itself = |c: &Chord| asked.iter().find(|(_, key)| key == c).map(|(action, _)| *action).or_else(|| own(c).copied());
    list.extend(left.iter().filter(|c| by_itself(c).is_some()).map(|c| written(c, &[])));
    if let Some(to) = to.filter(|to| by_itself(to).as_slice() != actions) {
        list.push(written(to, actions));
    }
    doc["bindings"] = Value::Array(list);
    Ok(serde_json::to_string_pretty(&doc).unwrap_or_default() + "\n")
}

/// Reads `keybindings.json`. A binding with an error is left out; the others are kept.
pub fn parse(src: &str) -> (Keymap, Vec<Issue>) {
    const FILE: &str = super::KEYBINDINGS;
    let mut issues = Vec::new();
    let v = match super::parse_json(FILE, src) {
        Ok(v) => v,
        Err(e) => return (Keymap::default(), vec![e]),
    };
    let mut map = Keymap::default();
    let Some(list) = v.get("bindings") else {
        if v.as_object().is_some_and(|o| o.keys().any(|k| k != "$schema")) {
            issues.push(Issue::error(FILE, "the file holds {\"bindings\": [{\"key\": \"ctrl+1\", \"action\": \"page.home\"}, …]}"));
        }
        return (map, issues);
    };
    let Some(list) = list.as_array() else {
        return (map, vec![Issue::error(format!("{FILE}: bindings"), "a list of {\"key\", \"action\"}")]);
    };
    for (i, b) in list.iter().enumerate() {
        let at = format!("{FILE}: bindings[{i}]");
        let Some(key) = b.get("key").and_then(|k| k.as_str()) else {
            issues.push(Issue::error(at, "a binding needs a \"key\""));
            continue;
        };
        let at = format!("{at} ({key})");
        let chord = match parse_chord(key) {
            Ok(c) => c,
            Err(e) => {
                issues.push(Issue::error(at, e));
                continue;
            }
        };
        if let Some(does) = reserved(&chord) {
            issues.push(Issue::error(at, format!("this key is kept for the app or for text fields ({does})")));
            continue;
        }
        if map.bound(&chord).is_some() {
            issues.push(Issue::error(at, "this key is bound twice; the first binding is kept"));
            continue;
        }
        let names: Vec<&Value> = match b.get("action") {
            Some(Value::Array(a)) => a.iter().collect(),
            Some(one @ Value::String(_)) => vec![one],
            _ => {
                issues.push(Issue::error(at, "a binding needs an \"action\": a name, or a list of names"));
                continue;
            }
        };
        if names.is_empty() || names.len() > 10 {
            issues.push(Issue::error(at, "from 1 to 10 actions"));
            continue;
        }
        if names.len() == 1 && names[0] == "none" {
            map.bindings.push(Binding { chord, actions: Vec::new() });
            continue;
        }
        // @bodyshell:if agents
        // (what a plugin that is off or gone offers is no error: the binding works again when the plugin does)
        let of_a_plugin = |n: &str| n.starts_with("plugin:") || n.starts_with("page.plugin:");
        if let Some(name) = names.iter().filter_map(|n| n.as_str()).find(|n| of_a_plugin(n) && Action::parse(n).is_none()) {
            issues.push(Issue::warning(at, format!("\"{name}\" is no command or panel of a plugin that is on now; the binding is left out")));
            continue;
        }
        // @bodyshell:end
        let actions: Result<Vec<Action>, String> = names
            .iter()
            .map(|n| {
                n.as_str().and_then(Action::parse).ok_or_else(|| {
                    format!("{n} is no action (see ui_describe: page.<id>, palette.toggle, pane.toggle, pane.entry-<n>, theme.toggle, history.undo, layer.reload, plugin:<plugin>/<command>; none alone)")
                })
            })
            .collect();
        match actions {
            Ok(actions) => map.bindings.push(Binding { chord, actions }),
            Err(e) => issues.push(Issue::error(at, e)),
        }
    }
    (map, issues)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn chord(s: &str) -> Chord {
        parse_chord(s).unwrap()
    }

    #[test]
    fn keys_are_written_one_way() {
        assert_eq!(parse_chord("Shift+Ctrl+K").unwrap(), Chord("ctrl+shift+k".into()));
        assert_eq!(parse_chord("cmd+alt+1").unwrap(), Chord("alt+cmd+1".into()));
        assert_eq!(parse_chord("f5").unwrap(), Chord("f5".into()), "a function key alone");
        assert!(parse_chord("k").is_err(), "typing is never taken");
        assert!(parse_chord("shift+k").is_err());
        assert!(parse_chord("ctrl+hyper+k").is_err());
        assert!(parse_chord("ctrl+ctrl+k").is_err());
        assert!(parse_chord("ctrl+").is_err());
        assert!(parse_chord("ctrl+enterr").is_err());
    }

    #[test]
    fn a_key_is_named_by_the_sign_it_types_on_any_keyboard() {
        for key in ["ctrl+ù", "ctrl+$", "alt+*", "ctrl+!", "ctrl+:", "ctrl+<", "ctrl+²", "ctrl+^", "ctrl+;", "ctrl+ö"] {
            assert_eq!(chord(key), Chord(key.into()));
        }
        assert_eq!(chord("Ctrl+Ù"), chord("ctrl+ù"));
        // the sign that joins the parts has a name of its own
        assert_eq!(Chord::of(true, false, false, false, "+"), chord("ctrl+plus"));
        assert_eq!(chord("ctrl++"), chord("ctrl+plus"));
        assert!(parse_chord("ctrl+ + +").is_err());
        assert!(parse_chord("ctrl+éé").is_err());
    }

    #[test]
    fn bindings_run_actions_and_bad_ones_are_left_out() {
        let (map, issues) = parse(
            r#"{ "bindings": [
                { "key": "ctrl+1", "action": "page.about" },
                { "key": "ctrl+alt+t", "action": ["theme.toggle", "page.appearance"] },
                { "key": "ctrl+c", "action": "page.home" },
                { "key": "ctrl+1", "action": "page.home" },
                { "key": "ctrl+2", "action": "page.nowhere" },
                { "key": "alt+x" }
            ] }"#,
        );
        assert_eq!(map.bindings.len(), 2);
        assert_eq!(map.find(&Chord::of(true, false, false, false, "1")), Some(&[Action::Page(Page::About)][..]));
        assert_eq!(map.find(&Chord::of(true, true, false, false, "T")).map(|a| a.len()), Some(2));
        let says = |part: &str| issues.iter().any(|i| i.error && i.message.contains(part));
        assert!(says("kept for the app"), "{issues:?}");
        assert!(says("bound twice"), "{issues:?}");
        assert!(says("is no action"), "{issues:?}");
        assert!(says("needs an \"action\""), "{issues:?}");
        assert!(reserved(&chord("cmd+c")).is_some() && reserved(&chord("cmd+shift+z")).is_some(), "cmd stands for ctrl");
    }

    // @bodyshell:if agents
    #[test]
    fn a_binding_to_a_plugin_that_is_off_or_gone_is_left_out_without_an_error() {
        let (map, issues) = parse(
            r#"{ "bindings": [
                { "key": "ctrl+2", "action": "page.home" },
                { "key": "ctrl+3", "action": "plugin:not-installed/start" },
                { "key": "ctrl+4", "action": ["page.home", "page.plugin:not-installed/panel"] }
            ] }"#,
        );
        assert_eq!(map.bindings.len(), 1);
        assert_eq!(issues.len(), 2);
        assert!(issues.iter().all(|i| !i.error), "{issues:?}");
        assert!(issues[0].message.contains("not-installed/start") && issues[1].message.contains("not-installed/panel"), "{issues:?}");
    }
    // @bodyshell:end

    #[test]
    fn every_action_reads_back_by_its_name_and_no_own_key_is_taken() {
        for (key, action) in &DEFAULTS {
            assert_eq!(Action::parse(&action.name()), Some(*action));
            assert_eq!(action.default_key(&[]), Some(chord(key)));
            assert!(used(&chord(key)).is_none(), "{key}");
        }
        for action in Action::OWN.into_iter().chain([Action::Page(Page::About)]) {
            assert_eq!(Action::parse(&action.name()), Some(action));
        }
        assert_eq!(Action::ToggleTheme.default_key(&[]), None);
        assert_eq!((Action::parse("pane.entry-0"), Action::parse("pane.entry-10")), (None, None));
        for (key, _) in RESERVED.iter().chain(TAKEN) {
            assert!(used(&Chord((*key).into())).is_some(), "{key}");
        }
        assert!(reserved(&chord("ctrl+left")).is_none(), "a file may still bind it");
    }

    #[test]
    fn the_layer_comes_over_the_apps_own_keys() {
        let map = Keymap::default();
        assert_eq!(map.find(&chord("ctrl+b")), Some(&[Action::TogglePane][..]));
        assert_eq!(map.find(&chord("cmd+b")), Some(&[Action::TogglePane][..]), "Command, on macOS");
        let (map, issues) = parse(r#"{ "bindings": [{ "key": "ctrl+b", "action": "none" }, { "key": "ctrl+1", "action": "theme.toggle" }] }"#);
        assert!(issues.is_empty(), "{issues:?}");
        assert_eq!((map.find(&chord("ctrl+b")), map.find(&chord("cmd+b"))), (None, None));
        assert_eq!(map.find(&chord("ctrl+1")), Some(&[Action::ToggleTheme][..]));
        assert_eq!(map.find(&chord("ctrl+2")), Some(&[Action::Entry(2)][..]));
        assert!(map.keys_of(&[Action::TogglePane]).is_empty() && map.keys_of(&[Action::Entry(1)]).is_empty());
        assert!(!parse(r#"{ "bindings": [{ "key": "f5", "action": ["none", "theme.toggle"] }] }"#).1.is_empty(), "none stands alone");
    }

    #[test]
    fn a_shortcut_is_moved_taken_from_another_action_and_put_back() {
        let (pane, first) = ([Action::TogglePane], [Action::Entry(1)]);
        let read = |s: &str| {
            let (map, issues) = parse(s);
            assert!(issues.is_empty(), "{issues:?}");
            map
        };
        let rebind = |src: Option<&str>, actions: &[Action], to: Option<&str>| rebind(src, actions, to.map(chord).as_ref(), &[]).unwrap();
        // moved: its first key is free
        let file = rebind(None, &pane, Some("ctrl+p"));
        assert_eq!(read(&file).keys_of(&pane), [chord("ctrl+p")]);
        assert_eq!(read(&file).find(&chord("ctrl+b")), None);
        // on the key of another action, which loses it
        let file = rebind(Some(&file), &pane, Some("ctrl+1"));
        assert_eq!(read(&file).keys_of(&pane), [chord("ctrl+1")]);
        assert!(read(&file).keys_of(&first).is_empty());
        // put back: the other action does not take its key again by itself, but can be given it
        let file = rebind(Some(&file), &pane, Some("ctrl+b"));
        assert_eq!(read(&file).keys_of(&pane), [chord("ctrl+b")]);
        assert!(read(&file).keys_of(&first).is_empty());
        let file = rebind(Some(&file), &first, Some("ctrl+1"));
        assert_eq!(read(&file), Keymap::default(), "back to the app's own");
        // taken away
        let file = rebind(Some(&file), &pane, None);
        assert!(read(&file).keys_of(&pane).is_empty());
    }

    #[test]
    fn rebinding_keeps_the_rest_of_the_file() {
        let src = r#"{ "$schema": "x", "bindings": [
            { "key": "Ctrl+Alt+T", "action": ["theme.toggle", "page.about"] },
            { "key": "f5", "action": "layer.reload" },
            { "key": "f6", "action": "layer.reload" },
            { "key": "f9", "action": "plugin:turned-off/start" }
        ] }"#;
        let both = [Action::ToggleTheme, Action::Page(Page::About)];
        let file = rebind(Some(src), &[Action::Reload], Some(&chord("f7")), &[]).unwrap();
        let map = parse(&file).0;
        assert!(file.contains("$schema") && file.contains("plugin:turned-off/start"));
        assert_eq!(map.keys_of(&both), [chord("ctrl+alt+t")]);
        assert_eq!(map.keys_of(&[Action::Reload]), [chord("f7")], "one key in the place of all it had");
        let map = parse(&rebind(Some(&file), &both, Some(&chord("f8")), &[]).unwrap()).0;
        assert_eq!(map.keys_of(&both), [chord("f8")]);
        assert!(rebind(Some("{ not json"), &both, None, &[]).is_err(), "a file that cannot be read is not written over");
    }

    // @bodyshell:if agents
    #[test]
    fn a_plugins_key_is_its_commands_until_the_person_moves_it() {
        let start = Action::Plugin("plugin:pomodoro/start");
        let asked = [(start, chord("ctrl+alt+p"))];
        let map_of = |file: &str| {
            let mut map = parse(file).0;
            let issues = map.add_asked(&asked);
            (map, issues)
        };
        let (map, issues) = map_of("{}");
        assert!(issues.is_empty(), "{issues:?}");
        assert_eq!(map.keys_of(&[start]), [chord("ctrl+alt+p")]);
        assert_eq!(start.default_key(&asked), Some(chord("ctrl+alt+p")));
        // moved, and taken away: its first key is freed in the file (the command itself is unknown to these tests)
        let bindings = |file: &str| serde_json::from_str::<Value>(file).unwrap()["bindings"].clone();
        let file = rebind(None, &[start], Some(&chord("f8")), &asked).unwrap();
        assert_eq!(bindings(&file), json!([{ "key": "ctrl+alt+p", "action": "none" }, { "key": "f8", "action": "plugin:pomodoro/start" }]));
        let file = rebind(None, &[start], None, &asked).unwrap();
        assert!(map_of(&file).0.keys_of(&[start]).is_empty());
        // back to the key it asks for: the file says nothing of it any more
        assert_eq!(bindings(&rebind(Some(&file), &[start], Some(&chord("ctrl+alt+p")), &asked).unwrap()), json!([]));
        // given to an action of the app
        let file = rebind(None, &[Action::ToggleTheme], Some(&chord("ctrl+alt+p")), &asked).unwrap();
        let (map, issues) = map_of(&file);
        assert!(issues.is_empty(), "{issues:?}");
        assert_eq!(map.find(&chord("ctrl+alt+p")), Some(&[Action::ToggleTheme][..]));
        assert!(map.keys_of(&[start]).is_empty());
    }

    #[test]
    fn a_plugin_that_asks_for_a_key_in_use_is_said() {
        let asked = [(Action::Plugin("plugin:pomodoro/start"), chord("ctrl+b")), (Action::Plugin("plugin:other/start"), chord("ctrl+b"))];
        let mut map = Keymap::default();
        let issues = map.add_asked(&asked);
        assert_eq!(map.find(&chord("ctrl+b")), Some(&[Action::Plugin("plugin:pomodoro/start")][..]));
        assert_eq!(issues.len(), 2);
        assert!(issues[0].message.contains("gives way") && issues[1].message.contains("another plugin"), "{issues:?}");
    }
    // @bodyshell:end

    #[test]
    fn a_key_pressed_reads_as_the_layer_writes_it() {
        let pressed = gpui_kit::Keystroke::parse("ctrl-shift-k").unwrap();
        assert_eq!(Chord::of_keystroke(&pressed), parse_chord("ctrl+shift+k").unwrap());
        let pressed = gpui_kit::Keystroke::parse("alt-f5").unwrap();
        assert_eq!(Chord::of_keystroke(&pressed), parse_chord("alt+F5").unwrap());
    }

    #[test]
    fn the_row_of_digits_gives_its_digits_on_every_keyboard() {
        let key = |name: &str| gpui_kit::Keystroke { key: name.into(), modifiers: gpui_kit::Modifiers { control: true, ..Default::default() }, ..Default::default() };
        let chord = |name: &str, down| Chord::of_keystroke(&with_digit(&key(name), down));
        for name in ["&", "1"] {
            assert_eq!(chord(name, Some((1, false))), parse_chord("ctrl+1").unwrap());
        }
        assert_eq!(chord("é", Some((2, false))), parse_chord("ctrl+2").unwrap());
        assert_eq!(chord("!", Some((1, true))), parse_chord("ctrl+shift+1").unwrap());
        assert_eq!(chord("1", Some((1, true))), parse_chord("ctrl+shift+1").unwrap(), "Shift and the 1 of a French keyboard");
        assert_eq!(chord("k", Some((1, false))), parse_chord("ctrl+k").unwrap(), "a letter stays itself");
        assert_eq!(chord(";", None), parse_chord("ctrl+;").unwrap());
        assert_eq!(chord("1", None), parse_chord("ctrl+1").unwrap(), "the numeric keypad");
        // AltGr and the 0 of a French keyboard type "@"
        let mut at = key("à");
        at.modifiers.alt = true;
        at.key_char = Some("@".into());
        assert!(types_a_sign(&at) && !types_a_sign(&key("à")));
        assert_eq!(with_digit(&at, Some((0, false))).key, "à");
    }
}
