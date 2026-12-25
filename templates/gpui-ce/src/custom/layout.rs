//! The navigation pane's layout: `layout.json`.
//!
//! ```json
//! {
//!   "startPage": "chat",
//!   "groups": [
//!     { "id": "agents", "pages": ["chat", "artifacts", "browser"] },
//!     { "id": "studio", "title": { "en": "Studio", "fr": "Bodyshell" }, "pages": ["components", "glass"] },
//!     { "id": "application" }
//!   ],
//!   "hidden": ["orchestration"]
//! }
//! ```
//!
//! `groups` lists the groups at the top of the pane, in order: a built-in group by its id (`application`, `components`,
//! `agents`, `plugins` for the panels of the plugins that run, as `plugin:<plugin>/<panel>`), with its own pages unless `pages` says which, or a group of the layer's own, which needs a title in
//! English and in French. A page placed nowhere and not hidden stays in its built-in group, which comes at the end if
//! `groups` leaves it out: no page is lost without being hidden. `appearance` keeps its place at the foot of the pane
//! and cannot be hidden (it is where the layer is undone); `about` may move into a group or be hidden.
//!
//! A layout with an error is not used at all: the built-in one stays.

use serde_json::Value;

use super::Issue;
use crate::app::Page;
use crate::i18n::{self, Lang};

/// A group's heading.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum Title {
    /// A built-in heading, in English (translated where it is shown).
    BuiltIn(&'static str),
    /// The layer's own, in each language.
    Own { en: String, fr: String },
}

impl Title {
    /// The heading in the interface's language.
    pub fn text(&self) -> String {
        match self {
            Title::BuiltIn(en) => i18n::tr(en).to_string(),
            Title::Own { en, fr } => match i18n::lang() {
                Lang::En => en.clone(),
                Lang::Fr => fr.clone(),
            },
        }
    }
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Group {
    pub id: String,
    pub title: Title,
    pub pages: Vec<Page>,
}

/// The pane as it is drawn.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Layout {
    pub groups: Vec<Group>,
    pub footer: Vec<Page>,
    /// The page shown at start-up.
    pub start: Page,
}

impl Default for Layout {
    fn default() -> Self {
        Self {
            groups: built_in_groups().into_iter().filter(|(_, _, pages)| !pages.is_empty()).map(|(id, heading, pages)| Group { id: id.to_string(), title: Title::BuiltIn(heading), pages }).collect(),
            footer: Page::FOOTER.to_vec(),
            start: Page::Home,
        }
    }
}

/// The built-in groups and their pages: the app's, then `plugins`, with the panels of the plugins that run.
pub fn built_in_groups() -> Vec<(&'static str, &'static str, Vec<Page>)> {
    let groups: Vec<(&'static str, &'static str, Vec<Page>)> = Page::GROUPS.iter().map(|(id, heading, pages)| (*id, *heading, pages.to_vec())).collect();
    // @bodyshell:if agents
    let mut groups = groups;
    groups.push(("plugins", i18n::tr_key("Plugins"), Page::plugin_pages()));
    // @bodyshell:end
    groups
}

/// Every page: the app's and the plugins' panels.
fn all_pages() -> Vec<Page> {
    let pages = Page::ALL.iter().copied();
    // @bodyshell:if agents
    let pages = pages.chain(Page::plugin_pages());
    // @bodyshell:end
    pages.collect()
}

impl Layout {
    #[cfg(test)]
    pub fn is_default(&self) -> bool {
        *self == Layout::default()
    }

    /// Whether a page is in the pane.
    pub fn shows(&self, page: Page) -> bool {
        self.footer.contains(&page) || self.groups.iter().any(|g| g.pages.contains(&page))
    }

    /// The pages in the pane's order.
    pub fn pages(&self) -> Vec<Page> {
        self.groups.iter().flat_map(|g| g.pages.iter().copied()).chain(self.footer.iter().copied()).collect()
    }
}

