//! The parts of a conversation with an agent, as Zeron's transcript draws them (`ui/ds/user_message.luau`,
//! `activity.luau`, `tool_detail.luau`, `delegation.luau`, `working.luau`, MIT) with what Zed's agent panel adds
//! (the review of the files an agent changed, the feedback under a reply):
//!
//! - what the person sent, a bubble at the right;
//! - the thought, folded to "Thought · 8 s";
//! - what the agent did: a summary ("Read 3 files · ran 2 commands"), opening to a tree of its tools;
//! - a command's output, folded to its first lines with a fade;
//! - the files it changed, by folder in a tree, to accept or reject;
//! - an action it asks your leave for;
//! - the work it handed to sub-agents;
//! - that it is working, and for how long.

use std::collections::HashSet;
use std::rc::Rc;

use gpui_kit::assets::IconName as L;
use gpui_kit::component::Icon;
use gpui_kit::component::tooltip::Tooltip;
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::*;

use super::look::{self, Hue, Status};
use super::provider::{self, Provider};
use crate::controls::{self, ButtonKind, Filed, TreeRow};
use crate::theme::{self, Palette};
use crate::i18n::{tr, tr_key, tr_with};

type Handler = Box<dyn Fn(&mut Window, &mut App) + 'static>;

/// The measure a conversation keeps to, centred, so a wide window doesn't stretch its lines (Zeron's `prose.measure`).
pub const MEASURE: f32 = 720.;

/// What the person sent: a bubble of the soft wash at the right, no wider than four fifths of the column.
pub fn user_bubble(p: &Palette, text: &str, mentions: &[&str]) -> AnyElement {
    div()
        .w_full()
        .flex()
        .justify_end()
        .child(
            div()
                .max_w(relative(0.8))
                .px(px(14.))
                .py(px(10.))
                .rounded(px(18.))
                .bg(p.secondary_bg)
                .flex()
                .flex_col()
                .gap_2()
                .child(div().text_sm().child(text.to_string()))
                .when(!mentions.is_empty(), |d| d.child(look::h_flex_row().flex_wrap().gap_1().children(mentions.iter().map(|m| mention_chip(p, m))))),
        )
        .into_any_element()
}

/// A file or folder named in a message, as a small chip.
pub fn mention_chip(p: &Palette, path: &str) -> AnyElement {
    let folder = path.ends_with('/');
    look::h_flex_row()
        .h(px(20.))
        .px(px(6.))
        .gap_1()
        .rounded(px(6.))
        .bg(look::alpha(p.accent, 0.14))
        .text_xs()
        .text_color(p.text)
        .child(Icon::new(if folder { L::Folder } else { L::FileText }).size(px(12.)).text_color(p.accent))
        .child(path.to_string())
        .into_any_element()
}

/// A disclosure line: a chevron, a word, and what it holds when open.
fn disclosure(id: &'static str, p: &Palette, open: bool, label: AnyElement, toggle: Handler) -> Stateful<Div> {
    let hover = p.text;
    look::h_flex_row()
        .id(id)
        .gap(px(6.))
        .py_1()
        .cursor_pointer()
        .text_sm()
        .text_color(p.text_secondary)
        .hover(move |s| s.text_color(hover))
        .child(Icon::new(if open { L::ChevronDown } else { L::ChevronRight }).size(px(14.)))
        .child(label)
        .on_click(move |_, window, cx| toggle(window, cx))
}

/// The agent's thought before it acted: folded to its length, open to its words, quieter than the reply.
pub fn thought(p: &Palette, open: bool, seconds: u32, text: &str, toggle: Handler) -> AnyElement {
    div()
        .flex()
        .flex_col()
        .child(disclosure("thought", p, open, div().child(tr_with("Thought · {seconds} s", &[("seconds", &seconds)])).into_any_element(), toggle))
        .when(open, |d| d.child(div().ml(px(6.)).pl(px(14.)).py_1().border_l_1().border_color(p.border).text_sm().text_color(p.text_secondary).child(text.to_string())))
        .into_any_element()
}

