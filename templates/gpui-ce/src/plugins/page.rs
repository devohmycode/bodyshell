//! The plugins of the app on the Plugins page: those installed (on or off, waiting for the person, stopped), the
//! drafts an agent is writing, and a draft's preview, which fills the page while it is open.

use gpui_kit::assets::IconName as L;
use gpui_kit::component::{Icon, h_flex, v_flex};
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::*;

use super::{Consent, contributions, draft_key, icon};
use crate::ai::look::{self, Hue};
use crate::app::{Shell, act};
use crate::controls::{self, ButtonKind};
use crate::custom::plugins::{self, Installed, State};
use crate::custom::{self, has_error};
use crate::i18n::{tr, tr_with};
use crate::theme::{self, Palette};

/// The tab: the installed plugins, then the drafts.
pub fn tab(shell: &Shell, p: &Palette, query: &str, cx: &mut Context<Shell>) -> Vec<AnyElement> {
    let layer = custom::current();
    let hit = |words: &[&str]| query.is_empty() || words.iter().any(|w| w.to_lowercase().contains(query));
    let mut out = Vec::new();
    let installed: Vec<&Installed> = layer.plugins.iter().filter(|q| hit(&[q.id(), &q.name(), &q.author_words()])).collect();
    let drafts: Vec<String> = custom::base().map(|b| plugins::drafts(&b)).unwrap_or_default().into_iter().filter(|id| hit(&[id])).collect();
    if layer.plugins.is_empty() && drafts.is_empty() {
        out.push(
            controls::shell(p)
                .p_5()
                .gap_2()
                .child(h_flex().gap_2().items_center().child(Icon::new(L::Puzzle).size(px(16.)).text_color(p.text_secondary)).child(div().text_sm().font_weight(FontWeight::MEDIUM).child(tr("No plugin yet"))))
                .child(div().text_sm().text_color(p.text_secondary).child(tr("Ask your agent for one, in a sentence. It writes a draft, shows it to you here, and installs it once you allow what it asks for.")))
                .into_any_element(),
        );
        return out;
    }
    let on = layer.plugins.iter().filter(|q| q.state() == State::On).count();
    out.push(controls::section(p, &tr_with("Installed: {on} on, of {count}", &[("on", &on), ("count", &layer.plugins.len())])));
    if installed.is_empty() {
        out.push(look::meta(p, if layer.plugins.is_empty() { tr("None yet.") } else { tr("Nothing matches this search.") }).p_2().into_any_element());
    }
    for (i, q) in installed.into_iter().enumerate() {
        out.push(installed_row(shell, p, i, q, cx));
    }
    if !drafts.is_empty() {
        out.push(controls::section(p, tr("Drafts written by an agent")));
        let rows: Vec<AnyElement> = drafts.iter().enumerate().map(|(i, id)| draft_row(shell, p, i, id, cx)).collect();
        out.push(controls::shell(p).py_1().children(rows).into_any_element());
    }
    out
}