/// Group ids are lower case letters, digits and hyphens, starting with a letter.
fn valid_id(id: &str) -> bool {
    id.chars().next().is_some_and(|c| c.is_ascii_lowercase()) && id.chars().all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == '-')
}

fn title_of(v: &Value, at: &str, issues: &mut Vec<Issue>) -> Option<Title> {
    let o = v.as_object();
    let part = |lang: &str| o.and_then(|o| o.get(lang)).and_then(|t| t.as_str()).map(str::trim).filter(|t| !t.is_empty() && t.chars().count() <= 40).map(str::to_string);
    match (part("en"), part("fr")) {
        (Some(en), Some(fr)) => Some(Title::Own { en, fr }),
        _ => {
            issues.push(Issue::error(at, "a title is {\"en\": \"…\", \"fr\": \"…\"}, each 1 to 40 characters"));
            None
        }
    }
}

/// Reads `layout.json`. With an error, the built-in layout and the issues.
pub fn parse(src: &str) -> (Layout, Vec<Issue>) {
    const FILE: &str = super::LAYOUT;
    let mut issues = Vec::new();
    let v = match super::parse_json(FILE, src) {
        Ok(v) => v,
        Err(e) => return (Layout::default(), vec![e]),
    };
    let root = v.as_object().cloned().unwrap_or_default();
    for key in root.keys() {
        if !["$schema", "startPage", "groups", "hidden"].contains(&key.as_str()) {
            issues.push(Issue::warning(format!("{FILE}: {key}"), "unknown key, left out (the keys are startPage, groups and hidden)"));
        }
    }
    let page = |v: &Value, at: &str, issues: &mut Vec<Issue>| -> Option<Page> {
        match v.as_str().and_then(Page::from_id) {
            Some(p) => Some(p),
            // a panel of a plugin removed or turned off is left out, without breaking the layout
            // @bodyshell:if agents
            None if v.as_str().is_some_and(|s| s.starts_with("plugin:")) => {
                issues.push(Issue::warning(at, format!("{v} is no panel of a plugin that is on now; left out")));
                None
            }
            // @bodyshell:end
            None => {
                let ids: Vec<&str> = Page::ALL.iter().map(|p| p.id()).collect();
                issues.push(Issue::error(at, format!("{v} is no page (the pages are {})", ids.join(", "))));
                None
            }
        }
    };
    // ---- hidden
    let mut hidden: Vec<Page> = Vec::new();
    if let Some(h) = root.get("hidden") {
        match h.as_array() {
            Some(list) => {
                for item in list {
                    if let Some(p) = page(item, &format!("{FILE}: hidden"), &mut issues) {
                        if p == Page::Appearance {
                            issues.push(Issue::error(format!("{FILE}: hidden"), "appearance cannot be hidden: it is where the person undoes changes"));
                        } else if !hidden.contains(&p) {
                            hidden.push(p);
                        }
                    }
                }
            }
            None => issues.push(Issue::error(format!("{FILE}: hidden"), "a list of page ids")),
        }
    }
    // ---- groups
    let mut placed: Vec<Page> = Vec::new();
    let mut groups: Vec<(String, Title, Option<Vec<Page>>)> = Vec::new();
    match root.get("groups") {
        None => {}
        Some(Value::Array(list)) => {
            for (i, g) in list.iter().enumerate() {
                let at = format!("{FILE}: groups[{i}]");
                let Some(o) = g.as_object() else {
                    issues.push(Issue::error(at, "a group is {\"id\", \"title\"?, \"pages\"?}"));
                    continue;
                };
                let Some(id) = o.get("id").and_then(|id| id.as_str()).filter(|id| valid_id(id)) else {
                    issues.push(Issue::error(at, "a group needs an \"id\": lower case letters, digits and hyphens"));
                    continue;
                };
                if groups.iter().any(|(other, ..)| other == id) {
                    issues.push(Issue::error(at, format!("the group \"{id}\" is listed twice")));
                    continue;
                }
                let built_ins = built_in_groups();
                let built_in = built_ins.iter().find(|(gid, ..)| *gid == id);
                let title = match (o.get("title"), built_in) {
                    (Some(t), _) => title_of(t, &format!("{at}.title"), &mut issues),
                    (None, Some((_, heading, _))) => Some(Title::BuiltIn(heading)),
                    (None, None) => {
                        issues.push(Issue::error(format!("{at}.title"), format!("the group \"{id}\" is the layer's own: it needs a title in English and in French")));
                        None
                    }
                };
                let pages = match o.get("pages") {
                    None if built_in.is_some() => None,
                    None => {
                        issues.push(Issue::error(format!("{at}.pages"), "a group of the layer's own lists its pages"));
                        None
                    }
                    Some(Value::Array(items)) => {
                        let mut pages = Vec::new();
                        for item in items {
                            let Some(p) = page(item, &format!("{at}.pages"), &mut issues) else { continue };
                            if p == Page::Appearance {
                                issues.push(Issue::error(format!("{at}.pages"), "appearance keeps its place at the foot of the pane"));
                            } else if placed.contains(&p) {
                                issues.push(Issue::error(format!("{at}.pages"), format!("{} is placed twice", p.id())));
                            } else if hidden.contains(&p) {
                                issues.push(Issue::error(format!("{at}.pages"), format!("{} is both placed and hidden", p.id())));
                            } else {
                                placed.push(p);
                                pages.push(p);
                            }
                        }
                        Some(pages)
                    }
                    Some(_) => {
                        issues.push(Issue::error(format!("{at}.pages"), "a list of page ids"));
                        None
                    }
                };
                if let Some(title) = title {
                    groups.push((id.to_string(), title, pages));
                }
            }
        }
        Some(_) => issues.push(Issue::error(format!("{FILE}: groups"), "a list of groups")),
    }
    // the built-in groups the layer leaves out come after its own, in their order
    let built_ins = built_in_groups();
    for (id, heading, _) in &built_ins {
        if !groups.iter().any(|(g, ..)| g == id) {
            groups.push((id.to_string(), Title::BuiltIn(heading), None));
        }
    }
    let built_in_group_of = |p: Page| built_ins.iter().find(|(_, _, pages)| pages.contains(&p)).map(|(id, ..)| *id);
    let mut layout = Layout { groups: Vec::new(), footer: Vec::new(), start: Page::Home };
    for (id, title, pages) in &groups {
        let mut list = pages.clone().unwrap_or_default();
        // its own pages that are placed nowhere else (all of them, when the layer names none) come after
        for p in all_pages() {
            if built_in_group_of(p) == Some(id.as_str()) && !placed.contains(&p) && !hidden.contains(&p) && !list.contains(&p) {
                list.push(p);
            }
        }
        if !list.is_empty() {
            layout.groups.push(Group { id: id.clone(), title: title.clone(), pages: list });
        }
    }
    layout.footer = Page::FOOTER.iter().copied().filter(|p| !placed.contains(p) && !hidden.contains(p)).collect();
    // ---- start page
    if let Some(s) = root.get("startPage") {
        if let Some(p) = page(s, &format!("{FILE}: startPage"), &mut issues) {
            if layout.shows(p) {
                layout.start = p;
            } else {
                issues.push(Issue::error(format!("{FILE}: startPage"), format!("{} is hidden", p.id())));
            }
        }
    } else if !layout.shows(Page::Home) {
        layout.start = layout.pages().first().copied().unwrap_or(Page::Appearance);
    }
    if super::has_error(&issues) {
        return (Layout::default(), issues);
    }
    (layout, issues)
}

