//! The composer's words (tested) and its parts: mentions as Zeron's composer reads them (`ui/ds/composer_mentions.luau`
//! and `mention_tokens.luau`, MIT): `@` a file or a folder, `/` a command, `$` a skill, each after a space or at the
//! start; the list of what matches, the one lit, what a pick puts in the draft. Then the pieces the chat page builds
//! its composer from: the chips of its footer, the model's chip, the panel of a mention list, the model picker.

use gpui_kit::assets::IconName as L;
use gpui_kit::component::Icon;
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::*;

use super::look;
use super::provider::{self, MODELS};
use crate::theme::{self, Glass, Palette};
use crate::i18n::{tr, tr_key};

/// The token the caret is in, when it is a mention being typed.
#[derive(Clone, Debug, PartialEq)]
pub struct Mention {
    /// `@`, `/` or `$`.
    pub trigger: char,
    /// Where the token starts in the draft (bytes, at its trigger).
    pub start: usize,
    /// What is typed after the trigger.
    pub query: String,
}

/// The mention the caret at `cursor` (bytes) is in: a trigger after a space or at the start, then no space up to the
/// caret. A `$` before a digit is a price, not a skill. Pure.
pub fn token_at(text: &str, cursor: usize) -> Option<Mention> {
    let cursor = cursor.min(text.len());
    if !text.is_char_boundary(cursor) {
        return None;
    }
    let before = &text[..cursor];
    let start = before.rfind(char::is_whitespace).map_or(0, |i| i + before[i..].chars().next().map_or(1, char::len_utf8));
    let token = &before[start..];
    let trigger = token.chars().next()?;
    if !matches!(trigger, '@' | '/' | '$') {
        return None;
    }
    let query = &token[1..];
    if trigger == '$' && query.starts_with(|c: char| c.is_ascii_digit()) {
        return None;
    }
    Some(Mention { trigger, start, query: query.to_string() })
}

/// The draft once a pick replaces the token: the token's text, then a space, and where the caret goes. Pure.
pub fn pick_into(text: &str, mention: &Mention, cursor: usize, insert: &str) -> (String, usize) {
    let end = cursor.min(text.len());
    let mut out = String::with_capacity(text.len() + insert.len() + 1);
    out.push_str(&text[..mention.start]);
    out.push_str(insert);
    out.push(' ');
    let caret = out.len();
    out.push_str(text[end..].trim_start_matches(' '));
    (out, caret)
}

/// Something a mention can name.
pub struct Item {
    pub icon: L,
    pub label: &'static str,
    /// Fainter, after it: a file's folder, a command's purpose.
    pub detail: &'static str,
    /// What lands in the draft.
    pub insert: &'static str,
    /// Where it comes from (a command: the agent, Bodyshell, a plugin).
    pub source: &'static str,
}

pub const FILES: [Item; 9] = [
    Item { icon: L::Folder, label: "src/", detail: tr_key("folder"), insert: "@src/", source: "" },
    Item { icon: L::Folder, label: "src/payments/", detail: tr_key("folder"), insert: "@src/payments/", source: "" },
    Item { icon: L::FileCode, label: "client.rs", detail: "src/payments", insert: "@src/payments/client.rs", source: "" },
    Item { icon: L::FileCode, label: "webhook.rs", detail: "src/payments", insert: "@src/payments/webhook.rs", source: "" },
    Item { icon: L::FileCode, label: "payments.rs", detail: "tests", insert: "@tests/payments.rs", source: "" },
    Item { icon: L::FileText, label: "api.md", detail: "docs", insert: "@docs/api.md", source: "" },
    Item { icon: L::FileText, label: "README.md", detail: "", insert: "@README.md", source: "" },
    Item { icon: L::FileCog, label: "Cargo.toml", detail: "", insert: "@Cargo.toml", source: "" },
    Item { icon: L::Folder, label: "docs/", detail: tr_key("folder"), insert: "@docs/", source: "" },
];

