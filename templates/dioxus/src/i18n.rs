//! The interface's languages: English, the default, and French.
//!
//! Every text the interface shows is written in English in the code and goes through [`tr`], or [`tr_with`] when it
//! holds values (`"Welcome to {name}"`, each `{name}` given beside it). A text kept in a `const` is marked with
//! [`tr_key`] where it is written and translated with [`tr`] where it is shown. `locales/fr.toml` gives the French of
//! each text, keyed by the English one; a text missing from it shows in English, and the tests list it. So one English
//! text has one translation wherever it shows: when the same English word needs two French words (the verb
//! "Archive" and the folder "Archives"), write two English texts.
//!
//! The language comes from the app ([`follow`]: here the setting Appearance > Language); without a source, English. A
//! component that shows a text reads the language through [`tr`], so it is drawn again when the language changes. To add a language: a variant in [`Lang`], its name in
//! [`Lang::ALL`] and its catalogue beside `fr.toml` in [`Lang::catalogue`] and [`table`].

use std::collections::HashMap;
use std::fmt::Display;
use std::sync::OnceLock;

use dioxus::prelude::*;
use serde::{Deserialize, Serialize};

/// A language of the interface.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Lang {
    #[default]
    En,
    Fr,
}

impl Lang {
    /// The languages offered, each named in itself.
    pub const ALL: [(Lang, &'static str); 2] = [(Lang::En, "English"), (Lang::Fr, "Français")];

    /// The name the settings file uses.
    pub fn key(self) -> &'static str {
        match self {
            Lang::En => "en",
            Lang::Fr => "fr",
        }
    }

    /// The language's catalogue: `English text = "translation"`, or none for English.
    fn catalogue(self) -> Option<&'static str> {
        match self {
            Lang::En => None,
            Lang::Fr => Some(include_str!("../locales/fr.toml")),
        }
    }
}

/// Where the language comes from: a function that reads it, set once by [`follow`].
static SOURCE: OnceLock<fn() -> Lang> = OnceLock::new();
/// The language of the interface, followed from its source: it changes, and redraws its readers, only when the
/// language itself changes.
static LANG: GlobalMemo<Lang> = Memo::global(|| SOURCE.get().map_or_else(Lang::default, |source| source()));
static FR: OnceLock<HashMap<&'static str, &'static str>> = OnceLock::new();

/// Gives the language its source, once and before the window opens: a function that reads it from a signal (the
/// settings, `|| SETTINGS.read().language`), so that the interface follows it. Without one, the interface is in English.
pub fn follow(source: fn() -> Lang) {
    let _ = SOURCE.set(source);
}

/// The language of the interface (the component being drawn follows it).
pub fn lang() -> Lang {
    *LANG.read()
}

/// Reads a catalogue into a table that lives as long as the app (a couple of hundred short texts, read once).
fn parse(text: &str) -> HashMap<&'static str, &'static str> {
    match text.parse::<toml::Table>() {
        Ok(table) => table
            .into_iter()
            .filter_map(|(k, v)| match v {
                toml::Value::String(s) => Some((&*Box::leak(k.into_boxed_str()), &*Box::leak(s.into_boxed_str()))),
                _ => None,
            })
            .collect(),
        Err(e) => {
            eprintln!("i18n: a catalogue cannot be read: {e}");
            HashMap::new()
        }
    }
}

fn table(lang: Lang) -> Option<&'static HashMap<&'static str, &'static str>> {
    match lang {
        Lang::En => None,
        Lang::Fr => Some(FR.get_or_init(|| parse(lang.catalogue().unwrap_or_default()))),
    }
}