#[cfg(test)]
mod tests {
    use super::*;

    // @bodyshell:if agents && gallery
    fn ids(pages: &[Page]) -> Vec<&'static str> {
        pages.iter().map(|p| p.id()).collect()
    }
    // @bodyshell:end

    #[test]
    fn an_empty_layout_is_the_built_in_one() {
        let (l, issues) = parse("{}");
        assert!(issues.is_empty());
        assert!(l.is_default());
        assert_eq!(l.pages().len(), Page::ALL.len());
    }

    // @bodyshell:if agents && gallery
    #[test]
    fn groups_reorder_regroup_and_hide_pages_without_losing_any() {
        let (l, issues) = parse(
            r#"{ "startPage": "chat",
                 "groups": [ { "id": "agents", "pages": ["chat", "artifacts"] },
                             { "id": "studio", "title": { "en": "Studio", "fr": "Bodyshell" }, "pages": ["glass", "about"] } ],
                 "hidden": ["orchestration"] }"#,
        );
        assert!(issues.is_empty(), "{issues:?}");
        let groups: Vec<(&str, Vec<&str>)> = l.groups.iter().map(|g| (g.id.as_str(), ids(&g.pages))).collect();
        assert_eq!(
            groups,
            [
                ("agents", vec!["chat", "artifacts", "compare", "browser", "providers", "plugins"]),
                ("studio", vec!["glass", "about"]),
                ("application", vec!["home"]),
                ("components", vec!["components"]),
            ],
            "the pages placed nowhere stay in their group, and the groups left out come last"
        );
        assert_eq!(ids(&l.footer), ["appearance"], "about moved into a group");
        assert_eq!(l.start, Page::Chat);
        assert!(!l.shows(Page::Orchestration));
        assert_eq!(l.pages().len(), Page::ALL.len() - 1, "only the hidden page is gone");
    }
    // @bodyshell:end

    #[test]
    fn the_pages_come_in_the_panes_order_without_the_hidden_ones() {
        let (l, issues) = parse(r#"{ "groups": [{ "id": "application", "pages": ["about", "home"] }] }"#);
        assert!(issues.is_empty(), "{issues:?}");
        let pages = l.pages();
        assert_eq!(pages[..2], [Page::About, Page::Home]);
        assert_eq!(pages.last(), Some(&Page::Appearance), "the foot of the pane");
        let (l, issues) = parse(r#"{ "hidden": ["about"] }"#);
        assert!(issues.is_empty(), "{issues:?}");
        assert!(!l.pages().contains(&Page::About));
        assert_eq!(l.pages().len(), Page::ALL.len() - 1);
    }

    #[test]
    fn a_layout_with_an_error_is_not_used() {
        for (src, says) in [
            (r#"{ "hidden": ["appearance"] }"#, "appearance cannot be hidden"),
            (r#"{ "groups": [ { "id": "mine", "pages": ["home"] } ] }"#, "needs a title in English and in French"),
            (r#"{ "groups": [ { "id": "mine", "title": { "en": "Mine" }, "pages": ["home"] } ] }"#, "a title is"),
            (r#"{ "groups": [ { "id": "application", "pages": ["home", "home"] } ] }"#, "placed twice"),
            (r#"{ "groups": [ { "id": "application", "pages": ["about"] } ], "hidden": ["about"] }"#, "both placed and hidden"),
            (r#"{ "startPage": "about", "hidden": ["about"] }"#, "about is hidden"),
            (r#"{ "groups": [ { "id": "application", "pages": ["nowhere"] } ] }"#, "is no page"),
            (r#"{ "groups": [ { "id": "Bad Id" } ] }"#, "lower case"),
        ] {
            let (l, issues) = parse(src);
            assert!(l.is_default(), "{src}");
            assert!(issues.iter().any(|i| i.error && i.message.contains(says)), "{src}: {issues:?}");
        }
    }

    #[test]
    fn hiding_the_home_page_starts_on_the_first_one_shown() {
        let (l, issues) = parse(r#"{ "hidden": ["home"] }"#);
        assert!(issues.is_empty());
        assert!(!l.shows(Page::Home));
        assert_eq!(l.pages().first(), Some(&l.start));
    }
}