/// One tool an agent used.
pub struct ToolRow {
    pub icon: L,
    /// What it did: "Read", "Searched", "Ran", "Edited".
    pub verb: SharedString,
    /// What it did it to, in the code's face.
    pub target: SharedString,
    pub status: Status,
    /// After it: a count, a time, the lines added and removed.
    pub note: SharedString,
}

/// What an agent did on its way to a reply: a quiet summary that opens to a tree, a hairline trunk down the gutter and
/// an elbow off it to each tool (Zeron's activity rail). `detail` is shown under the row it belongs to (by index).
pub fn activity(p: &Palette, open: bool, summary: &str, rows: &[ToolRow], detail: Option<(usize, AnyElement)>, toggle: Handler) -> AnyElement {
    let mut col = div().flex().flex_col().child(disclosure("activity", p, open, div().child(summary.to_string()).into_any_element(), toggle));
    if !open {
        return col.into_any_element();
    }
    let last = rows.len().saturating_sub(1);
    let mut detail = detail;
    for (i, row) in rows.iter().enumerate() {
        let elbow = div()
            .relative()
            .w(px(18.))
            .h(px(28.))
            .flex_shrink_0()
            // the trunk, down the whole row but for the last, which ends at its elbow
            .child(div().absolute().left(px(6.)).top_0().w(px(1.)).h(if i == last { px(14.) } else { px(28.) }).bg(p.border))
            .child(div().absolute().left(px(6.)).top(px(7.)).w(px(9.)).h(px(7.)).border_l_1().border_b_1().border_color(p.border).rounded_bl(px(6.)));
        let tool = look::h_flex_row()
            .flex_1()
            .min_w_0()
            .h(px(28.))
            .gap_2()
            .child(match row.status {
                Status::Working => controls::spinner(("tool-spin", i), p, 14., Status::Working.label()),
                Status::Failed => Icon::new(row.icon).size(px(14.)).text_color(look::hue(p, Hue::Red)).into_any_element(),
                _ => Icon::new(row.icon).size(px(14.)).text_color(p.text_secondary).into_any_element(),
            })
            .child(if row.status == Status::Working {
                // the tool under way: a light sweeps over its words
                div().text_sm().child(look::shimmer(("tool-verb", i), p, row.verb.clone()))
            } else {
                div().text_sm().text_color(p.text_secondary).child(row.verb.clone())
            })
            .child(if row.status == Status::Working {
                div().min_w_0().overflow_x_hidden().whitespace_nowrap().font_family(look::mono()).text_xs().child(look::shimmer(("tool-target", i), p, row.target.clone()))
            } else {
                div().min_w_0().overflow_x_hidden().whitespace_nowrap().font_family(look::mono()).text_xs().text_color(p.text).child(row.target.clone())
            })
            .child(div().flex_1())
            .child(note(p, &row.note, row.status));
        col = col.child(look::h_flex_row().w_full().child(elbow).child(tool));
        if let Some((at, _)) = &detail
            && *at == i
            && let Some((_, el)) = detail.take()
        {
            col = col.child(div().pl(px(26.)).pb_2().child(el));
        }
    }
    col.into_any_element()
}

/// A tool's note at the end of its row: lines added and removed in their colours, a failure in red, else quiet.
fn note(p: &Palette, text: &str, status: Status) -> AnyElement {
    if status == Status::Failed {
        return div().text_xs().text_color(look::hue(p, Hue::Red)).child(text.to_string()).into_any_element();
    }
    if let Some((add, del)) = text.split_once(' ')
        && add.starts_with('+')
        && del.starts_with('−')
    {
        return look::h_flex_row()
            .gap_1()
            .text_xs()
            .font_family(look::mono())
            .child(div().text_color(look::hue(p, Hue::Green)).child(add.to_string()))
            .child(div().text_color(look::hue(p, Hue::Red)).child(del.to_string()))
            .into_any_element();
    }
    look::meta(p, text.to_string()).into_any_element()
}

