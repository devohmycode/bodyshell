//! The interface's languages: English, the default, and French.
//!
//! Every text the interface shows is written in English in the `.slint` files and marked with Slint's `@tr("…")`
//! (`@tr("Hello, {}!", name)` when it holds values). `locales/fr/LC_MESSAGES/<package>.po`, named after the package
//! in Cargo.toml, gives the French of each text, keyed by the English one; `build.rs` compiles it into the executable
//! (Slint's bundled translations), so nothing is read from disk at run time. A text missing from the catalogue shows in English, and the tests list it.
//!
//! The language is a setting (Appearance > Language). To add one: a variant in [`Lang`] with its folder name in
//! [`Lang::code`], its name in the Appearance page (`ui/pages/appearance.slint`), and its catalogue in
//! `locales/<code>/LC_MESSAGES/`.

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
    /// In the order of the Appearance page.
    pub const ALL: [Lang; 2] = [Lang::En, Lang::Fr];

    /// The folder of its catalogue under `locales/` (empty for English, the language of the code).
    pub fn code(self) -> &'static str {
        match self {
            Lang::En => "",
            Lang::Fr => "fr",
        }
    }
}

/// Shows the interface in this language. Call it after the window is created.
pub fn select(lang: Lang) {
    if let Err(e) = slint::select_bundled_translation(lang.code()) {
        log::warn!("i18n: cannot select {lang:?}: {e}");
    }
}

#[cfg(test)]
mod tests {
    use std::collections::{BTreeMap, BTreeSet};
    use std::path::{Path, PathBuf};

    /// Texts of the interface that are not translated: the languages' names, each written in itself, a format, and
    /// the letter of Ctrl+A (ui/components/list-box.slint), a key. Colours written as `#RRGGBB` are not texts either.
    const UNTRANSLATED: &[&str] = &["English", "Français", "#RRGGBB", "a"];

    /// A text marked with `@tr`, keyed as the catalogue keys it: (context, English, English plural).
    type Key = (String, String, String);

    #[derive(Default)]
    struct Found {
        /// Each text marked with `@tr`, with the file it is in.
        marked: BTreeMap<Key, String>,
        /// Each string literal shown without `@tr`, with its file.
        unmarked: Vec<(String, String)>,
    }

    fn slint_files(dir: &Path, out: &mut Vec<PathBuf>) {
        for entry in std::fs::read_dir(dir).unwrap().flatten() {
            let path = entry.path();
            if path.is_dir() {
                slint_files(&path, out);
            } else if path.extension().is_some_and(|e| e == "slint") {
                out.push(path);
            }
        }
    }

    /// A string literal of a `.slint` file, from its opening quote; returns its text and what follows it.
    fn literal(src: &str) -> (String, &str) {
        let mut out = String::new();
        let mut chars = src[1..].char_indices();
        while let Some((i, c)) = chars.next() {
            match c {
                '"' => return (out, &src[i + 2..]),
                '\\' => match chars.next() {
                    Some((_, 'n')) => out.push('\n'),
                    Some((_, 't')) => out.push('\t'),
                    Some((_, 'u')) => {
                        let code: String = chars.by_ref().map(|(_, c)| c).skip(1).take_while(|c| *c != '}').collect();
                        out.push(char::from_u32(u32::from_str_radix(&code, 16).unwrap()).unwrap());
                    }
                    Some((_, other)) => out.push(other),
                    None => break,
                },
                c => out.push(c),
            }
        }
        (out, "")
    }

    /// Reads the texts of every `.slint` file of `ui/`: those marked with `@tr` and the string literals that are not.
    fn texts_of_the_interface() -> Found {
        let mut files = Vec::new();
        slint_files(&PathBuf::from(concat!(env!("CARGO_MANIFEST_DIR"), "/ui")), &mut files);
        let mut found = Found::default();
        for path in files {
            let file = path.display().to_string();
            let text = std::fs::read_to_string(&path).unwrap();
            let mut rest = text.as_str();
            while let Some(c) = rest.chars().next() {
                if rest.starts_with("//") {
                    rest = rest.find('\n').map_or("", |i| &rest[i..]);
                } else if rest.starts_with("/*") {
                    rest = rest.find("*/").map_or("", |i| &rest[i + 2..]);
                } else if let Some(after) = rest.strip_prefix("@tr(") {
                    // @tr("text", …), @tr("context" => "text"), @tr("one" | "many" % n)
                    let (first, after) = literal(after.trim_start());
                    let after = after.trim_start();
                    let (context, english, after) = match after.strip_prefix("=>") {
                        Some(next) => {
                            let (english, next) = literal(next.trim_start());
                            (first, english, next.trim_start())
                        }
                        None => (String::new(), first, after),
                    };
                    let (plural, after) = match after.strip_prefix('|') {
                        Some(next) => literal(next.trim_start()),
                        None => (String::new(), after),
                    };
                    found.marked.insert((context, english, plural), file.clone());
                    rest = after;
                } else if rest.starts_with("@image-url(") || rest.starts_with("from \"") {
                    // a path, not a text
                    let start = rest.find('"').unwrap();
                    rest = literal(&rest[start..]).1;
                } else if c == '"' {
                    let (s, after) = literal(rest);
                    let colour = s.len() == 7 && s.starts_with('#') && s[1..].chars().all(|c| c.is_ascii_hexdigit());
                    if s.chars().any(char::is_alphabetic) && !colour && !UNTRANSLATED.contains(&s.as_str()) {
                        found.unmarked.push((s, file.clone()));
                    }
                    rest = after;
                } else {
                    rest = &rest[c.len_utf8()..];
                }
            }
        }
        found
    }