/// The text in the language of the interface: the catalogue's, else `en` itself.
pub fn tr(en: &'static str) -> &'static str {
    table(lang()).and_then(|t| t.get(en).copied()).unwrap_or(en)
}

/// [`tr`], then each `{name}` of the text replaced by its value.
pub fn tr_with(en: &'static str, args: &[(&str, &dyn Display)]) -> String {
    fill(tr(en), args)
}

/// Each `{name}` of a text replaced by its value. Pure.
pub fn fill(text: &str, args: &[(&str, &dyn Display)]) -> String {
    let mut out = text.to_string();
    for (name, value) in args {
        out = out.replace(&format!("{{{name}}}"), &value.to_string());
    }
    out
}

/// Marks a text kept in a `const` for translation (the tests look for it); [`tr`] translates it where it is shown.
pub const fn tr_key(en: &'static str) -> &'static str {
    en
}

#[cfg(test)]
mod tests {
    use super::*;

    /// The texts of the code that go through `tr`, `tr_with` and `tr_key`, each with the file it is in.
    fn texts_of_the_code() -> Vec<(String, String)> {
        let mut found = Vec::new();
        let mut stack = vec![std::path::PathBuf::from(concat!(env!("CARGO_MANIFEST_DIR"), "/src"))];
        while let Some(dir) = stack.pop() {
            for entry in std::fs::read_dir(&dir).unwrap().flatten() {
                let path = entry.path();
                if path.is_dir() {
                    stack.push(path);
                } else if path.extension().is_some_and(|e| e == "rs") && !path.ends_with("i18n.rs") {
                    let text = std::fs::read_to_string(&path).unwrap();
                    found.extend(texts_in(&text).into_iter().map(|en| (en, path.display().to_string())));
                }
            }
        }
        found
    }

    /// The texts of a source file that go through `tr`, `tr_with` and `tr_key`.
    fn texts_in(text: &str) -> Vec<String> {
        let mut found = Vec::new();
        for (i, _) in text.match_indices('(') {
            let before = &text[..i];
            let call = ["tr", "tr_with", "tr_key"]
                .iter()
                .any(|name| before.ends_with(name) && !before[..before.len() - name.len()].ends_with(|c: char| c.is_alphanumeric() || c == '_'));
            if !call {
                continue;
            }
            let rest = text[i + 1..].trim_start();
            if let Some(literal) = rest.strip_prefix('"') {
                found.push(unescape(literal));
            }
        }
        found
    }

    /// A Rust string literal's text, up to its closing quote (the escapes the code uses).
    fn unescape(literal: &str) -> String {
        let mut out = String::new();
        let mut chars = literal.chars();
        while let Some(c) = chars.next() {
            match c {
                '"' => break,
                '\\' => match chars.next() {
                    Some('n') => out.push('\n'),
                    Some('t') => out.push('\t'),
                    Some('u') => {
                        let code: String = chars.by_ref().skip(1).take_while(|c| *c != '}').collect();
                        out.push(char::from_u32(u32::from_str_radix(&code, 16).unwrap()).unwrap());
                    }
                    Some(other) => out.push(other),
                    None => break,
                },
                c => out.push(c),
            }
        }
        out
    }

    fn names_in(text: &str) -> Vec<String> {
        let mut names: Vec<String> = text.split('{').skip(1).filter_map(|s| s.split_once('}').map(|(n, _)| n.to_string())).collect();
        names.sort();
        names
    }

    #[test]
    fn every_text_of_the_interface_has_its_french() {
        let fr = parse(Lang::Fr.catalogue().unwrap());
        let missing: Vec<String> = texts_of_the_code().into_iter().filter(|(en, _)| !fr.contains_key(en.as_str())).map(|(en, file)| format!("{file}: {en:?}")).collect();
        assert!(missing.is_empty(), "texts with no French in locales/fr.toml:\n{}", missing.join("\n"));
    }

    #[test]
    fn the_french_catalogue_holds_only_texts_of_the_code_with_the_same_values() {
        let fr = parse(Lang::Fr.catalogue().unwrap());
        let code: std::collections::HashSet<String> = texts_of_the_code().into_iter().map(|(en, _)| en).collect();
        let unused: Vec<&&str> = fr.keys().filter(|k| !code.contains(**k)).collect();
        assert!(unused.is_empty(), "texts of locales/fr.toml that the code no longer has: {unused:?}");
        for (en, translation) in &fr {
            assert_eq!(names_in(en), names_in(translation), "the values of {en:?} and of its French differ");
            assert!(!translation.trim().is_empty(), "the French of {en:?} is empty");
        }
    }

    #[test]
    fn the_scan_finds_the_texts_to_translate() {
        // (a guard for the two tests above: a scan that finds nothing would pass them both)
        let code = "tr(\"Save\") tr_with(\"{n} files\", &[]) tr_key( \"Say \\\"hi\\\"\") str(\"no\") attr(\"no\")";
        assert_eq!(texts_in(code), ["Save", "{n} files", "Say \"hi\""]);
    }

    #[test]
    fn values_take_their_place_in_a_text() {
        assert_eq!(fill("{n} of {total}", &[("n", &3), ("total", &12)]), "3 of 12");
        assert_eq!(fill("Hello, {name}", &[("name", &"Notes")]), "Hello, Notes");
    }

    #[test]
    fn each_language_has_a_key_and_a_name() {
        let keys: Vec<&str> = Lang::ALL.iter().map(|(l, _)| l.key()).collect();
        assert_eq!(keys, ["en", "fr"]);
        assert!(Lang::ALL.iter().all(|(_, name)| !name.is_empty()));
    }
}