/// A command's output, as a terminal leaves it: mono on the code's wash, its first `shown` lines with a fade at their
/// foot until it is opened, and the exit code under it when it failed.
pub fn output(p: &Palette, command: &str, lines: &[&str], open: bool, exit: Option<i32>, toggle: Handler) -> AnyElement {
    const SHOWN: usize = 6;
    let failed = exit.is_some_and(|c| c != 0);
    let edge = if failed { look::alpha(look::hue(p, Hue::Red), 0.4) } else { p.divider };
    let body = div()
        .px_3()
        .py_2()
        .font_family(look::mono())
        .text_xs()
        .text_color(p.text_secondary)
        .flex()
        .flex_col()
        .children(lines.iter().take(if open { lines.len() } else { SHOWN }).map(|l| div().whitespace_nowrap().child(l.to_string())));
    let foldable = lines.len() > SHOWN;
    div()
        .flex()
        .flex_col()
        .w_full()
        .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
        .bg(look::code_bg(p))
        .border_1()
        .border_color(edge)
        .overflow_hidden()
        .child(look::h_flex_row().w_full().px_3().pt_2().gap_2().text_xs().text_color(p.text_tertiary).child(Icon::new(L::Terminal).size(px(12.))).child(div().font_family(look::mono()).child(format!("$ {command}"))))
        .child(if foldable && !open { body.max_h(px(104.)).overflow_hidden().overflow_fade_y(px(28.)) } else { body })
        .when(foldable, |d| {
            let hover = p.text;
            d.child(
                div()
                    .id("output-fold")
                    .px_3()
                    .pb_2()
                    .text_xs()
                    .text_color(p.text_secondary)
                    .cursor_pointer()
                    .hover(move |s| s.text_color(hover))
                    .child(if open { tr("Show fewer lines").to_string() } else { tr_with("Show all {count} lines", &[("count", &lines.len())]) })
                    .on_click(move |_, window, cx| toggle(window, cx)),
            )
        })
        .when(failed, |d| d.child(div().px_3().pb_2().text_xs().text_color(look::hue(p, Hue::Red)).child(tr_with("Exit code {code}", &[("code", &exit.unwrap_or(0))]))))
        .into_any_element()
}

/// The fate of the changes an agent made.
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Review {
    Pending,
    Accepted,
    Rejected,
}

/// What the person closed and chose among the files an agent changed.
#[derive(Default)]
pub struct Changed {
    closed: HashSet<String>,
    /// The path of the file last chosen.
    file: Option<String>,
}

impl Changed {
    /// What choosing a row does: a folder opens or closes, a file is the one chosen.
    pub fn pick(&mut self, row: &Filed) {
        if row.file.is_some() {
            self.file = Some(row.path.clone());
        } else if !self.closed.remove(&row.path) {
            self.closed.insert(row.path.clone());
        }
    }
}

