//! The interface's languages: English and French. It starts in the system's when it is one of them, else in English.
//!
//! Every text the interface shows is written in English in the code and goes through [`tr`], or [`tr_with`] when it
//! holds values (`"{count} files"`, each `{name}` given beside it). A text kept in a `const` is marked with
//! [`tr_key`] where it is written and translated with [`tr`] where it is shown. `locales/fr.toml` gives the French of each text,
//! keyed by the English one; a text missing from it shows in English, and the tests list it. A long text (a starting
//! page of the artifacts, an example document) is written whole in each language and chosen with [`localized`].
//!
//! The language is a setting (Settings > Appearance > General > Language). To add one: a variant in [`Lang`], its name
//! in [`Lang::ALL`], its catalogue beside `fr.toml` in [`Lang::catalogue`], its number and money in [`decimal`] and
//! [`money`], and its long texts wherever [`localized`] is called.

use std::collections::HashMap;
use std::fmt::Display;
use std::sync::OnceLock;
use std::sync::atomic::{AtomicU8, Ordering};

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

    /// The language's catalogue: `English text = "translation"`, or none for English.
    fn catalogue(self) -> Option<&'static str> {
        match self {
            Lang::En => None,
            Lang::Fr => Some(include_str!("../locales/fr.toml")),
        }
    }

    /// The language to start in, until the person chooses one: the first of the system's that the interface has.
    pub fn of_the_system() -> Self {
        Self::first_of(&crate::platform::languages())
    }

    /// The first of these languages (`fr-FR`, `fr_FR.UTF-8`) that the interface has, else English. Pure.
    fn first_of(tags: &[String]) -> Self {
        let ours = |tag: &String| {
            let base = tag.split(['-', '_', '.']).next().unwrap_or_default().to_lowercase();
            Self::ALL.iter().map(|(lang, _)| *lang).find(|lang| lang.code() == base)
        };
        tags.iter().find_map(ours).unwrap_or_default()
    }

    /// The language's code (BCP 47), as web pages name it.
    pub fn code(self) -> &'static str {
        match self {
            Lang::En => "en",
            Lang::Fr => "fr",
        }
    }

    fn index(self) -> u8 {
        self as u8
    }

    fn from_index(i: u8) -> Self {
        match i {
            1 => Lang::Fr,
            _ => Lang::En,
        }
    }
}

static LANG: AtomicU8 = AtomicU8::new(0);
static FR: OnceLock<HashMap<&'static str, &'static str>> = OnceLock::new();
static OWN_WORDS: OnceLock<fn(Lang, &str) -> Option<&'static str>> = OnceLock::new();

/// Where the app keeps words of its own for some texts, which come before the catalogue's (the user layer's:
/// `custom::labels`). Without it, the catalogue's.
pub fn set_own_words(words: fn(Lang, &str) -> Option<&'static str>) {
    let _ = OWN_WORDS.set(words);
}

/// Sets the language of the interface (from the settings).
pub fn set(lang: Lang) {
    LANG.store(lang.index(), Ordering::Relaxed);
}

/// The language of the interface.
pub fn lang() -> Lang {
    Lang::from_index(LANG.load(Ordering::Relaxed))
}

/// Reads a catalogue into a table that lives as long as the app (a few hundred short texts, read once).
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
            log::warn!("i18n: a catalogue cannot be read: {e}");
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

/// The text in the language of the interface: the app's own words for it if it has some (see [`set_own_words`]), else
/// the catalogue's, else `en` itself.
pub fn tr(en: &'static str) -> &'static str {
    let lang = lang();
    if let Some(own) = OWN_WORDS.get().and_then(|words| words(lang, en)) {
        return own;
    }
    table(lang).and_then(|t| t.get(en).copied()).unwrap_or(en)
}

/// Whether a text is one the interface shows (every one has its French: see the tests).
pub fn is_known(en: &str) -> bool {
    table(Lang::Fr).is_some_and(|t| t.contains_key(en))
}

/// The French of a text of the interface, whichever language is on.
pub fn french(en: &str) -> Option<&'static str> {
    table(Lang::Fr)?.get(en).copied()
}

/// Every text of the interface, in English and in French.
pub fn known_texts() -> Vec<(&'static str, &'static str)> {
    table(Lang::Fr).map(|t| t.iter().map(|(k, v)| (*k, *v)).collect()).unwrap_or_default()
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

/// The version of a long text written once per language (a starting page, an example document) for the interface's
/// language: `en`, or `fr` in French.
// @bodyshell:if !agents
#[allow(dead_code)]
// @bodyshell:end
pub fn localized<T>(en: T, fr: T) -> T {
    match lang() {
        Lang::En => en,
        Lang::Fr => fr,
    }
}

/// Marks a text kept in a `const` for translation (the tests look for it); [`tr`] translates it where it is shown.
pub const fn tr_key(en: &'static str) -> &'static str {
    en
}

/// A number written with a point (`"12.5"`), with the decimal separator of the interface's language.
pub fn decimal(number: String) -> String {
    decimal_in(lang(), number)
}

/// An amount of dollars, already written with a point (`"0.281"`): `$0.281` in English, `0,281 $` in French.
// @bodyshell:if !agents
#[allow(dead_code)]
// @bodyshell:end
pub fn money(amount: String) -> String {
    money_in(lang(), amount)
}

/// A whole percentage: `86%` in English, `86 %` in French.
pub fn percent(value: impl Display) -> String {
    match lang() {
        Lang::En => format!("{value}%"),
        Lang::Fr => format!("{value}\u{a0}%"),
    }
}

/// [`decimal`] in a given language. Pure.
pub fn decimal_in(lang: Lang, number: String) -> String {
    match lang {
        Lang::En => number,
        Lang::Fr => number.replace('.', ","),
    }
}

/// [`money`] in a given language. Pure.
pub fn money_in(lang: Lang, amount: String) -> String {
    match lang {
        Lang::En => format!("${amount}"),
        Lang::Fr => format!("{} $", amount.replace('.', ",")),
    }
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
                        let call = ["tr", "tr_with", "tr_key"].iter().any(|name| {
                            before.ends_with(name) && !before[..before.len() - name.len()].ends_with(|c: char| c.is_alphanumeric() || c == '_')
                        });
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
        }
    }

    #[test]
    fn the_app_starts_in_the_first_of_the_systems_languages_that_it_has() {
        let start = |tags: &[&str]| Lang::first_of(&tags.iter().map(|t| t.to_string()).collect::<Vec<_>>());
        assert_eq!(start(&["fr-FR", "en-US"]), Lang::Fr);
        assert_eq!(start(&["en-GB", "fr-FR"]), Lang::En);
        assert_eq!(start(&["de-DE", "fr-CA"]), Lang::Fr, "the next one, when the first is not ours");
        assert_eq!(start(&["fr_FR.UTF-8"]), Lang::Fr, "as Linux writes it");
        assert_eq!(start(&["fy-NL", "C"]), Lang::En);
        assert_eq!(start(&[]), Lang::En);
    }

    #[test]
    fn values_and_numbers_follow_the_language() {
        assert_eq!(fill("{n} of {total}", &[("n", &3), ("total", &12)]), "3 of 12");
        assert_eq!(decimal_in(Lang::En, "12.5".into()), "12.5");
        assert_eq!(money_in(Lang::En, "0.281".into()), "$0.281");
        assert_eq!(decimal_in(Lang::Fr, "12.5".into()), "12,5");
        assert_eq!(money_in(Lang::Fr, "0.281".into()), "0,281 $");
    }
}
