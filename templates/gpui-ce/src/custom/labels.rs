//! The interface's words, renamed: `locales/en.json` and `locales/fr.json`.
//!
//! Each file maps a text of the interface, as the code writes it in English (the keys of `locales/fr.toml`), to the
//! words to show instead in its language: `{"Conversation": "Chat"}` in `en.json`, `{"Conversation": "Discussion"}`
//! in `fr.json`. A text renamed in one language is renamed in the other too (the project's interface is always in
//! English and French), and keeps its `{values}`.

use std::collections::{HashMap, HashSet};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Mutex, RwLock};

use serde_json::Value;

use super::Issue;
use crate::i18n::{self, Lang};

/// The longest a renamed text may be.
pub const MAX_LEN: usize = 120;

#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct Labels {
    pub en: HashMap<String, String>,
    pub fr: HashMap<String, String>,
}

impl Labels {
    pub fn is_empty(&self) -> bool {
        self.en.is_empty() && self.fr.is_empty()
    }
}

/// The `{names}` of a text, sorted.
fn names_in(text: &str) -> Vec<&str> {
    let mut names: Vec<&str> = text.split('{').skip(1).filter_map(|s| s.split_once('}').map(|(n, _)| n)).collect();
    names.sort_unstable();
    names
}

/// One file: its valid entries, and what is wrong with the others.
fn parse_one(file: &str, src: &str, issues: &mut Vec<Issue>) -> HashMap<String, String> {
    let mut out = HashMap::new();
    let v = match super::parse_json(file, src) {
        Ok(v) => v,
        Err(e) => {
            issues.push(e);
            return out;
        }
    };
    for (key, value) in v.as_object().into_iter().flatten() {
        if key == "$schema" {
            continue;
        }
        let at = format!("{file}: {key:?}");
        if !i18n::is_known(key) {
            issues.push(Issue::error(at, "no text of the interface reads this (labels_find finds them)"));
            continue;
        }
        let Some(text) = value.as_str().map(str::trim).filter(|t| !t.is_empty()) else {
            issues.push(Issue::error(at, "the new words are a text that is not empty"));
            continue;
        };
        if text.chars().count() > MAX_LEN {
            issues.push(Issue::error(at, format!("at most {MAX_LEN} characters")));
            continue;
        }
        if names_in(key) != names_in(text) {
            issues.push(Issue::error(at, format!("the new words must keep the values of the text: {:?}", names_in(key))));
            continue;
        }
        out.insert(key.clone(), text.to_string());
    }
    out
}

/// Reads the two files (each may be missing). An entry with an error is left out.
pub fn parse(en: Option<&str>, fr: Option<&str>) -> (Labels, Vec<Issue>) {
    let mut issues = Vec::new();
    let en_map = en.map(|s| parse_one(super::LABELS_EN, s, &mut issues)).unwrap_or_default();
    let fr_map = fr.map(|s| parse_one(super::LABELS_FR, s, &mut issues)).unwrap_or_default();
    let mut lone: Vec<(&str, &String)> = en_map.keys().filter(|k| !fr_map.contains_key(*k)).map(|k| (super::LABELS_FR, k)).collect();
    lone.extend(fr_map.keys().filter(|k| !en_map.contains_key(*k)).map(|k| (super::LABELS_EN, k)));
    lone.sort();
    for (missing_in, key) in lone {
        issues.push(Issue::error(format!("{missing_in}: {key:?}"), "renamed in one language only: give it in both en.json and fr.json"));
    }
    (Labels { en: en_map, fr: fr_map }, issues)
}

/// The labels in use, as texts that live as long as the app (`tr` hands out `&'static str`).
static IN_USE: RwLock<Option<(TextMap, TextMap)>> = RwLock::new(None);

/// Texts of one language, from the catalogue's English to the layer's words.
type TextMap = HashMap<&'static str, &'static str>;
static ANY: AtomicBool = AtomicBool::new(false);