/// The files an agent changed (their path, the lines added and removed), as Zed lists them over its composer: a header
/// with the count and the lines, and the files by folder, in a tree; accept or reject them all. `pick` is told the row
/// chosen: [`Changed::pick`] keeps it, and an app that shows a file's diff does it there.
pub fn changes(p: &Palette, files: &[(&str, u32, u32)], changed: &Changed, review: Review, pick: impl Fn(&Filed, &mut Window, &mut App) + 'static, accept: Handler, reject: Handler) -> AnyElement {
    let (added, removed) = files.iter().fold((0, 0), |(a, r), f| (a + f.1, r + f.2));
    let name = tr_with("{count} files changed", &[("count", &files.len())]);
    let lines = |added: u32, removed: u32| {
        [(Hue::Green, format!("+{added}")), (Hue::Red, format!("−{removed}"))].map(|(hue, count)| div().flex_shrink_0().text_xs().font_family(look::mono()).text_color(look::hue(p, hue)).child(count))
    };
    let header = look::h_flex_row()
        .w_full()
        .px_3()
        .h(px(40.))
        .gap_2()
        .child(Icon::new(L::GitCompare).size(px(14.)).text_color(p.text_secondary))
        .child(div().text_sm().font_weight(FontWeight::MEDIUM).child(name.clone()))
        .children(lines(added, removed))
        .child(div().flex_1())
        .child(match review {
            Review::Pending => look::h_flex_row()
                .gap_2()
                .child(controls::button_of("changes-reject", p, ButtonKind::Subtle, Some(L::X), tr("Reject all"), move |w, cx| reject(w, cx)))
                .child(controls::button_of("changes-accept", p, ButtonKind::Primary, Some(L::Check), tr("Accept all"), move |w, cx| accept(w, cx)))
                .into_any_element(),
            Review::Accepted => look::status_pill("changes-state", p, Status::Done),
            Review::Rejected => look::h_flex_row().gap_1().text_xs().text_color(p.text_secondary).child(Icon::new(L::Undo2).size(px(12.))).child(tr("Rejected")).into_any_element(),
        });
    let paths: Vec<&str> = files.iter().map(|file| file.0).collect();
    let pick = Rc::new(pick);
    let rows = controls::by_folder(&paths, &changed.closed).into_iter().map(|row| {
        let of = row.file.map(|at| (files[at].1, files[at].2));
        let face = div()
            .flex()
            .items_center()
            .gap_2()
            .child(Icon::new(if of.is_some() { L::FileCode } else { L::Folder }).size(px(13.)).flex_shrink_0().text_color(p.text_tertiary))
            .child(div().flex_1().min_w_0().truncate().text_xs().font_family(look::mono()).child(row.name.clone()))
            .when_some(of, |d, (added, removed)| d.children(lines(added, removed)));
        let label = of.map_or_else(|| row.name.clone(), |(added, removed)| format!("{}, +{added} −{removed}", row.name));
        let (open, chosen) = (!changed.closed.contains(&row.path), changed.file.as_ref() == Some(&row.path));
        let (key, depth) = (row.path.clone(), row.depth);
        let act = {
            let (pick, row) = (pick.clone(), Rc::new(row));
            move |window: &mut Window, cx: &mut App| pick(&row, window, cx)
        };
        let twig = TreeRow::new(key, label, face, act.clone()).depth(depth);
        if of.is_some() { twig.chosen(chosen) } else { twig.opens(open, act) }
    });
    let rows = rows.collect();
    div()
        .flex()
        .flex_col()
        .w_full()
        .rounded(theme::radius()).rounded_smoothing(theme::smoothing())
        .bg(p.tile_bg)
        .border_1()
        .border_color(p.divider)
        .child(header)
        .child(look::rule(p))
        .child(div().p_1().child(controls::tree("changes-files", p, name, rows)))
        .when(review == Review::Rejected, |d| d.opacity(0.6))
        .into_any_element()
}

/// What the person answered to an action the agent asked leave for.
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Leave {
    Asked,
    Once,
    Always,
    Denied,
}

