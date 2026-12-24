//! Keyboard shortcuts: `keybindings.json`.
//!
//! ```json
//! { "bindings": [
//!     { "key": "ctrl+1", "action": "page.chat" },
//!     { "key": "ctrl+alt+t", "action": ["theme.toggle", "page.appearance"] }
//! ] }
//! ```
//!
//! A key is its modifiers (`ctrl`, `alt`, `shift`, `cmd`) and one key (`a`…`z`, `0`…`9`, `f1`…`f24`, `left`, `space`,
//! `,` …), joined by `+`. It needs `ctrl`, `alt` or `cmd`, unless it is a function key, so that typing is never taken.
//! A digit is its key in the row above the letters, whatever the keyboard types with it ([`pressed`]).
//! The keys the app or text fields already use are kept for them ([`RESERVED`]). An action is a name of [`ACTIONS`], or
//! a list of them, run in order.

use serde_json::Value;

use super::Issue;
use crate::app::Page;

/// The actions a key may run, with what they do (`page.<id>` stands for each page).
pub const ACTIONS: &[(&str, &str)] = &[
    ("page.<id>", "Shows a page (its id as in layout.json: page.home, page.about …)"),
    // @bodyshell:if agents
    ("plugin:<plugin>/<command>", "Runs a command of an installed plugin that is on (its panels are pages: page.plugin:<plugin>/<panel>)"),
    // @bodyshell:end
    ("pane.toggle", "Folds or opens the navigation pane"),
    ("theme.toggle", "Switches between the light and the dark theme"),
    ("history.undo", "Undoes the last change of the user layer that is not undone yet"),
    ("layer.reload", "Reads the user layer's files again"),
];

/// Keys kept for the app and for text fields.
pub const RESERVED: [&str; 14] =
    ["escape", "enter", "tab", "shift+tab", "ctrl+s", "ctrl+a", "ctrl+c", "ctrl+v", "ctrl+x", "ctrl+z", "ctrl+y", "ctrl+shift+z", "alt+f4", "f11"];

/// An action of a binding.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Action {
    Page(Page),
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
        Some(match name {
            "pane.toggle" => Action::TogglePane,
            "theme.toggle" => Action::ToggleTheme,
            "history.undo" => Action::Undo,
            "layer.reload" => Action::Reload,
            _ => return None,
        })
    }
}

/// A key with its modifiers, written as the layer writes it: `ctrl+alt+shift+cmd+key`, modifiers in that order.
#[derive(Clone, Debug, PartialEq, Eq, Hash)]
pub struct Chord(pub String);

impl Chord {
    /// A chord from its parts (the key's name as GPUI gives it, in lower case).
    pub fn of(ctrl: bool, alt: bool, shift: bool, cmd: bool, key: &str) -> Chord {
        let mut s = String::new();
        for (on, name) in [(ctrl, "ctrl+"), (alt, "alt+"), (shift, "shift+"), (cmd, "cmd+")] {
            if on {
                s.push_str(name);
            }
        }
        s.push_str(&key.to_lowercase());
        Chord(s)
    }

    /// The chord of a key pressed.
    pub fn of_keystroke(k: &gpui_kit::Keystroke) -> Chord {
        Chord::of(k.modifiers.control, k.modifiers.alt, k.modifiers.shift, k.modifiers.platform, &k.key)
    }
}

/// The key pressed, as the shortcuts read it: the row of digits gives its digits whatever the keyboard's layout. GPUI
/// names these keys by what they type, `&` for the 1 of a French keyboard, `!` for Shift and the 1 of an American one.
/// A key that types a sign with Ctrl and Alt (AltGr) keeps its name: that is typing.
pub fn pressed(event: &gpui_kit::KeyDownEvent) -> gpui_kit::Keystroke {
    if event.prefer_character_input { event.keystroke.clone() } else { with_digit(&event.keystroke, crate::platform::digit_key_down()) }
}

/// The digit of a key, given the one of the row of digits that is down and whether Shift is. Pure.
fn with_digit(k: &gpui_kit::Keystroke, down: Option<(u8, bool)>) -> gpui_kit::Keystroke {
    let mut k = k.clone();
    // (a letter pressed while a digit is still down stays itself)
    let types_a_sign = k.key.chars().count() == 1 && !k.key.chars().all(|c| c.is_ascii_alphabetic());
    if let Some((digit, shift)) = down.filter(|_| types_a_sign) {
        k.key = digit.to_string();
        k.modifiers.shift = shift;
    }
    k
}