pub const COMMANDS: [Item; 9] = [
    Item { icon: L::ListTodo, label: "/plan", detail: tr_key("Plan before acting"), insert: "/plan", source: tr_key("Agent") },
    Item { icon: L::ScanSearch, label: "/review", detail: tr_key("Review the branch's changes"), insert: "/review", source: tr_key("Agent") },
    Item { icon: L::FoldVertical, label: "/compact", detail: tr_key("Summarise the conversation to free the context"), insert: "/compact", source: tr_key("Agent") },
    Item { icon: L::FlaskConical, label: "/test", detail: tr_key("Run the tests and fix what fails"), insert: "/test", source: tr_key("Agent") },
    Item { icon: L::Cpu, label: "/model", detail: tr_key("Change the model"), insert: "/model", source: "Bodyshell" },
    Item { icon: L::Coins, label: "/cost", detail: tr_key("What the session cost"), insert: "/cost", source: "Bodyshell" },
    Item { icon: L::Eraser, label: "/clear", detail: tr_key("Restart from an empty conversation"), insert: "/clear", source: "Bodyshell" },
    Item { icon: L::GitPullRequest, label: "/pr", detail: tr_key("Open a pull request"), insert: "/pr", source: tr_key("GitHub plugin") },
    Item { icon: L::Globe, label: "/browse", detail: tr_key("Open the driven browser"), insert: "/browse", source: tr_key("Browser plugin") },
];

pub const SKILLS: [Item; 4] = [
    Item { icon: L::FileText, label: "$pdf", detail: tr_key("Read and fill in PDFs"), insert: "$pdf", source: tr_key("Skill") },
    Item { icon: L::Sheet, label: "$xlsx", detail: tr_key("Spreadsheets and formulas"), insert: "$xlsx", source: tr_key("Skill") },
    Item { icon: L::Newspaper, label: "$release-notes", detail: tr_key("Release notes from the commits"), insert: "$release-notes", source: tr_key("Skill") },
    Item { icon: L::Palette, label: "$design-review", detail: tr_key("Review an interface"), insert: "$design-review", source: tr_key("Skill") },
];

/// What a trigger offers.
pub fn items_for(trigger: char) -> &'static [Item] {
    match trigger {
        '@' => &FILES,
        '/' => &COMMANDS,
        _ => &SKILLS,
    }
}

/// The items that match a query: those whose name starts with it first, then those that hold it, each in their order;
/// case does not count, nor the trigger typed again. Pure.
pub fn matches(items: &'static [Item], query: &str) -> Vec<&'static Item> {
    let q = query.trim_start_matches(['/', '$', '@']).to_lowercase();
    let name = |i: &Item| i.label.trim_start_matches(['/', '$']).to_lowercase();
    let detail = |i: &Item| format!("{}/{}", tr(i.detail), i.label).to_lowercase();
    let mut first: Vec<&Item> = items.iter().filter(|i| name(i).starts_with(&q)).collect();
    first.extend(items.iter().filter(|i| !name(i).starts_with(&q) && (name(i).contains(&q) || detail(i).contains(&q))));
    first
}

/// A trigger's heading in its list.
pub fn heading(trigger: char) -> &'static str {
    match trigger {
        '@' => tr("Files and folders"),
        '/' => tr("Commands"),
        _ => tr("Skills"),
    }
}

