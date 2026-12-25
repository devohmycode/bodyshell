//! The gallery: its tabs (all, yours, the agents'), a search, a filter by kind, a grid or a list; six tiles to make
//! something new; a panel of settings (the CDNs a page may load from, the folder on the disk, the examples).

use std::rc::Rc;

use gpui_kit::assets::IconName as L;
use gpui_kit::component::{Icon, h_flex, v_flex};
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::*;

use super::{author, beta, handler, kind_mark, notice};
use crate::ai::{look, provider};
use crate::app::{Shell, act, act_window};
use crate::artifacts::state::{Confirm, TABS};
use crate::artifacts::{Artifact, Kind, author_name, now, when};
use crate::controls::{self, ButtonKind, Choice, ContextMenuExt as _, MenuItem};
use crate::settings;
use crate::theme::{self, Palette};
use crate::i18n::{tr, tr_with};

/// The narrowest a card of the grid is.
const CARD_MIN: f32 = 220.;
/// The widest the gallery's column is.
const COLUMN_MAX: f32 = 1180.;

pub fn render(shell: &mut Shell, p: &Palette, window: &mut Window, cx: &mut Context<Shell>) -> AnyElement {
    let colored = provider::colored(cx);
    let st = &shell.artifacts;
    let visible = st.visible(cx);
    let now = now();
    let searching = !st.search.read(cx).value().trim().is_empty() || st.filter.is_some() || st.tab != 0;
    let cards: Vec<AnyElement> = if st.list_mode {
        visible.iter().enumerate().map(|(i, a)| row(p, a, i, i + 1 == visible.len(), now, colored, cx)).collect()
    } else {
        visible.iter().enumerate().map(|(i, a)| card(p, a, i, now, colored, st.thumbs.get(&a.id).cloned(), cx)).collect()
    };
    let count = visible.len();
    // as many columns as the room takes (the page's card lies right of the navigation pane)
    let nav = if settings::get(cx).sidebar_collapsed { 52. } else { 224. };
    let room = (f32::from(window.viewport_size().width) - nav - 20.).min(COLUMN_MAX) - 64.;
    let cols = ((room + 16.) / (CARD_MIN + 16.)).floor().clamp(1., 6.) as u16;
    let kind_cols = if room >= 6. * 132. + 5. * 12. { 6 } else { 3 };
    let list = if cards.is_empty() {
        empty(p, searching, cx)
    } else if st.list_mode {
        let rows = cards.into_iter().enumerate().flat_map(|(i, row)| [(i > 0).then(|| look::rule(p).into_any_element()), Some(row)]).flatten();
        controls::shell(p).overflow_hidden().on_key_down(controls::row_keys("artifact-row")).children(rows).into_any_element()
    } else {
        div().w_full().grid().grid_cols(cols).gap_4().children(cards).into_any_element()
    };
    let root = st.store.root().display().to_string();
    let settings = st.settings_open.then(|| settings_panel(p, root, cx));
    let confirm = match st.confirm.clone() {
        Some(Confirm::Reset) => Some(reset_dialog(p, cx)),
        Some(Confirm::Trash(id)) => st.items.iter().find(|a| a.id == id).map(|a| a.meta.title.clone()).map(|title| trash_dialog(p, id, &title, cx)),
        _ => None,
    };
    let notice = notice(shell, p);
    let column = v_flex()
        .w_full()
        .max_w(px(COLUMN_MAX))
        .px_8()
        .pt(px(28.))
        .pb(px(72.))
        .gap_5()
        .child(toolbar(shell, p, cx))
        .children(settings)
        .child(
            v_flex()
                .gap_3()
                .child(div().text_sm().font_weight(FontWeight::SEMIBOLD).child(tr("Create something new")))
                .child(div().w_full().grid().grid_cols(kind_cols).gap_3().children(Kind::GALLERY.iter().map(|k| tile(p, *k, cx)))),
        )
        .child(
            v_flex()
                .gap_3()
                .child(
                    h_flex()
                        .gap_2()
                        .items_center()
                        .child(div().text_sm().font_weight(FontWeight::SEMIBOLD).child(if searching { tr("Results") } else { tr("Recent") }))
                        .child(look::meta(p, count.to_string())),
                )
                .child(list),
        );
    div()
        .relative()
        .size_full()
        // (items_start: the column keeps its own height and scrolls, rather than squeezing the cards)
        .child(controls::scroll_area(div().id("artifact-gallery").size_full().overflow_y_scroll().flex().justify_center().items_start().child(column)))
        .children(notice.map(|n| div().absolute().bottom(px(16.)).left_0().right_0().flex().justify_center().child(n)))
        .children(confirm)
        .into_any_element()
}