/// A text kept for the rest of the run, once per distinct text: a layer read again does not keep more.
pub(crate) fn keep(text: &str) -> &'static str {
    static KEPT: Mutex<Option<HashSet<&'static str>>> = Mutex::new(None);
    let mut kept = KEPT.lock().unwrap_or_else(|e| e.into_inner());
    let set = kept.get_or_insert_with(HashSet::new);
    if let Some(t) = set.get(text) {
        return t;
    }
    let t: &'static str = Box::leak(text.to_string().into_boxed_str());
    set.insert(t);
    t
}

/// Puts labels in use.
pub fn install(labels: &Labels) {
    let table = |m: &HashMap<String, String>| m.iter().map(|(k, v)| (keep(k), keep(v))).collect::<HashMap<_, _>>();
    let tables = (table(&labels.en), table(&labels.fr));
    ANY.store(!labels.is_empty(), Ordering::Relaxed);
    if let Ok(mut t) = IN_USE.write() {
        *t = Some(tables);
    }
    crate::i18n::set_own_words(get);
}

/// The layer's words for a text in a language, if it renames it.
pub fn get(lang: Lang, en: &str) -> Option<&'static str> {
    if !ANY.load(Ordering::Relaxed) {
        return None;
    }
    let t = IN_USE.read().ok()?;
    let (en_table, fr_table) = t.as_ref()?;
    match lang {
        Lang::En => en_table.get(en).copied(),
        Lang::Fr => fr_table.get(en).copied(),
    }
}

/// The texts of the interface that contain a query (in English, in French or in the layer's words), up to `limit`:
/// each English key, its French, and the layer's words in each language.
pub fn find(query: &str, limit: usize, layer: &Labels) -> Vec<Value> {
    let q = query.to_lowercase();
    let mut found: Vec<(&'static str, &'static str)> = i18n::known_texts()
        .into_iter()
        .filter(|(en, fr)| {
            q.is_empty()
                || en.to_lowercase().contains(&q)
                || fr.to_lowercase().contains(&q)
                || layer.en.get(*en).is_some_and(|t| t.to_lowercase().contains(&q))
                || layer.fr.get(*en).is_some_and(|t| t.to_lowercase().contains(&q))
        })
        .collect();
    // the shortest first: a page's name before the sentences that hold it
    found.sort_by_key(|(en, _)| (en.len(), *en));
    found
        .into_iter()
        .take(limit)
        .map(|(en, fr)| {
            let mut v = serde_json::json!({ "en": en, "fr": fr });
            if let Some(t) = layer.en.get(en) {
                v["renamedEn"] = Value::from(t.as_str());
            }
            if let Some(t) = layer.fr.get(en) {
                v["renamedFr"] = Value::from(t.as_str());
            }
            v
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_text_is_renamed_in_both_languages_with_its_values() {
        let (l, issues) = parse(
            Some(r#"{ "About": "Info", "Open “{page}”": "Go to {page}", "Not a text of the app": "x", "Appearance": "" }"#),
            Some(r#"{ "About": "Infos", "Open “{page}”": "Aller à {page}", "Home": "Accueil" }"#),
        );
        assert_eq!(l.en.get("About").map(String::as_str), Some("Info"));
        assert_eq!(l.fr.get("Open “{page}”").map(String::as_str), Some("Aller à {page}"));
        let says = |part: &str| issues.iter().any(|i| i.error && i.to_string().contains(part));
        assert!(says("no text of the interface"), "{issues:?}");
        assert!(says("not empty"), "{issues:?}");
        assert!(says("\"Home\": renamed in one language only"), "{issues:?}");
        let (_, issues) = parse(Some(r#"{ "Open “{page}”": "Go there" }"#), Some(r#"{ "Open “{page}”": "Y aller" }"#));
        assert!(issues.iter().all(|i| i.message.contains("keep the values")) && issues.len() == 2, "{issues:?}");
    }

    #[test]
    fn texts_are_found_in_either_language() {
        let found = find("apparence", 5, &Labels::default());
        assert!(found.iter().any(|v| v["en"] == "Appearance"), "{found:?}");
        assert!(find("", 3, &Labels::default()).len() == 3);
    }
}