/// The glass list a mention opens: its heading, the rows that match (the lit one washed), the keys at its foot.
pub fn mention_panel(p: &Palette, trigger: char, rows: &[&'static Item], lit: usize, pick: impl Fn(usize, &mut Window, &mut App) + 'static) -> AnyElement {
    let pick = std::rc::Rc::new(pick);
    let (hover, lit_bg) = (p.hover, p.selection);
    let body: AnyElement = if rows.is_empty() {
        div().px_3().py_3().text_sm().text_color(p.text_secondary).child(tr("Nothing matches")).into_any_element()
    } else {
        div()
            .flex()
            .flex_col()
            .gap(px(1.))
            .children(rows.iter().enumerate().map(|(i, item)| {
                let pick = pick.clone();
                look::h_flex_row()
                    .id(("mention", i))
                    .w_full()
                    .h(px(30.))
                    .px_2()
                    .gap_2()
                    .rounded(px(6.))
                    .cursor_pointer()
                    .when(i == lit, |d| d.bg(lit_bg))
                    .when(i != lit, |d| d.hover(move |s| s.bg(hover)))
                    .child(Icon::new(item.icon).size(px(14.)).text_color(p.text_secondary))
                    .child(div().text_sm().whitespace_nowrap().child(item.label))
                    .child(div().flex_1().min_w_0().overflow_x_hidden().whitespace_nowrap().text_xs().text_color(p.text_tertiary).child(tr(item.detail)))
                    .when(!item.source.is_empty(), |d| d.child(div().text_xs().text_color(p.text_tertiary).child(tr(item.source))))
                    // (the press stays here: the draft keeps the keys)
                    .on_mouse_down(MouseButton::Left, |_, _, cx| cx.stop_propagation())
                    .on_click(move |_, w, cx| pick(i, w, cx))
            }))
            .into_any_element()
    };
    theme::glass(div().flex().flex_col(), p, Glass::Menu)
        .id("mention-panel")
        .occlude()
        .w(px(420.))
        .max_w_full()
        .p_1()
        .rounded(px(12.))
        .text_color(p.text)
        .child(div().px_2().pt_1().pb_1().text_xs().font_weight(FontWeight::MEDIUM).text_color(p.text_tertiary).child(heading(trigger)))
        .child(body)
        .child(look::rule(p).mt_1())
        .child(look::key_hints(p, &[(&["↑", "↓"], tr("Navigate")), (&["↵"], tr("Choose")), (&[tr("Esc")], tr("Close"))]))
        .into_any_element()
}

/// A chip of the composer's footer: an icon, a word, a chevron when it opens a choice (Zeron's footer).
pub fn footer_chip(id: impl Into<ElementId>, p: &Palette, icon: L, label: impl Into<SharedString>, accent: bool, click: impl Fn(&mut Window, &mut App) + 'static) -> AnyElement {
    let hover = p.hover;
    let color = if accent { p.accent } else { p.text_secondary };
    look::h_flex_row()
        .id(id)
        .h(px(24.))
        .px(px(6.))
        .gap(px(5.))
        .rounded(px(6.))
        .cursor_pointer()
        .text_xs()
        .text_color(color)
        .hover(move |s| s.bg(hover))
        .child(Icon::new(icon).size(px(13.)))
        .child(label.into())
        .child(Icon::new(L::ChevronDown).size(px(11.)).text_color(p.text_tertiary))
        .on_click(move |_, w, cx| click(w, cx))
        .into_any_element()
}

/// The effort levels a model may think at.
pub const EFFORTS: [&str; 4] = [tr_key("Low"), tr_key("Medium effort"), tr_key("High"), tr_key("Max")];

/// The model's chip in the pill: its provider's mark, its name and how hard it thinks (Zeron's `Opus 5.5 High`).
pub fn model_chip(p: &Palette, model: usize, effort: usize, colored: bool, open: bool, click: impl Fn(&mut Window, &mut App) + 'static) -> AnyElement {
    let m = &MODELS[model.min(MODELS.len() - 1)];
    let (hover, pressed) = (p.hover, p.pressed);
    look::h_flex_row()
        .id("model-chip")
        .h(px(28.))
        .px_2()
        .gap(px(6.))
        .rounded_full()
        .cursor_pointer()
        .when(open, |d| d.bg(pressed))
        .hover(move |s| s.bg(hover))
        .child(provider::mark(p, m.provider(), 14., colored))
        .child(div().text_sm().font_weight(FontWeight::MEDIUM).child(m.name))
        .child(div().text_sm().text_color(p.text_secondary).child(tr(EFFORTS[effort.min(3)])))
        .on_mouse_down(MouseButton::Left, |_, _, cx| cx.stop_propagation())
        .on_click(move |_, w, cx| click(w, cx))
        .into_any_element()
}

/// The model picker (Zeron's): the agents down the left, the chosen one's models on the right, the effort under them,
/// the keys at its foot. Glass, as every panel that floats.
pub fn model_picker(
    p: &Palette,
    model: usize,
    effort: usize,
    colored: bool,
    pick_model: impl Fn(usize, &mut Window, &mut App) + 'static,
    pick_effort: impl Fn(usize, &mut Window, &mut App) + 'static,
) -> AnyElement {
    let chosen = &MODELS[model.min(MODELS.len() - 1)];
    let mut agents: Vec<&'static str> = Vec::new();
    for m in &MODELS {
        if !agents.contains(&m.provider) {
            agents.push(m.provider);
        }
    }
    let pick_model = std::rc::Rc::new(pick_model);
    let (hover, lit) = (p.hover, p.selection);
    let agent_rows = agents.iter().enumerate().map(|(i, id)| {
        let pr = provider::find(id);
        let on = *id == chosen.provider;
        let first = MODELS.iter().position(|m| m.provider == *id).unwrap_or(0);
        let pick = pick_model.clone();
        look::h_flex_row()
            .id(("picker-agent", i))
            .h(px(30.))
            .px_2()
            .gap_2()
            .rounded(px(6.))
            .cursor_pointer()
            .when(on, |d| d.bg(lit))
            .when(!on, |d| d.text_color(p.text_secondary).hover(move |s| s.bg(hover)))
            .child(provider::mark(p, pr, 14., colored))
            .child(div().text_sm().child(pr.name))
            .on_click(move |_, w, cx| {
                if !on {
                    pick(first, w, cx)
                }
            })
    });
    let model_rows = MODELS.iter().enumerate().filter(|(_, m)| m.provider == chosen.provider).map(|(i, m)| {
        let on = i == model;
        let pick = pick_model.clone();
        look::h_flex_row()
            .id(("picker-model", i))
            .h(px(32.))
            .px_2()
            .gap_2()
            .rounded(px(6.))
            .cursor_pointer()
            .when(on, |d| d.bg(lit))
            .when(!on, |d| d.hover(move |s| s.bg(hover)))
            .child(div().flex_1().text_sm().child(m.name))
            .child(look::meta(p, format!("{} k", m.context_k)))
            .when(on, |d| d.child(Icon::new(L::Check).size(px(14.)).text_color(p.text_secondary)))
            .on_click(move |_, w, cx| pick(i, w, cx))
    });
    theme::glass(div().flex().flex_col(), p, Glass::Menu)
        .id("model-picker")
        .occlude()
        .w(px(460.))
        .max_w_full()
        .rounded(px(12.))
        .text_color(p.text)
        .child(
            div()
                .flex()
                .flex_row()
                .h(px(240.))
                .child(div().w(px(170.)).p_1().flex().flex_col().gap(px(1.)).border_r_1().border_color(p.divider).child(div().px_2().py_1().text_xs().text_color(p.text_tertiary).child(tr("AGENTS"))).children(agent_rows))
                .child(div().flex_1().p_1().flex().flex_col().gap(px(1.)).child(div().px_2().py_1().text_xs().text_color(p.text_tertiary).child(tr("MODELS"))).children(model_rows)),
        )
        .child(look::rule(p))
        .child(look::h_flex_row().w_full().px_3().py_2().gap_3().child(div().text_xs().text_color(p.text_secondary).child(tr("Thinking"))).child(div().flex_1()).child(crate::controls::tabs("picker-effort", p, &EFFORTS.map(tr), effort, pick_effort)))
        .child(look::rule(p))
        .child(look::key_hints(p, &[(&["↑", "↓"], tr("Navigate")), (&["↵"], tr("Choose"))]))
        .into_any_element()
}

#[cfg(test)]
mod tests {
    use super::{COMMANDS, FILES, Mention, matches, pick_into, token_at};

    #[test]
    fn a_mention_starts_after_a_space_or_at_the_start() {
        assert_eq!(token_at("@src", 4), Some(Mention { trigger: '@', start: 0, query: "src".into() }));
        assert_eq!(token_at("see /rev", 8), Some(Mention { trigger: '/', start: 4, query: "rev".into() }));
        assert_eq!(token_at("mail@example", 12), None, "inside a word it is text");
        assert_eq!(token_at("see @src/pay and", 16), None, "the caret has left the token");
        assert_eq!(token_at("café $20", 9), None, "a price is not a skill");
        assert_eq!(token_at("a $pd", 5), Some(Mention { trigger: '$', start: 2, query: "pd".into() }));
        assert_eq!(token_at("é @", 4), Some(Mention { trigger: '@', start: 3, query: String::new() }));
    }

    #[test]
    fn a_pick_replaces_the_token_and_leaves_a_space() {
        let m = token_at("see @cli and", 8).unwrap();
        assert_eq!(pick_into("see @cli and", &m, 8, "@src/payments/client.rs"), ("see @src/payments/client.rs and".to_string(), 28));
        let m = token_at("/re", 3).unwrap();
        assert_eq!(pick_into("/re", &m, 3, "/review"), ("/review ".to_string(), 8));
    }

    #[test]
    fn names_that_start_with_the_query_come_first() {
        let found: Vec<&str> = matches(&COMMANDS, "re").iter().map(|i| i.label).collect();
        assert_eq!(found.first(), Some(&"/review"));
        assert!(found.contains(&"/clear"), "one whose purpose holds it follows");
        let files: Vec<&str> = matches(&FILES, "PAY").iter().map(|i| i.label).collect();
        assert_eq!(files.first(), Some(&"payments.rs"));
        assert!(files.contains(&"client.rs"), "found by its folder");
        assert_eq!(matches(&COMMANDS, "").len(), COMMANDS.len());
    }
}