/// An action the agent waits for your leave to take: who asks, the command in the code's face, and three answers.
pub fn approval(p: &Palette, pr: &Provider, command: &str, why: &str, leave: Leave, colored: bool, answer: impl Fn(Leave, &mut Window, &mut App) + 'static) -> AnyElement {
    let tone = look::tone(p, Hue::Amber);
    let answer = std::rc::Rc::new(answer);
    let pick = |l: Leave| {
        let answer = answer.clone();
        move |w: &mut Window, cx: &mut App| answer(l, w, cx)
    };
    let foot: AnyElement = match leave {
        Leave::Asked => look::h_flex_row()
            .gap_2()
            .child(controls::button_of("leave-deny", p, ButtonKind::Subtle, None, tr("Deny"), pick(Leave::Denied)))
            .child(div().flex_1())
            .child(controls::button("leave-always", p, tr("Always allow"), pick(Leave::Always)))
            .child(controls::button_of("leave-once", p, ButtonKind::Primary, None, tr("Allow once"), pick(Leave::Once)))
            .into_any_element(),
        Leave::Once | Leave::Always => look::h_flex_row()
            .gap_2()
            .text_xs()
            .text_color(look::hue(p, Hue::Emerald))
            .child(Icon::new(L::CircleCheck).size(px(14.)))
            .child(if leave == Leave::Always { tr("Allowed for this session: the command was run") } else { tr("Allowed once: the command was run") })
            .into_any_element(),
        Leave::Denied => look::h_flex_row().gap_2().text_xs().text_color(p.text_secondary).child(Icon::new(L::Ban).size(px(14.))).child(tr("Denied: the agent carries on without running it")).into_any_element(),
    };
    div()
        .flex()
        .flex_col()
        .gap_3()
        .w_full()
        .p_4()
        .rounded(theme::radius()).rounded_smoothing(theme::smoothing())
        .bg(if leave == Leave::Asked { tone.wash } else { p.tile_bg })
        .border_1()
        .border_color(if leave == Leave::Asked { tone.edge } else { p.divider })
        .child(
            look::h_flex_row()
                .gap_2()
                .child(provider::mark(p, pr, 16., colored))
                .child(div().text_sm().font_weight(FontWeight::MEDIUM).child(tr_with("{agent} wants to run a command", &[("agent", &pr.name)])))
                .child(div().flex_1())
                .when(leave == Leave::Asked, |d| d.child(look::status_pill("leave-state", p, Status::Approval))),
        )
        .child(div().px_3().py_2().rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing()).bg(look::code_bg(p)).font_family(look::mono()).text_xs().child(format!("$ {command}")))
        .child(div().text_xs().text_color(p.text_secondary).child(why.to_string()))
        .child(foot)
        .into_any_element()
}

/// One task an agent handed to a sub-agent.
pub struct Delegated {
    pub provider: &'static str,
    pub title: &'static str,
    pub status: Status,
    pub note: &'static str,
}

/// The work an agent handed to others: a quiet line, then a row each, its state or its agent's mark first.
pub fn delegation(p: &Palette, rows: &[Delegated], colored: bool, open: impl Fn(usize, &mut Window, &mut App) + 'static) -> AnyElement {
    let running = rows.iter().filter(|r| r.status == Status::Working).count();
    let summary = if running > 0 {
        tr_with("Delegated to {count} sub-agents · {running} working", &[("count", &rows.len()), ("running", &running)])
    } else {
        tr_with("Delegated to {count} sub-agents", &[("count", &rows.len())])
    };
    let open = std::rc::Rc::new(open);
    let hover = p.hover;
    div()
        .flex()
        .flex_col()
        .gap(px(2.))
        .child(look::h_flex_row().gap(px(6.)).py_1().text_sm().text_color(p.text_secondary).child(Icon::new(L::Split).size(px(14.))).child(summary))
        .children(rows.iter().enumerate().map(|(i, r)| {
            let pr = provider::find(r.provider);
            let open = open.clone();
            look::h_flex_row()
                .id(("delegated", i))
                .w_full()
                .h(px(32.))
                .px_2()
                .gap_2()
                .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
                .cursor_pointer()
                .hover(move |s| s.bg(hover))
                .child(if r.status == Status::Done { provider::mark(p, pr, 14., colored).into_any_element() } else { look::status_icon(("delegated-state", i), p, r.status, 14.) })
                .child(div().text_sm().child(r.title))
                .child(div().text_xs().text_color(r.status.color(p)).child(r.status.label()))
                .child(div().flex_1().min_w_0().overflow_x_hidden().whitespace_nowrap().text_xs().text_color(p.text_tertiary).child(r.note))
                .child(Icon::new(L::ArrowUpRight).size(px(13.)).text_color(p.text_tertiary))
                .on_click(move |_, w, cx| open(i, w, cx))
        }))
        .into_any_element()
}