/// The title, the tabs, the search, the filter, the grid or list, the settings and tr("New").
fn toolbar(shell: &Shell, p: &Palette, cx: &mut Context<Shell>) -> AnyElement {
    let st = &shell.artifacts;
    let shell_ref = cx.entity().downgrade();
    let tab_names = TABS.map(tr);
    let tabs = controls::tabs("artifact-tabs", p, &tab_names, st.tab, move |i, _, cx| {
        let _ = shell_ref.update(cx, |this, cx| {
            this.artifacts.tab = i;
            cx.notify();
        });
    });
    let filter_label = st.filter.map_or(tr("All kinds"), Kind::plural);
    let mut choices = vec![Choice { label: tr("All kinds").into(), icon: Some(L::LayoutGrid), selected: st.filter.is_none() }];
    choices.extend(Kind::ALL.iter().map(|k| Choice { label: k.plural().into(), icon: Some(k.icon()), selected: st.filter == Some(*k) }));
    let filter = controls::menu_button("artifact-filter", p, filter_label, choices, act_pick(cx, |this, i| this.artifacts.filter = i.checked_sub(1).map(|i| Kind::ALL[i])), cx);
    let new_kinds = [Kind::Document, Kind::Slides, Kind::Sheet, Kind::Design, Kind::Data, Kind::Whiteboard, Kind::Markdown, Kind::Code];
    let new_choices = new_kinds.iter().map(|k| Choice::new(k.one()).icon(k.icon())).collect();
    let shell_new = cx.entity().downgrade();
    let new = controls::menu_button(
        "artifact-new",
        p,
        tr("New"),
        new_choices,
        move |i, window, cx| {
            let _ = shell_new.update(cx, |this, cx| {
                this.artifacts.create(new_kinds[i], window, cx);
                cx.notify();
            });
        },
        cx,
    );
    let list_mode = st.list_mode;
    v_flex()
        .gap_4()
        .child(
            h_flex()
                .gap_3()
                .items_center()
                .child(div().flex_1().text_size(rems(28. / 13. * 0.875)).font_weight(FontWeight::SEMIBOLD).child(tr("Artifacts")))
                .child(controls::bar_button("artifact-settings", p, L::Settings, tr("Artifacts settings"), act(cx, |this, _| this.artifacts.settings_open = !this.artifacts.settings_open)))
                .child(new),
        )
        .child(
            h_flex()
                .gap_3()
                .items_center()
                .flex_wrap()
                .child(tabs)
                .child(div().flex_1())
                .child(controls::with_field_edge(
                    p,
                    h_flex()
                        .w(px(260.))
                        .h(px(32.))
                        .pl_2()
                        .gap_1()
                        .items_center()
                        .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
                        .bg(p.field_bg)
                        .child(Icon::new(L::Search).size(px(14.)).text_color(p.text_tertiary))
                        .child(div().flex_1().min_w_0().child(gpui_kit::component::input::Input::new(&st.search).appearance(false).cleanable(true).context_menu(crate::field_menu!(st.search)))),
                    &st.search,
                    false,
                ))
                .child(filter)
                .child(controls::tabs_icons(
                    "artifact-layout",
                    p,
                    &[(L::LayoutGrid, tr("Grid")), (L::List, tr("List"))],
                    usize::from(list_mode),
                    act_pick(cx, |this, i| this.artifacts.list_mode = i == 1),
                )),
        )
        .into_any_element()
}