fn installed_row(shell: &Shell, p: &Palette, i: usize, q: &Installed, cx: &mut Context<Shell>) -> AnyElement {
    let id = q.id().to_string();
    let state = q.state();
    let tone = look::tone(p, if state == State::On { Hue::Violet } else { Hue::Gray });
    let control: AnyElement = match state {
        State::NeedsConsent => {
            let id = id.clone();
            controls::button_of(("app-plugin-review", i), p, ButtonKind::Standard, Some(L::ShieldCheck), tr("Review and allow"), act(cx, move |this, _| this.plugins.consent = Some(Consent::Review(id.clone()))))
        }
        State::On | State::Off => {
            let id = id.clone();
            controls::switch(("app-plugin-on", i), p, state == State::On, act(cx, move |this, cx| this.set_plugin_enabled(&id, state != State::On, cx)))
        }
    };
    let remove = {
        let id = id.clone();
        controls::icon_button(("app-plugin-remove", i), p, L::Trash, tr("Remove the plugin (the history brings it back)"), act(cx, move |this, cx| this.remove_plugin(&id, cx)))
    };
    let amber = look::ink(p, Hue::Amber);
    let suspended = shell.plugins.suspended.get(&id).cloned();
    let held: Vec<String> = if state == State::NeedsConsent { q.manifest.permissions.iter().map(|m| m.words()).collect() } else { q.held().iter().map(|m| m.words()).collect() };
    let description = q.manifest.description.as_ref().map(|d| q.strings.text(d));
    controls::shell(p)
        .p_4()
        .child(
            h_flex()
                .gap_3()
                .items_start()
                .child(
                    div()
                        .size(px(36.))
                        .flex_shrink_0()
                        .rounded(theme::radius_sm())
                        .rounded_smoothing(theme::smoothing())
                        .bg(tone.wash)
                        .border_1()
                        .border_color(tone.edge)
                        .flex()
                        .items_center()
                        .justify_center()
                        .child(Icon::new(icon(q.manifest.icon.as_deref().unwrap_or("puzzle"))).size(px(17.)).text_color(tone.ink)),
                )
                .child(
                    v_flex()
                        .flex_1()
                        .min_w_0()
                        .gap_1()
                        .child(
                            h_flex()
                                .gap_2()
                                .items_center()
                                .child(div().text_sm().font_weight(FontWeight::SEMIBOLD).child(q.name()))
                                .child(look::meta(p, tr_with("Plugin {version} · by {author}", &[("version", &q.manifest.version), ("author", &q.author_words())]))),
                        )
                        .when_some(description, |d, text| d.child(div().text_sm().text_color(p.text_secondary).child(text)))
                        .child(div().text_xs().text_color(p.text_tertiary).child(contributions(&q.manifest, &q.strings).join(" · ")))
                        .child(
                            h_flex()
                                .pt_1()
                                .gap_1()
                                .flex_wrap()
                                .when(held.is_empty(), |d| d.child(controls::chip(p, tr("Nothing outside its own panel"))))
                                .children(held.into_iter().map(|w| controls::chip(p, w))),
                        )
                        .when(state == State::NeedsConsent, |d| {
                            let words = if q.lock.is_none() { tr("Put in the folder outside the app's tools: it starts only once you allow it.") } else { tr("It now asks for more than you allowed: it waits for your answer.") };
                            d.child(div().pt_1().text_xs().text_color(amber).child(words))
                        })
                        .when(q.outside_edit && state != State::NeedsConsent, |d| d.child(div().pt_1().text_xs().text_color(amber).child(tr("Its files changed outside the app's tools since it was allowed."))))
                        .when_some(suspended, |d, why| {
                            let id = id.clone();
                            d.child(
                                h_flex()
                                    .pt_1()
                                    .gap_2()
                                    .items_center()
                                    .child(div().flex_1().min_w_0().text_xs().text_color(p.danger).child(tr_with("Stopped for this session: {why}", &[("why", &why)])))
                                    .child(controls::button_of(("app-plugin-restart", i), p, ButtonKind::Subtle, Some(L::RotateCcw), tr("Start it again"), act(cx, move |this, _| this.restart_plugin(&id)))),
                            )
                        }),
                )
                .child(h_flex().pt_1().gap_1().items_center().child(remove).child(control)),
        )
        .into_any_element()
}