/// That the agent works on a reply: the working ring, a word that changes now and then, and how long it has been.
pub fn working(p: &Palette, seconds: u64) -> AnyElement {
    const WORDS: [&str; 6] = [tr_key("Thinking…"), tr_key("Pondering…"), tr_key("Digging…"), tr_key("Assembling…"), tr_key("Checking…"), tr_key("Polishing…")];
    let word = tr(WORDS[(seconds / 4) as usize % WORDS.len()]);
    look::h_flex_row()
        .gap_2()
        .py_1()
        .text_sm()
        .text_color(p.text_secondary)
        .child(controls::spinner("working", p, 14., Status::Working.label()))
        .child(look::shimmer("working-word", p, word))
        .child(look::meta(p, format!("{seconds} s")))
        .into_any_element()
}

/// The small actions under a reply (copy, try again, feedback, open as Markdown), as Zed and Zeron have them.
pub fn reply_actions(p: &Palette, liked: Option<bool>, rate: impl Fn(bool, &mut Window, &mut App) + 'static) -> AnyElement {
    let rate = std::rc::Rc::new(rate);
    let (up, down) = (rate.clone(), rate);
    let (hover, on) = (p.hover, p.accent);
    let action = move |id: &'static str, icon: L, tip: &'static str, active: bool| {
        div()
            .id(id)
            .size(px(26.))
            .flex()
            .items_center()
            .justify_center()
            .rounded(px(6.))
            .cursor_pointer()
            .hover(move |s| s.bg(hover))
            .tooltip(move |w, cx| Tooltip::new(tip).build(w, cx))
            .child(Icon::new(icon).size(px(14.)).text_color(if active { on } else { p.text_tertiary }))
    };
    look::h_flex_row()
        .gap(px(2.))
        .child(action("reply-copy", L::Copy, tr("Copy"), false))
        .child(action("reply-retry", L::RefreshCw, tr("Retry"), false))
        .child(action("reply-up", L::ThumbsUp, tr("Helpful"), liked == Some(true)).on_click(move |_, w, cx| up(true, w, cx)))
        .child(action("reply-down", L::ThumbsDown, tr("Not helpful"), liked == Some(false)).on_click(move |_, w, cx| down(false, w, cx)))
        .child(action("reply-md", L::FileDown, tr("Open as Markdown"), false))
        .into_any_element()
}

/// A card that points at an artifact the agent made: its kind's icon, its name, its version, and a way to open it.
pub fn artifact_card(p: &Palette, title: &str, kind: &str, version: usize, open: impl Fn(&mut Window, &mut App) + 'static) -> AnyElement {
    let hover = p.tile_hover;
    look::h_flex_row()
        .id("artifact-card")
        .w(px(340.))
        .max_w_full()
        .p_3()
        .gap_3()
        .rounded(theme::radius()).rounded_smoothing(theme::smoothing())
        .bg(p.tile_bg)
        .border_1()
        .border_color(p.divider)
        .cursor_pointer()
        .hover(move |s| s.bg(hover))
        .child(div().size(px(36.)).flex().items_center().justify_center().rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing()).bg(look::alpha(p.accent, 0.16)).child(Icon::new(L::FileText).size(px(18.)).text_color(p.accent)))
        .child(div().flex().flex_col().flex_1().min_w_0().child(div().text_sm().font_weight(FontWeight::MEDIUM).child(title.to_string())).child(look::meta(p, tr_with("{kind} · version {version}", &[("kind", &kind), ("version", &version)]))))
        .child(Icon::new(L::PanelRightOpen).size(px(16.)).text_color(p.text_secondary))
        .on_click(move |_, w, cx| open(w, cx))
        .into_any_element()
}