/// Whether a key's name is one the layer accepts.
fn known_key(key: &str) -> bool {
    let named = [
        "left", "right", "up", "down", "home", "end", "pageup", "pagedown", "space", "backspace", "delete", "insert", "escape", "enter", "tab",
    ];
    let function = key.strip_prefix('f').and_then(|n| n.parse::<u8>().ok()).is_some_and(|n| (1..=24).contains(&n));
    let single = key.chars().count() == 1 && key.chars().all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || ",./;'[]-=`\\".contains(c));
    function || single || named.contains(&key)
}

fn is_function_key(key: &str) -> bool {
    key.len() > 1 && key.strip_prefix('f').is_some_and(|n| n.chars().all(|c| c.is_ascii_digit()))
}

/// Reads a key as the layer writes it (`Ctrl+Shift+K` too).
pub fn parse_chord(s: &str) -> Result<Chord, String> {
    let s = s.trim().to_lowercase();
    let parts: Vec<&str> = s.split('+').map(str::trim).collect();
    // ("ctrl++" is ctrl and the "+" key... which GPUI names "=" with shift; it is refused like an empty part)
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
        return Err(format!("\"{key}\" is no key name (a…z, 0…9, f1…f24, left, right, up, down, home, end, pageup, pagedown, space, backspace, delete, insert, or one of , . / ; ' [ ] - = ` \\)"));
    }
    if !(ctrl || alt || cmd || is_function_key(key)) {
        return Err("a shortcut needs ctrl, alt or cmd (or a function key), so that typing is never taken".into());
    }
    Ok(Chord::of(ctrl, alt, shift, cmd, key))
}

/// Whether a chord is kept for the app or text fields (`cmd` stands for `ctrl` on macOS).
pub fn reserved(c: &Chord) -> bool {
    let as_ctrl = c.0.replacen("cmd+", "ctrl+", 1);
    RESERVED.contains(&c.0.as_str()) || RESERVED.contains(&as_ctrl.as_str())
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Binding {
    pub chord: Chord,
    pub actions: Vec<Action>,
}

/// The layer's shortcuts.
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct Keymap {
    pub bindings: Vec<Binding>,
}

impl Keymap {
    /// The actions of a key pressed, if it has some.
    pub fn find(&self, chord: &Chord) -> Option<&[Action]> {
        self.bindings.iter().find(|b| b.chord == *chord).map(|b| b.actions.as_slice())
    }

    // @bodyshell:if agents
    /// Adds the keys the plugins that run give their commands, after the layer's own: a key the layer binds stays the
    /// layer's (said as a warning).
    pub fn add_plugin_keys(&mut self, commands: &[super::plugins::PluginCommand]) -> Vec<Issue> {
        let mut issues = Vec::new();
        for c in commands {
            let Some(chord) = c.chord.as_deref().and_then(|k| parse_chord(k).ok()) else { continue };
            if self.bindings.iter().any(|b| b.chord == chord) {
                issues.push(Issue::warning(format!("{}/{}", super::plugins::PLUGINS, c.plugin), format!("{} is bound in keybindings.json too: that binding wins over the command \"{}\"", chord.0, c.command)));
                continue;
            }
            self.bindings.push(Binding { chord, actions: vec![Action::Plugin(c.key)] });
        }
        issues
    }
    // @bodyshell:end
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
        if reserved(&chord) {
            issues.push(Issue::error(at, "this key is kept for the app or for text fields"));
            continue;
        }
        if map.bindings.iter().any(|b| b.chord == chord) {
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
        let actions: Result<Vec<Action>, String> =
            names.iter().map(|n| n.as_str().and_then(Action::parse).ok_or_else(|| format!("{n} is no action (see ui_describe: page.<id>, pane.toggle, theme.toggle, history.undo, layer.reload, plugin:<plugin>/<command>)"))).collect();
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
        assert!(reserved(&Chord("cmd+c".into())), "cmd stands for ctrl");
    }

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
        let event = gpui_kit::KeyDownEvent { keystroke: key("à"), is_held: false, prefer_character_input: true };
        assert_eq!(pressed(&event).key, "à");
    }
}