/// A picker's handler that changes the shell by the index picked.
fn act_pick(cx: &Context<Shell>, change: impl Fn(&mut Shell, usize) + 'static) -> impl Fn(usize, &mut Window, &mut App) + 'static {
    let shell = cx.entity().downgrade();
    move |i, _, cx| {
        let _ = shell.update(cx, |this, cx| {
            change(this, i);
            cx.notify();
        });
    }
}

/// A tile of tr("Create something new").
fn tile(p: &Palette, kind: Kind, cx: &mut Context<Shell>) -> AnyElement {
    let (hover, ring) = (p.tile_hover, controls::focus_ring(p));
    let tile = v_flex()
        .id(("artifact-kind", kind as usize))
        .role(Role::Button)
        .aria_label(kind.plural())
        .min_w_0()
        .h(px(104.))
        .p_3()
        .gap_2()
        .justify_between()
        .rounded(theme::radius()).rounded_smoothing(theme::smoothing())
        .bg(p.tile_bg)
        .border_1()
        .border_color(p.divider)
        .cursor_pointer()
        .hover(move |s| s.bg(hover))
        .active(|s| s.opacity(0.85))
        .focus_visible(move |s| s.border_color(ring))
        .child(h_flex().justify_between().items_start().child(kind_mark(p, kind, 34.)).when(kind.beta(), |d| d.child(beta(p))))
        .child(div().text_sm().font_weight(FontWeight::MEDIUM).child(kind.plural()))
        .on_click(handler(act_window(cx, move |this, window, cx| this.artifacts.create(kind, window, cx))));
    controls::tab_stop(tile).into_any_element()
}

/// The picture at the top of a card: the kind's hue in a soft wash, its icon, and a few lines that suggest the page.
fn thumbnail(p: &Palette, kind: Kind, h: f32) -> Div {
    let tone = look::tone(p, kind.hue());
    let line = |w: f32, strong: bool| div().h(px(if strong { 7. } else { 5. })).w(relative(w)).rounded_full().bg(if strong { look::alpha(tone.ink, 0.55) } else { look::alpha(tone.ink, 0.22) });
    div()
        .w_full()
        .h(px(h))
        .flex_shrink_0()
        .relative()
        .overflow_hidden()
        .bg(tone.wash)
        .child(
            v_flex()
                .absolute()
                .top(px(18.))
                .left(px(18.))
                .right(px(18.))
                .gap(px(7.))
                .child(line(0.55, true))
                .child(line(0.9, false))
                .child(line(0.75, false))
                .child(line(0.82, false)),
        )
        .child(div().absolute().bottom(px(10.)).right(px(12.)).child(Icon::new(kind.icon()).size(px(30.)).text_color(look::alpha(tone.ink, 0.7))))
}

/// What a card and a row are called: the artifact's title, and its kind.
fn named(a: &Artifact) -> String {
    format!("{}, {}", a.meta.title, a.meta.kind.one())
}

/// A card of the grid: its picture (the top of its page, taken by the preview, or a drawing of its kind), its title,
/// its kind and when it changed, who made it.
fn card(p: &Palette, a: &Artifact, i: usize, now: u64, colored: bool, thumb: Option<std::sync::Arc<RenderImage>>, cx: &mut Context<Shell>) -> AnyElement {
    let id = a.id.clone();
    let (hover, edge, ring) = (p.selection_border, p.divider, controls::focus_ring(p));
    let card = v_flex()
        .id(("artifact-card", i))
        .role(Role::Button)
        .aria_label(named(a))
        .min_w_0()
        .rounded(theme::radius()).rounded_smoothing(theme::smoothing())
        .bg(p.tile_bg)
        .border_1()
        .border_color(edge)
        .overflow_hidden()
        .cursor_pointer()
        .hover(move |s| s.border_color(hover))
        .active(|s| s.opacity(0.9))
        .focus_visible(move |s| s.border_color(ring))
        .child(match thumb {
            Some(image) => div()
                .w_full()
                .h(px(118.))
                .flex_shrink_0()
                .overflow_hidden()
                .border_b_1()
                .border_color(p.divider)
                .child(img(ImageSource::Render(image)).size_full().object_fit(ObjectFit::Cover))
                .into_any_element(),
            None => thumbnail(p, a.meta.kind, 118.).into_any_element(),
        })
        .child(
            h_flex()
                .px_3()
                .py(px(10.))
                .gap_2()
                .items_center()
                .child(
                    v_flex()
                        .flex_1()
                        .min_w_0()
                        .child(div().text_sm().font_weight(FontWeight::MEDIUM).truncate().child(a.meta.title.clone()))
                        .child(look::meta(p, format!("{} · {}", a.meta.kind.one(), when(a.updated(), now))).truncate()),
                )
                .child(author(p, a.last_author(), 20., colored)),
        )
        .on_click(handler(act_window(cx, move |this, window, cx| this.artifacts.open(&id, window, cx))))
        .context_menu(card_menu(cx, &a.id));
    controls::tab_stop(card).into_any_element()
}

/// A row of the list, `last` when none follows.
fn row(p: &Palette, a: &Artifact, i: usize, last: bool, now: u64, colored: bool, cx: &mut Context<Shell>) -> AnyElement {
    let id = a.id.clone();
    let (hover, ring) = (p.hover, controls::focus_ring(p));
    let n = a.texts.len();
    let row = h_flex()
        .id(("artifact-row", i))
        .role(Role::Button)
        .aria_label(named(a))
        .h(px(52.))
        .px_3()
        .gap_3()
        .items_center()
        // (the card cuts what it holds square: the rows at its ends follow its corners)
        .when(i == 0, |d| d.rounded_t(theme::radius()))
        .when(last, |d| d.rounded_b(theme::radius()))
        .rounded_smoothing(theme::smoothing())
        .border_1()
        .border_color(transparent_black())
        .cursor_pointer()
        .hover(move |s| s.bg(hover))
        .focus_visible(move |s| s.border_color(ring))
        .child(kind_mark(p, a.meta.kind, 30.))
        .child(div().flex_1().min_w_0().text_sm().font_weight(FontWeight::MEDIUM).truncate().child(a.meta.title.clone()))
        .child(div().w(px(150.)).child(look::meta(p, a.meta.kind.one())))
        .child(div().w(px(90.)).child(look::meta(p, if n > 1 { tr_with("{n} versions", &[("n", &n)]) } else { tr_with("{n} version", &[("n", &n)]) })))
        .child(div().w(px(110.)).child(look::meta(p, when(a.updated(), now))))
        .child(h_flex().w(px(90.)).gap_2().items_center().child(author(p, a.last_author(), 18., colored)).child(look::meta(p, author_name(a.last_author()).to_string())))
        .on_click(handler(act_window(cx, move |this, window, cx| this.artifacts.open(&id, window, cx))))
        .context_menu(card_menu(cx, &a.id));
    controls::tab_stop(row).into_any_element()
}

/// What the gallery says when nothing is to show.
fn empty(p: &Palette, searching: bool, cx: &mut Context<Shell>) -> AnyElement {
    let (title, text) = if searching {
        (tr("No artifact matches"), tr("Try another word, another kind or the “All” tab."))
    } else {
        (tr("No artifact yet"), tr("Pick a kind above, or ask an agent for one."))
    };
    controls::panel(p)
        .items_center()
        .py_8()
        .child(Icon::new(L::Sparkles).size(px(22.)).text_color(p.text_tertiary))
        .child(div().text_sm().font_weight(FontWeight::MEDIUM).child(title))
        .child(div().text_xs().text_color(p.text_secondary).child(text))
        .when(searching, |d| {
            d.child(controls::button_of("artifact-clear-search", p, ButtonKind::Standard, Some(L::X), tr("Show all"), act_window(cx, |this, window, cx| {
                this.artifacts.tab = 0;
                this.artifacts.filter = None;
                this.artifacts.search.update(cx, |s, cx| s.set_value("", window, cx));
            })))
        })
        .into_any_element()
}

/// The settings of the artifacts: the CDNs, the folder, the examples.
fn settings_panel(p: &Palette, root: String, cx: &mut Context<Shell>) -> AnyElement {
    let cdns = settings::get(cx).artifact_cdns;
    let panel = controls::shell(p)
        .child(controls::card_body(
            p,
            L::Globe,
            tr("Public libraries").into(),
            Some(tr("Pages may load scripts, styles and fonts from cdnjs, jsDelivr and unpkg, and images from the web. Off, a page reaches only itself and its attachments.").into()),
            Some(controls::switch("artifact-cdns", p, cdns, move |_, cx| settings::update(cx, |s| s.artifact_cdns = !cdns))),
        ))
        .child(look::rule(p))
        .child(controls::card_body(
            p,
            L::FolderOpen,
            tr("Artifacts folder").into(),
            Some(root.into()),
            Some(controls::button("artifact-open-root", p, tr("Open"), act(cx, |this, cx| this.artifacts.open_folder(cx)))),
        ))
        .child(look::rule(p))
        .child(controls::card_body(
            p,
            L::RotateCcw,
            tr("Examples").into(),
            Some(tr("Writes the example artifacts again as on the first launch. Yours do not change.").into()),
            Some(controls::button("artifact-reset", p, tr("Reset"), act(cx, |this, _| this.artifacts.confirm = Some(Confirm::Reset)))),
        ));
    controls::opened_by("artifact-settings", "artifact-cdns", panel.into_any_element())
}

/// The menu of a card or a row: open the artifact, open its folder, put it in the trash (after a question).
fn card_menu(cx: &Context<Shell>, id: &str) -> impl Fn(&mut Window, &mut App) -> Vec<MenuItem> + 'static {
    let open = {
        let id = id.to_string();
        Rc::new(act_window(cx, move |this, window, cx| this.artifacts.open(&id, window, cx)))
    };
    let folder = {
        let id = id.to_string();
        Rc::new(act(cx, move |this, cx| this.artifacts.open_folder_of(&id, cx)))
    };
    let trash = {
        let id = id.to_string();
        Rc::new(act(cx, move |this, _| this.artifacts.confirm = Some(Confirm::Trash(id.clone()))))
    };
    move |_, _| {
        let (open, folder, trash) = (open.clone(), folder.clone(), trash.clone());
        vec![
            MenuItem::new(tr("Open"), move |window, cx| open(window, cx)).icon(L::SquareArrowOutUpRight),
            MenuItem::new(tr("Open the folder"), move |window, cx| folder(window, cx)).icon(L::FolderOpen),
            MenuItem::separator(),
            MenuItem::new(tr("Move to the trash…"), move |window, cx| trash(window, cx)).icon(L::Trash),
        ]
    }
}

fn trash_dialog(p: &Palette, id: String, title: &str, cx: &mut Context<Shell>) -> AnyElement {
    let (cancel, trash) = (act(cx, |this, _| this.artifacts.confirm = None), act(cx, move |this, _| this.artifacts.trash(&id)));
    controls::confirm_dialog(
        p,
        &tr_with("Move “{title}” to the trash?", &[("title", &title)]),
        tr("Its folder goes into the artifacts' .corbeille folder, where you can take it back by hand."),
        tr("Cancel"),
        tr("Move to the trash"),
        ButtonKind::Primary,
        cancel,
        trash,
        cx,
    )
}

fn reset_dialog(p: &Palette, cx: &mut Context<Shell>) -> AnyElement {
    let (cancel, reset) = (act(cx, |this, _| this.artifacts.confirm = None), act(cx, |this, _| this.artifacts.reset_demo()));
    controls::confirm_dialog(
        p,
        tr("Reset the examples?"),
        tr("The example artifacts go back to how they started: their added versions and attachments are lost. Your own artifacts do not change."),
        tr("Cancel"),
        tr("Reset"),
        ButtonKind::Danger,
        cancel,
        reset,
        cx,
    )
}