    /// One entry of a `.po` catalogue: its key and its translations (one, or one per plural form).
    fn catalogue() -> BTreeMap<Key, Vec<String>> {
        let path = concat!(env!("CARGO_MANIFEST_DIR"), "/locales/fr/LC_MESSAGES/", env!("CARGO_PKG_NAME"), ".po");
        let text = std::fs::read_to_string(path).unwrap();
        let mut entries = BTreeMap::new();
        let (mut context, mut id, mut plural, mut strs) = (String::new(), String::new(), String::new(), Vec::<String>::new());
        let mut field = "";
        let mut flush = |context: &mut String, id: &mut String, plural: &mut String, strs: &mut Vec<String>| {
            if !id.is_empty() {
                entries.insert((std::mem::take(context), std::mem::take(id), std::mem::take(plural)), std::mem::take(strs));
            }
            context.clear();
            id.clear();
            plural.clear();
            strs.clear();
        };
        for line in text.lines().map(str::trim).chain([""]) {
            if line.is_empty() {
                flush(&mut context, &mut id, &mut plural, &mut strs);
                field = "";
                continue;
            }
            if line.starts_with('#') {
                continue;
            }
            let (keyword, value) = match line.find('"') {
                Some(0) => (field, line),
                Some(i) => (line[..i].trim(), &line[i..]),
                None => continue,
            };
            let (value, _) = literal(value);
            if keyword == "msgid" && !strs.is_empty() {
                flush(&mut context, &mut id, &mut plural, &mut strs);
            }
            match keyword {
                "msgctxt" => context.push_str(&value),
                "msgid" => id.push_str(&value),
                "msgid_plural" => plural.push_str(&value),
                k if k.starts_with("msgstr") => {
                    if field != k {
                        strs.push(String::new());
                    }
                    strs.last_mut().unwrap().push_str(&value);
                }
                _ => {}
            }
            field = keyword;
        }
        entries
    }

    /// The placeholders of a text (`{}`, `{0}`, `{n}`…), sorted.
    fn placeholders(text: &str) -> Vec<String> {
        let mut names: Vec<String> = text.split('{').skip(1).filter_map(|s| s.split_once('}').map(|(n, _)| n.to_string())).collect();
        names.sort();
        names
    }

    #[test]
    fn every_text_of_the_interface_has_its_french() {
        let fr = catalogue();
        let missing: Vec<String> = texts_of_the_interface()
            .marked
            .into_iter()
            .filter(|(key, _)| fr.get(key).is_none_or(|t| t.is_empty() || t.iter().any(String::is_empty)))
            .map(|((_, en, _), file)| format!("{file}: {en:?}"))
            .collect();
        assert!(missing.is_empty(), "texts with no French in the catalogue:\n{}", missing.join("\n"));
    }

    #[test]
    fn the_french_catalogue_holds_only_texts_of_the_interface_with_the_same_values() {
        let fr = catalogue();
        let marked: BTreeSet<Key> = texts_of_the_interface().marked.into_keys().collect();
        let unused: Vec<&String> = fr.keys().filter(|k| !marked.contains(*k)).map(|(_, en, _)| en).collect();
        assert!(unused.is_empty(), "texts of the catalogue that the interface no longer has: {unused:?}");
        for ((_, en, plural), translations) in &fr {
            for (i, t) in translations.iter().enumerate() {
                let source = if i > 0 && !plural.is_empty() { plural } else { en };
                assert_eq!(placeholders(source), placeholders(t), "the values of {en:?} and of its French differ");
            }
        }
    }

    #[test]
    fn every_text_shown_goes_through_tr() {
        let unmarked: Vec<String> = texts_of_the_interface().unmarked.into_iter().map(|(s, file)| format!("{file}: {s:?}")).collect();
        assert!(unmarked.is_empty(), "texts of the interface not marked with @tr (or listed in UNTRANSLATED):\n{}", unmarked.join("\n"));
    }
}
