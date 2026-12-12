//! The interface's languages: English, the default, and French.
//!
//! Every text the interface shows is written in English in the code and goes through [`tr`], or [`tr_with`] when it
//! holds values (`"Welcome to {app}"`, each `{name}` given beside it). A text kept in a `const` is marked with
//! [`tr_key`] where it is written and translated with [`tr`] where it is shown. `locales/fr.toml` gives the French of
//! each text, keyed by the English one; a text missing from it shows in English, and the tests list it.
//!
//! The language is a setting (Appearance > Language): English, French, or the system's (`LC_ALL`, `LC_MESSAGES`, then
//! `LANG`, and the user's language on Windows; English when it is not French). To add one: a variant in [`Lang`], its
//! name in [`Lang::name`] and its catalogue beside `fr.toml` in [`Lang::catalogue`].

use std::cell::Cell;
use std::collections::HashMap;
use std::fmt::Display;
use std::sync::OnceLock;

/// A language of the interface.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum Lang {
    #[default]
    En,
    Fr,
}

impl Lang {
    /// The language's name, in itself.
    pub fn name(self) -> &'static str {
        match self {
            Lang::En => "English",
            Lang::Fr => "Français",
        }
    }

    /// The language a locale names (`fr_FR.UTF-8`, `fr-CA`, `en_US`): French when it starts with `fr`, else English.
    pub fn from_locale(locale: &str) -> Lang {
        if locale.trim().to_ascii_lowercase().starts_with("fr") { Lang::Fr } else { Lang::En }
    }

    /// The language's catalogue: `"English text" = "translation"`, or none for English.
    fn catalogue(self) -> Option<&'static str> {
        match self {
            Lang::En => None,
            Lang::Fr => Some(include_str!("../locales/fr.toml")),
        }
    }
}

thread_local! {
    // The interface runs on one thread; each test runs on its own, so a test in French leaves the others in English.
    static LANG: Cell<Lang> = const { Cell::new(Lang::En) };
}
static FR: OnceLock<HashMap<&'static str, &'static str>> = OnceLock::new();

/// Sets the language of the interface (from the settings).
pub fn set(lang: Lang) {
    LANG.with(|l| l.set(lang));
}

/// The language of the interface.
pub fn lang() -> Lang {
    LANG.with(|l| l.get())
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
        // a broken catalogue shows the interface in English; the tests below fail on it
        Err(_) => HashMap::new(),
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
// @bodyshell:if !gallery
#[allow(dead_code)]
// @bodyshell:end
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
                            found.push((unescape(literal), path.display().to_string()));
                        }
                    }
                }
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
        let catalogue = Lang::Fr.catalogue().unwrap();
        assert!(catalogue.parse::<toml::Table>().is_ok(), "locales/fr.toml cannot be read");
        let fr = parse(catalogue);
        let missing: Vec<String> =
            texts_of_the_code().into_iter().filter(|(en, _)| !fr.contains_key(en.as_str())).map(|(en, file)| format!("{file}: {en:?}")).collect();
        assert!(missing.is_empty(), "texts with no French in locales/fr.toml:\n{}", missing.join("\n"));
    }

    #[test]
    fn the_french_catalogue_holds_only_texts_of_the_code_with_the_same_values() {
        let fr = parse(Lang::Fr.catalogue().unwrap());
        let code: std::collections::HashSet<String> = texts_of_the_code().into_iter().map(|(en, _)| en).collect();
        let mut unused: Vec<&&str> = fr.keys().filter(|k| !code.contains(**k)).collect();
        unused.sort();
        assert!(unused.is_empty(), "texts of locales/fr.toml that the code no longer has: {unused:?}");
        for (en, translation) in &fr {
            assert_eq!(names_in(en), names_in(translation), "the values of {en:?} and of its French differ");
        }
    }

    #[test]
    fn values_take_their_place_in_a_text() {
        assert_eq!(fill("{n} of {total}", &[("n", &3), ("total", &12)]), "3 of 12");
        assert_eq!(fill("Opened {file}", &[("file", &"notes.md")]), "Opened notes.md");
    }

    #[test]
    fn a_locale_gives_french_only_when_it_is_french() {
        assert_eq!(Lang::from_locale("fr_FR.UTF-8"), Lang::Fr);
        assert_eq!(Lang::from_locale("fr-CA"), Lang::Fr);
        assert_eq!(Lang::from_locale("en_GB.UTF-8"), Lang::En);
        assert_eq!(Lang::from_locale("de_DE"), Lang::En);
        assert_eq!(Lang::from_locale("C"), Lang::En);
    }

    #[test]
    fn the_language_is_set_for_the_interface_thread_only() {
        // every text of the catalogue: in French on this thread, in English on another one
        let fr = parse(Lang::Fr.catalogue().unwrap());
        let english: Vec<&'static str> = fr.keys().copied().collect();
        set(Lang::Fr);
        assert_eq!(lang(), Lang::Fr);
        for (en, translation) in &fr {
            assert_eq!(tr(en), *translation);
        }
        std::thread::spawn(move || {
            assert_eq!(lang(), Lang::En);
            for en in english {
                assert_eq!(tr(en), en);
            }
        })
        .join()
        .unwrap();
        set(Lang::En);
        assert_eq!(lang(), Lang::En);
    }
}