fn draft_row(shell: &Shell, p: &Palette, i: usize, id: &str, cx: &mut Context<Shell>) -> AnyElement {
    let base = custom::base();
    let (files, mut issues) = base.as_deref().and_then(|b| plugins::read_draft(b, id)).unwrap_or_default();
    let checked = plugins::check(&files, id, &format!("{}/{id}", plugins::DRAFTS));
    issues.extend(checked.issues.iter().cloned());
    let errors = issues.iter().filter(|x| x.error).count();
    let name = checked.manifest.as_ref().map(|m| checked.strings.text(&m.name)).unwrap_or_else(|| id.to_string());
    let version = checked.manifest.as_ref().map(|m| m.version.clone()).unwrap_or_default();
    let has_panel = checked.manifest.as_ref().is_some_and(|m| !m.panels.is_empty());
    let installed = custom::current().plugins.iter().find(|q| q.id() == id).map(|q| (q.manifest.version.clone(), q.files == files));
    let state = if has_error(&issues) { tr_with("{count} errors to fix", &[("count", &errors)]) } else { tr("Ready to install").to_string() };
    let open = shell.plugins.draft_open.as_deref() == Some(id);
    let preview = {
        let id = id.to_string();
        controls::button_of(("app-draft-preview", i), p, ButtonKind::Standard, Some(L::Eye), tr("Preview"), act(cx, move |this, cx| this.open_draft(&id, cx)))
    };
    h_flex()
        .px_4()
        .py_3()
        .gap_3()
        .items_center()
        .when(i > 0, |d| d.border_t_1().border_color(p.divider))
        .child(Icon::new(L::FlaskConical).size(px(15.)).text_color(p.text_secondary))
        .child(
            v_flex()
                .flex_1()
                .min_w_0()
                .child(h_flex().gap_2().items_center().child(div().text_sm().font_weight(FontWeight::MEDIUM).child(name)).child(div().font_family(look::mono()).text_xs().text_color(p.text_tertiary).child(format!("{id} {version}"))))
                .child(div().text_xs().text_color(if errors > 0 { p.danger } else { p.text_secondary }).child(match installed {
                    Some((_, true)) => tr("The same files as the installed plugin").to_string(),
                    Some((v, false)) => format!("{state} · {}", tr_with("installed: {version}", &[("version", &v)])),
                    None => state,
                })),
        )
        .when(open, |d| d.child(controls::chip(p, tr("In the preview"))))
        .when(has_panel && errors == 0, |d| d.child(preview))
        .into_any_element()
}

/// A draft's preview, filling the page: a bar (back, its name, what it holds), its page, and its console.
pub fn draft_page(shell: &mut Shell, p: &Palette, window: &mut Window, cx: &mut Context<Shell>) -> AnyElement {
    let Some(id) = shell.plugins.draft_open.clone() else { return div().into_any_element() };
    let key = draft_key(&id);
    let reopen = id.clone();
    let bar = h_flex()
        .flex_shrink_0()
        .h(px(44.))
        .px_3()
        .gap_2()
        .items_center()
        .border_b_1()
        .border_color(p.divider)
        .child(controls::icon_button("draft-back", p, L::ArrowLeft, tr("Back to the plugins"), act(cx, |this, _| this.close_draft())))
        .child(div().text_sm().font_weight(FontWeight::MEDIUM).child(tr_with("Preview of the draft “{id}”", &[("id", &id)])))
        .child(controls::chip(p, tr("Nothing granted: no network, storage kept for this run")))
        .child(div().flex_1())
        .child(controls::icon_button("draft-reload", p, L::RotateCcw, tr("Reload the preview"), act(cx, move |this, cx| this.open_draft(&reopen, cx))));
    let covered = shell.dialog_open || shell.commands.is_open() || shell.ai.consent.is_some() || shell.plugins.consent.is_some() || shell.plugins.ask_tool.is_some() || controls::ui(cx).popup.is_some() || controls::ui(cx).context;
    let page = match shell.plugins.panes.get_mut(&key) {
        Some(pane) => pane.element(&key, p, covered, window, cx),
        None => div().size_full().flex().items_center().justify_center().child(look::meta(p, tr("This draft has no panel to show."))).into_any_element(),
    };
    let lines: Vec<AnyElement> = shell
        .plugins
        .draft_logs
        .iter()
        .rev()
        .take(40)
        .rev()
        .map(|l| {
            let ink = match l.level.as_str() {
                "error" => p.danger,
                "warn" => look::ink(p, Hue::Amber),
                _ => p.text_secondary,
            };
            h_flex().gap_2().items_start().child(div().w(px(40.)).flex_shrink_0().text_color(p.text_tertiary).child(l.level.clone())).child(div().flex_1().min_w_0().text_color(ink).child(l.text.clone())).into_any_element()
        })
        .collect();
    let console = v_flex()
        .id("draft-console")
        .flex_shrink_0()
        .h(px(132.))
        .px_4()
        .py_2()
        .gap_1()
        .border_t_1()
        .border_color(p.divider)
        .overflow_y_scroll()
        .font_family(look::mono())
        .text_xs()
        .child(div().font_weight(FontWeight::SEMIBOLD).text_color(p.text_tertiary).child(tr("Console")))
        .when(lines.is_empty(), |d| d.child(div().text_color(p.text_tertiary).child(tr("Nothing in the console yet."))))
        .children(lines);
    v_flex().size_full().child(bar).child(div().flex_1().min_h_0().child(page)).child(console).into_any_element()
}
