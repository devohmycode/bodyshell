//! The editor of an artifact: the list of the others at the left; a header with its title, its kind, its versions
//! and its actions; its body (the page as it reads, its code, or both side by side); the panel of its attachments;
//! the island where you ask the agent for a change, or keep or undo yours.
//!
//! An HTML page reads in the system's web view (`crate::artifacts::preview`). That view is native and draws over the
//! window: nothing GPUI draws may lie over it, so its island sits in a band under it, which grows for the toasts, and it
//! hides while a menu, a dialog or the divider's drag is under way.

use gpui_kit::assets::IconName as L;
use gpui_kit::component::input::{Editor, Input};
use gpui_kit::component::{Icon, h_flex, v_flex};
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::*;

use super::{author, handler, kind_mark};
use crate::ai::{look, markdown, provider};
use crate::app::{Shell, act, act_window};
use crate::artifacts::state::{Confirm, View};
use crate::artifacts::{Artifact, Attachment, author_name, now, store, when};
use crate::controls::{self, ButtonKind, ContextMenuExt as _, MenuItem, TreeRow};
use crate::settings;
use crate::theme::{self, Glass, Palette};
use crate::i18n::{self, tr, tr_with};

/// The narrowest either side of the side-by-side view may be, as a share of its width.
const SPLIT_MIN: f32 = 0.2;

pub fn render(shell: &mut Shell, p: &Palette, window: &mut Window, cx: &mut Context<Shell>) -> AnyElement {
    let colored = provider::colored(cx);
    shell.artifacts.preview.set_dark(p.dark, cx);
    let Some(a) = shell.artifacts.current().cloned() else { return div().into_any_element() };
    let st = &shell.artifacts;
    let html = a.is_html();
    // the page in the web view: the island goes under it, in a band of its own
    let banded = html && st.view != View::Code;
    let island = island(shell, p, cx);
    let island = if banded {
        let band = div().flex_shrink_0().w_full().min_h(controls::toasts_reach(cx) + px(6.)).px_4().pt_1().pb_3();
        band.flex().items_end().justify_center().child(island)
    } else {
        div().absolute().bottom(px(16.)).left_0().right_0().px_4().flex().justify_center().child(island)
    };
    let panel = shell.artifacts.attachments_open.then(|| attachments(shell, p, &a, cx));
    let dialog = confirm_dialog(shell, p, &a, cx);
    let header = header(shell, p, &a, colored, cx);
    let body = body(shell, p, &a, window, cx);
    let list = list(shell, p, colored, cx);
    let shell_ref = cx.entity().downgrade();
    let drop_ref = cx.entity().downgrade();
    let (drop_wash, dragging) = (look::alpha(p.accent, 0.08), shell.artifacts.dragging);
    let bounds = shell.artifacts.split_bounds.clone();
    let move_ref = cx.entity().downgrade();
    let up_ref = cx.entity().downgrade();
    h_flex()
        .size_full()
        .items_start()
        // a press outside the web view gives the keyboard back to the window
        .capture_any_mouse_down(move |_, _, cx| {
            let _ = shell_ref.update(cx, |this, cx| this.artifacts.preview.give_back_focus(cx));
        })
        // files dropped on the editor (the web view takes those dropped on the page itself)
        .on_drop::<ExternalPaths>(move |paths, window, cx| {
            let paths = paths.paths().to_vec();
            let _ = drop_ref.update(cx, |this, cx| {
                this.artifacts.attach_paths(paths, false, window, cx);
                cx.notify();
            });
        })
        .drag_over::<ExternalPaths>(move |s, _, _, _| s.bg(drop_wash))
        // the side-by-side divider's drag
        .when(dragging, |d| {
            d.cursor_col_resize()
                .on_mouse_move(move |e: &MouseMoveEvent, _, cx| {
                    let b = bounds.get();
                    if b.size.width <= px(0.) {
                        return;
                    }
                    let share = ((e.position.x - b.origin.x) / b.size.width).clamp(SPLIT_MIN, 1. - SPLIT_MIN);
                    let _ = move_ref.update(cx, |this, cx| {
                        this.artifacts.split = share;
                        cx.notify();
                    });
                })
                .on_mouse_up(MouseButton::Left, move |_, _, cx| {
                    let _ = up_ref.update(cx, |this, cx| {
                        this.artifacts.dragging = false;
                        cx.notify();
                    });
                })
        })
        .child(list)
        .child(
            v_flex()
                .flex_1()
                .min_w_0()
                .h_full()
                .relative()
                .child(header)
                .child(h_flex().flex_1().min_h_0().w_full().items_start().child(div().flex_1().min_w_0().h_full().flex().flex_col().child(body)).children(panel))
                .child(island),
        )
        .children(dialog)
        .into_any_element()
}

/// The artifacts, the one open lit, under a way back to the gallery.
fn list(shell: &Shell, p: &Palette, colored: bool, cx: &mut Context<Shell>) -> AnyElement {
    let st = &shell.artifacts;
    let now = now();
    let rows = st.items.iter().map(|a| {
        let id = a.id.clone();
        let face = h_flex()
            .py(px(4.))
            .gap_2()
            .items_center()
            .child(kind_mark(p, a.meta.kind, 28.))
            .child(
                v_flex()
                    .flex_1()
                    .min_w_0()
                    .child(div().text_sm().font_weight(FontWeight::MEDIUM).truncate().child(a.meta.title.clone()))
                    .child(look::meta(p, format!("{} · {}", a.meta.kind.one(), when(a.updated(), now))).truncate()),
            )
            .child(author(p, a.last_author(), 16., colored));
        let open = act_window(cx, move |this, window, cx| this.artifacts.open(&id, window, cx));
        TreeRow::new(a.id.clone(), a.meta.title.clone(), face, open).chosen(st.open.as_deref() == Some(a.id.as_str()))
    });
    let rows = rows.collect();
    v_flex()
        .w(px(250.))
        .h_full()
        .flex_shrink_0()
        .border_r_1()
        .border_color(p.divider)
        .child(
            h_flex().p_2().child(controls::button_of("artifact-back", p, ButtonKind::Subtle, Some(L::ArrowLeft), tr("Artifacts"), act(cx, |this, cx| this.artifacts.close(cx)))),
        )
        .child(controls::scroll_area(div().id("artifact-side-list").flex_1().min_h_0().overflow_y_scroll().px_2().pb_2().child(controls::tree("artifact-side", p, tr("Artifacts"), rows))))
        .into_any_element()
}

/// The open artifact's bar: its title (a click renames it), its version (a menu of them all), whether you changed
/// it, what the page said; the views; the attachments, the browser, the folder, copy, download, the trash.
fn header(shell: &Shell, p: &Palette, a: &Artifact, colored: bool, cx: &mut Context<Shell>) -> AnyElement {
    let st = &shell.artifacts;
    let edited = st.edited(cx);
    let html = a.is_html();
    let version = st.version.min(a.meta.versions.len().saturating_sub(1));
    let who = a.meta.versions.get(version).map_or(a.meta.by.as_str(), |v| v.author.as_str());
    let newest = version + 1 >= a.meta.versions.len();
    let (hover, focus) = (p.secondary_hover, controls::focus_ring(p));
    let version_name = tr_with("Version {n} of {total}", &[("n", &(version + 1)), ("total", &a.meta.versions.len())]);
    let version_button = h_flex()
        .id("version-button")
        .role(Role::Button)
        .aria_label(version_name.clone())
        .aria_expanded(st.version_menu)
        .h(px(28.))
        .pl(px(3.))
        .pr(px(7.))
        .border_1()
        .border_color(transparent_black())
        .focus_visible(move |s| s.border_color(focus))
        .gap_2()
        .items_center()
        .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
        .bg(p.secondary_bg)
        .cursor_pointer()
        .hover(move |s| s.bg(hover))
        .child(author(p, who, 20., colored))
        .child(div().text_xs().font_weight(FontWeight::MEDIUM).whitespace_nowrap().child(version_name))
        .child(Icon::new(L::ChevronDown).size(px(12.)).text_color(p.text_secondary))
        .on_click(handler(act(cx, |this, _| this.artifacts.version_menu = !this.artifacts.version_menu)));
    let menu = st.version_menu.then(|| version_menu(p, a, version, colored, cx));
    let title: AnyElement = if st.renaming {
        let face = h_flex()
            .w(px(260.))
            .h(px(28.))
            .px_1()
            .items_center()
            .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
            .bg(p.field_bg)
            .child(Input::new(&st.title_input).appearance(false).context_menu(crate::field_menu!(st.title_input)));
        // (the title takes the keyboard back once it is written)
        controls::opened_by("artifact-title", ElementId::View(st.title_input.entity_id()), controls::with_field_edge(p, face, &st.title_input, false))
    } else {
        let title = v_flex()
            .id("artifact-title")
            .role(Role::Button)
            .aria_label(a.meta.title.clone())
            .aria_description(tr("Rename"))
            .min_w_0()
            .max_w(px(330.))
            // (room for the ring round the words, which keep their place)
            .mx(px(-5.))
            .px(px(4.))
            .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
            .border_1()
            .border_color(transparent_black())
            .focus_visible(move |s| s.border_color(focus))
            .cursor_pointer()
            .child(
                h_flex()
                    .gap_1()
                    .items_center()
                    .child(div().text_sm().font_weight(FontWeight::SEMIBOLD).truncate().child(a.meta.title.clone()))
                    .child(Icon::new(L::Pencil).size(px(11.)).text_color(p.text_tertiary)),
            )
            .child(look::meta(p, if a.meta.kind == crate::artifacts::Kind::Markdown { a.meta.kind.one().to_string() } else { format!("{} · {}", a.meta.kind.one(), a.lang_name()) }))
            .tooltip(|w, cx| gpui_kit::component::tooltip::Tooltip::new(tr("Rename")).build(w, cx))
            .on_click(handler(act_window(cx, |this, window, cx| this.artifacts.start_rename(window, cx))));
        controls::tab_stop(title).into_any_element()
    };
    let views: &[(L, &'static str)] = if html { &[(L::Eye, tr("Preview")), (L::Code, tr("Code")), (L::Columns2, tr("Side by side"))] } else { &[(L::Eye, tr("Preview")), (L::Code, tr("Code"))] };
    let chosen = match st.view {
        View::Preview => 0,
        View::Code => 1,
        View::Split => 2,
    };
    let shell_ref = cx.entity().downgrade();
    let view_picker = controls::tabs_icons("artifact-view", p, views, chosen, move |i, _, cx| {
        let _ = shell_ref.update(cx, |this, cx| {
            this.artifacts.view = [View::Preview, View::Code, View::Split][i.min(2)];
            cx.notify();
        });
    });
    // typing in the page: for a page whose blocks are marked data-edit
    let typing_on = st.preview.typing();
    let typing = (html && st.view != View::Code && st.preview.live() && (typing_on || crate::artifacts::source::editables(&st.text(cx)) > 0)).then(|| {
        let (lit, edge, hover) = (p.selection, if typing_on { p.selection_border } else { transparent_black() }, p.secondary_hover);
        let typing = h_flex()
            .id("artifact-typing")
            .role(Role::Button)
            .aria_label(tr("Type in the preview"))
            .aria_toggled(if typing_on { Toggled::True } else { Toggled::False })
            .h(px(28.))
            .px(px(7.))
            .border_1()
            .border_color(edge)
            .focus_visible(move |s| s.border_color(focus))
            .gap_1()
            .items_center()
            .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
            .cursor_pointer()
            .when(typing_on, |d| d.bg(lit))
            .when(!typing_on, |d| d.hover(move |s| s.bg(hover)))
            .child(Icon::new(L::PenLine).size(px(14.)).text_color(if typing_on { p.accent } else { p.text_secondary }))
            .child(div().text_xs().text_color(if typing_on { p.text } else { p.text_secondary }).child(tr("Type in the preview")))
            .tooltip(move |w, cx| {
                let text = if typing_on { tr("Back to reading") } else { tr("Type the text of the blocks marked data-edit right in the page; it goes back into the code") };
                gpui_kit::component::tooltip::Tooltip::new(text).build(w, cx)
            })
            .on_click(handler(act(cx, move |this, _| this.artifacts.set_typing(!typing_on))));
        controls::tab_stop(typing)
    });
    let count = a.assets.len();
    let attachments_on = st.attachments_open;
    let (lit, edge) = (p.selection, if attachments_on { p.selection_border } else { transparent_black() });
    let clip = h_flex()
        .id("artifact-attachments")
        .role(Role::Button)
        .aria_label(tr("Attachments"))
        .aria_expanded(attachments_on)
        .h(px(28.))
        .px(px(7.))
        .border_1()
        .border_color(edge)
        .focus_visible(move |s| s.border_color(focus))
        .gap_1()
        .items_center()
        .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
        .cursor_pointer()
        .when(attachments_on, |d| d.bg(lit))
        .when(!attachments_on, |d| d.hover(move |s| s.bg(hover)))
        .child(Icon::new(L::Paperclip).size(px(14.)).text_color(p.text_secondary))
        .when(count > 0, |d| d.child(div().text_xs().text_color(p.text_secondary).child(count.to_string())))
        .tooltip(|w, cx| gpui_kit::component::tooltip::Tooltip::new(tr("Attachments")).build(w, cx))
        .on_click(handler(act(cx, |this, _| this.artifacts.attachments_open = !this.artifacts.attachments_open)));
    h_flex()
        .w_full()
        .h(px(52.))
        .flex_shrink_0()
        .px_4()
        .gap_3()
        .items_center()
        .border_b_1()
        .border_color(p.divider)
        .child(title)
        .child(div().relative().child(controls::tab_stop(version_button)).children(menu))
        .when(edited, |d| d.child(controls::badge(p, tr("Edited by you"))))
        .when(!newest && !edited, |d| d.child(look::meta(p, tr("Older version"))))
        .when(html, |d| {
            // what the page said last: a script error, or a message it sent
            d.when_some(st.preview.error.clone(), |d, e| {
                d.child(h_flex().min_w_0().max_w(px(300.)).gap_1().items_center().child(Icon::new(L::CircleAlert).size(px(13.)).text_color(p.danger)).child(div().min_w_0().truncate().text_xs().text_color(p.danger).child(e)))
            })
            .when_some(st.preview.message.clone(), |d, m| d.child(div().min_w_0().max_w(px(280.)).truncate().child(look::meta(p, tr_with("The page says: {m}", &[("m", &m)])))))
        })
        .child(div().flex_1())
        // (in the bar, not over the body: the web view would hide it)
        .children(notice_line(st, p))
        .children(typing)
        .child(view_picker)
        .child(controls::tab_stop(clip))
        .child(h_flex().gap(px(2.)).items_center().when(html, |d| {
            d.child(controls::bar_button("artifact-browser", p, L::ArrowUpRight, tr("Open in the browser"), act(cx, |this, cx| this.artifacts.open_in_browser(cx))))
        })
        .child(controls::bar_button("artifact-folder", p, L::FolderOpen, tr("Open the folder"), act(cx, |this, cx| this.artifacts.open_folder(cx))))
        .child(controls::bar_button("artifact-copy", p, L::Copy, tr("Copy the text"), act(cx, |this, cx| this.artifacts.copy(cx))))
        .child(controls::bar_button("artifact-download", p, L::Download, if html { tr("Download (a single HTML file)") } else { tr("Download") }, act_window(cx, |this, window, cx| this.artifacts.download(window, cx))))
        .child(controls::bar_button("artifact-delete", p, L::Trash, tr("Move to the trash"), act(cx, |this, _| this.artifacts.confirm = Some(Confirm::Delete)))))
        .into_any_element()
}

/// The word of the moment (an attachment joined, a version kept, a failure), short, in the bar.
fn notice_line(st: &crate::artifacts::state::ArtifactsState, p: &Palette) -> Option<AnyElement> {
    let (text, failure) = st.notice.clone()?;
    Some(
        h_flex()
            .id("artifact-notice")
            .min_w_0()
            .max_w(px(380.))
            .h(px(28.))
            .px_2()
            .gap_1()
            .items_center()
            .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
            .bg(look::alpha(if failure { p.danger } else { p.info }, 0.12))
            .child(Icon::new(if failure { L::CircleAlert } else { L::CircleCheck }).size(px(13.)).text_color(if failure { p.danger } else { p.info }))
            .child(div().min_w_0().truncate().text_xs().child(text.clone()))
            .tooltip(move |w, cx| gpui_kit::component::tooltip::Tooltip::new(text.clone()).build(w, cx))
            .into_any_element(),
    )
}

/// The menu of the versions, the newest first.
fn version_menu(p: &Palette, a: &Artifact, shown: usize, colored: bool, cx: &mut Context<Shell>) -> impl IntoElement + use<> {
    let (hover, ring) = (p.secondary_hover, controls::focus_ring(p));
    let now = now();
    let last = a.meta.versions.len().saturating_sub(1);
    let rows: Vec<AnyElement> = a
        .meta
        .versions
        .iter()
        .enumerate()
        .rev()
        .map(|(v, version)| {
            let on = v == shown;
            let name = tr_with("Version {n} · {author}", &[("n", &(v + 1)), ("author", &author_name(&version.author))]);
            let row = h_flex()
                .id(("version-row", v))
                .role(Role::ListBoxOption)
                .aria_label(name.clone())
                .aria_selected(on)
                .px(px(7.))
                .py(px(5.))
                .gap_2()
                .items_center()
                .rounded(px(6.))
                .border_1()
                .border_color(transparent_black())
                .cursor_pointer()
                .when(on, |d| d.bg(p.secondary_bg))
                .hover(move |s| s.bg(hover))
                .focus_visible(move |s| s.border_color(ring))
                .child(author(p, &version.author, 22., colored))
                .child(
                    v_flex()
                        .flex_1()
                        .child(div().text_sm().child(name))
                        .child(look::meta(p, format!("{}{}", when(version.at, now), if v == last { tr(" · the newest") } else { "" }))),
                )
                .when(on, |d| d.child(Icon::new(L::Check).size(px(14.)).text_color(p.accent)))
                .on_click(handler(act_window(cx, move |this, window, cx| this.artifacts.show_version(v, window, cx))));
            controls::tab_stop(row).into_any_element()
        })
        .collect();
    let menu = theme::glass(v_flex(), p, Glass::Menu)
        .id("version-menu")
        .role(Role::ListBox)
        .aria_label(tr("Versions"))
        .occlude()
        .absolute()
        .top(px(34.))
        .left_0()
        .w(px(270.))
        .max_h(px(360.))
        .overflow_y_scroll()
        .p_1()
        .rounded(theme::radius()).rounded_smoothing(theme::smoothing())
        .text_color(p.text)
        .child(div().px_2().pt_1().pb_1().text_xs().text_color(p.text_tertiary).child(tr("Versions")))
        .children(rows)
        .on_key_down(controls::row_keys("version-row"))
        .on_mouse_down_out(handler(act(cx, |this, _| this.artifacts.version_menu = false)));
    // (within what is drawn later: the panel's controls are then known to be in it)
    deferred(controls::opened_by("version-button", ("version-row", shown), controls::scroll_area(menu).into_any_element())).priority(1)
}

/// The body: the page as it reads, its code, or both.
fn body(shell: &mut Shell, p: &Palette, a: &Artifact, window: &mut Window, cx: &mut Context<Shell>) -> AnyElement {
    let covered = shell.artifacts.covers_preview() || shell.dialog_open || shell.commands.is_open() || shell.ai.consent.is_some() || controls::ui(cx).popup.is_some() || controls::ui(cx).context;
    let view = if a.is_html() { shell.artifacts.view } else if shell.artifacts.view == View::Split { View::Preview } else { shell.artifacts.view };
    let text = shell.artifacts.text(cx);
    let (doc, weak) = (shell.artifacts.doc.clone(), cx.entity().downgrade());
    let code = move || code_pane(doc.clone(), weak.clone());
    match view {
        View::Code => div().flex_1().min_h_0().w_full().p_3().pb(px(88.)).child(code()).into_any_element(),
        View::Preview => reading(shell, p, a, &text, covered, window, cx),
        View::Split => {
            let share = shell.artifacts.split;
            let cell = shell.artifacts.split_bounds.clone();
            let code = code();
            let page = reading(shell, p, a, &text, covered, window, cx);
            let hover = p.selection_border;
            let dragging = shell.artifacts.dragging;
            let start = cx.entity().downgrade();
            h_flex()
                .flex_1()
                .min_h_0()
                .w_full()
                .relative()
                .child(canvas(move |bounds, _, _| cell.set(bounds), |_, _, _, _| {}).absolute().top_0().left_0().size_full())
                .child(div().w(relative(share)).h_full().flex_shrink_0().pl_3().py_3().child(code))
                .child(
                    div()
                        .id("artifact-divider")
                        .w(px(12.))
                        .h_full()
                        .flex_shrink_0()
                        .flex()
                        .justify_center()
                        .cursor_col_resize()
                        .child(div().w(px(2.)).h_full().rounded_full().when(dragging, |d| d.bg(hover)).hover(move |s| s.bg(hover)))
                        .on_mouse_down(MouseButton::Left, move |_, _, cx| {
                            cx.stop_propagation();
                            let _ = start.update(cx, |this, cx| {
                                this.artifacts.dragging = true;
                                cx.notify();
                            });
                        }),
                )
                .child(div().flex_1().min_w_0().h_full().flex().flex_col().child(page))
                .into_any_element()
        }
    }
}

/// The code, to edit. A paste of an image or of files joins them to the artifact and puts them at the caret. Tab indents
/// the code: Escape takes the keyboard out of it (the window's root), and Tab then goes on.
fn code_pane(doc: Entity<gpui_kit::component::input::EditorState>, shell: WeakEntity<Shell>) -> AnyElement {
    let code = Editor::new(&doc)
        .h_full()
        .context_menu(crate::field_menu!(doc))
        .on_paste(move |item, window, cx| {
            // files first (copied in the file manager), then text (as it always pasted), then an image (a capture)
            let mut image = None;
            let mut has_text = false;
            for entry in item.entries() {
                match entry {
                    ClipboardEntry::ExternalPaths(paths) if !paths.paths().is_empty() => {
                        let paths = paths.paths().to_vec();
                        let shell = shell.clone();
                        // (after the paste: the editor is still busy with it)
                        window.defer(cx, move |window, cx| {
                            let _ = shell.update(cx, |this, cx| {
                                this.artifacts.attach_paths(paths, true, window, cx);
                                cx.notify();
                            });
                        });
                        return true;
                    }
                    ClipboardEntry::String(s) if !s.text().trim().is_empty() => has_text = true,
                    ClipboardEntry::Image(i) => image = Some(i.clone()),
                    _ => {}
                }
            }
            match image {
                Some(image) if !has_text => {
                    let shell = shell.clone();
                    window.defer(cx, move |window, cx| {
                        let _ = shell.update(cx, |this, cx| {
                            this.artifacts.attach_image(&image, window, cx);
                            cx.notify();
                        });
                    });
                    true
                }
                _ => false,
            }
        });
    controls::text_stop(&doc, |_| code).h_full().into_any_element()
}

/// The text as it reads: an HTML page in the web view, Markdown drawn by the app, code in a block.
fn reading(shell: &mut Shell, p: &Palette, a: &Artifact, text: &str, covered: bool, window: &mut Window, cx: &mut Context<Shell>) -> AnyElement {
    if a.is_html() {
        let cdns = settings::get(cx).artifact_cdns;
        let names = a.assets.iter().map(|x| x.name.clone()).collect();
        let st = &mut shell.artifacts;
        st.preview.set_page(&a.id, text, &a.dir, names, cdns);
        let view = st.preview.element(p, covered, window, cx);
        return div()
            .flex_1()
            .min_h_0()
            .w_full()
            .px_3()
            .pt_3()
            .child(div().size_full().p(px(1.)).rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing()).border_1().border_color(p.divider).bg(p.tile_bg).overflow_hidden().child(view))
            .into_any_element();
    }
    let source = if a.meta.lang == "markdown" { text.to_string() } else { format!("```{}\n{}\n```", a.meta.lang, text.trim_end()) };
    div()
        .id("artifact-reading")
        .flex_1()
        .min_h_0()
        .w_full()
        .overflow_y_scroll()
        .child(
            div().w_full().flex().justify_center().px_6().pt_6().pb(px(110.)).child(
                v_flex().w_full().max_w(px(720.)).p_8().rounded(theme::radius()).rounded_smoothing(theme::smoothing()).bg(p.tile_bg).border_1().border_color(p.divider).child(markdown::render(p, &source)),
            ),
        )
        .into_any_element()
}

/// The attachments panel: join files, and for each one insert it, rename it, open it, take it off.
fn attachments(shell: &Shell, p: &Palette, a: &Artifact, cx: &mut Context<Shell>) -> AnyElement {
    let st = &shell.artifacts;
    let hover = p.hover;
    let rows = a.assets.iter().enumerate().map(|(i, x)| {
        let renaming = st.renaming_asset.as_deref() == Some(x.name.as_str());
        let (insert, rename, open, remove) = (x.name.clone(), x.name.clone(), x.name.clone(), x.name.clone());
        let menu = asset_menu(cx, &x.name);
        let name: AnyElement = if renaming {
            let face = h_flex()
                .flex_1()
                .min_w_0()
                .h(px(26.))
                .px_1()
                .items_center()
                .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
                .bg(p.field_bg)
                .child(Input::new(&st.asset_input).appearance(false).context_menu(crate::field_menu!(st.asset_input)));
            controls::with_field_edge(p, face, &st.asset_input, false)
        } else {
            v_flex()
                .flex_1()
                .min_w_0()
                .child(div().text_sm().truncate().child(x.name.clone()))
                .child(look::meta(p, size_text(x.size)))
                .into_any_element()
        };
        h_flex()
            .id(("asset-row", i))
            .group("asset-row")
            .px_2()
            .py(px(6.))
            .gap_2()
            .items_center()
            .rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing())
            .hover(move |s| s.bg(hover))
            .child(asset_thumb(p, a, x))
            .child(name)
            .child(
                h_flex()
                    .gap(px(1.))
                    .child(controls::bar_button(("asset-insert", i), p, L::Plus, tr("Insert in the code"), act_window(cx, move |this, window, cx| this.artifacts.insert_asset(&insert, window, cx))))
                    .child(controls::bar_button(("asset-rename", i), p, L::Pencil, tr("Rename"), act_window(cx, move |this, window, cx| this.artifacts.start_asset_rename(&rename, window, cx))))
                    .child(controls::bar_button(("asset-open", i), p, L::ExternalLink, tr("Open"), act(cx, move |this, cx| this.artifacts.open_asset(&open, cx))))
                    .child(controls::bar_button(("asset-remove", i), p, L::X, tr("Remove"), act(cx, move |this, cx| this.artifacts.remove_asset(&remove, false, cx)))),
            )
            .context_menu(menu)
    });
    let panel = v_flex()
        .w(px(300.))
        .h_full()
        .flex_shrink_0()
        .border_l_1()
        .border_color(p.divider)
        .child(
            h_flex()
                .h(px(44.))
                .px_3()
                .gap_2()
                .items_center()
                .child(div().flex_1().text_sm().font_weight(FontWeight::SEMIBOLD).child(tr("Attachments")))
                .child(controls::bar_button("attachments-close", p, L::X, tr("Close"), act(cx, |this, _| this.artifacts.attachments_open = false))),
        )
        .child(
            v_flex()
                .px_3()
                .pb_3()
                .gap_2()
                .child(controls::button_of("attachments-pick", p, ButtonKind::Standard, Some(L::Upload), tr("Attach files…"), act_window(cx, |this, window, cx| this.artifacts.pick_files(window, cx))))
                .child(div().text_xs().text_color(p.text_tertiary).child(tr_with(
                    "Drop files on the editor or on the page, or paste an image in the code. A page names them assets/<name>. {mb} MB at most per file.",
                    &[("mb", &(store::MAX_ATTACHMENT / (1024 * 1024)))],
                ))),
        )
        .child(look::rule(p))
        .child(
            controls::scroll_area(div().id("attachments-list").flex_1().min_h_0().overflow_y_scroll().p_2().child(if a.assets.is_empty() {
                div().p_3().text_xs().text_color(p.text_tertiary).child(tr("No attachment.")).into_any_element()
            } else {
                v_flex().gap(px(2.)).children(rows).into_any_element()
            })),
        );
    controls::opened_by("artifact-attachments", "attachments-pick", panel.into_any_element())
}

/// A small picture of an attachment: the image itself, or an icon.
fn asset_thumb(p: &Palette, a: &Artifact, x: &Attachment) -> AnyElement {
    let frame = div().size(px(36.)).flex_shrink_0().rounded(px(6.)).overflow_hidden().bg(p.secondary_bg).border_1().border_color(p.divider).flex().items_center().justify_center();
    if store::mime_for(&x.name).starts_with("image/") {
        let path = a.dir.join("assets").join(&x.name);
        let fallback_color = p.text_tertiary;
        frame.child(img(path).size_full().object_fit(ObjectFit::Cover).with_fallback(move || Icon::new(L::Image).size(px(16.)).text_color(fallback_color).into_any_element())).into_any_element()
    } else {
        frame.child(Icon::new(L::File).size(px(16.)).text_color(p.text_tertiary)).into_any_element()
    }
}

/// A file's size as people read it: "820 B", "14 KB", "2.4 MB" (in French "820 o", "14 Ko", "2,4 Mo").
pub fn size_text(bytes: u64) -> String {
    match bytes {
        0..1_024 => tr_with("{n} B", &[("n", &bytes)]),
        1_024..1_048_576 => tr_with("{n} KB", &[("n", &((bytes + 512) / 1_024))]),
        _ => tr_with("{n} MB", &[("n", &i18n::decimal(format!("{:.1}", bytes as f64 / 1_048_576.)))]),
    }
}

/// The island at the foot: ask the agent for a change, or keep or undo yours.
fn island(shell: &Shell, p: &Palette, cx: &mut Context<Shell>) -> AnyElement {
    let st = &shell.artifacts;
    let edited = st.edited(cx);
    let claude = provider::find("claude");
    let colored = provider::colored(cx);
    let send_on = !st.ask.read(cx).value().trim().is_empty();
    theme::glass(h_flex(), p, Glass::Island)
        .occlude()
        .w(px(600.))
        .max_w_full()
        .h(px(48.))
        .pl_3()
        .pr_1()
        .gap_2()
        .items_center()
        .rounded_full()
        .text_color(p.text)
        .child(controls::toasts_above())
        .child(provider::mark(p, claude, 16., colored))
        .child(div().flex_1().min_w_0().child(controls::text_stop(&st.ask, |ask| Input::new(ask).appearance(false).context_menu(crate::field_menu!(st.ask)))))
        .when(edited, |d| {
            d.child(controls::button_of("doc-revert", p, ButtonKind::Subtle, Some(L::Undo2), tr("Revert"), act_window(cx, |this, window, cx| this.artifacts.revert(window, cx))))
                .child(controls::button_of("doc-save", p, ButtonKind::Primary, Some(L::Save), tr("Save"), act(cx, |this, cx| this.artifacts.save(cx))))
        })
        .when(!edited, |d| {
            let send = div()
                .id("ask-send")
                .role(Role::Button)
                .aria_label(tr("Send"))
                .size(px(36.))
                .flex_shrink_0()
                .rounded_full()
                .border_1()
                .border_color(transparent_black())
                .flex()
                .items_center()
                .justify_center()
                .cursor_pointer()
                .bg(if send_on { p.primary_bg } else { p.secondary_bg })
                .child(Icon::new(L::ArrowUp).size(px(16.)).text_color(if send_on { p.primary_text } else { p.text_tertiary }))
                .on_click(handler(act_window(cx, |this, window, cx| this.artifacts.ask_agent(window, cx))));
            d.child(controls::tab_stop(controls::ringed(send, p, send_on.then_some((p.primary_bg, p.primary_text)))))
        })
        .into_any_element()
}

/// The menu of an attachment's row: the same actions as its buttons.
fn asset_menu(cx: &Context<Shell>, name: &str) -> impl Fn(&mut Window, &mut App) -> Vec<MenuItem> + 'static {
    let n = name.to_string();
    let insert = std::rc::Rc::new(act_window(cx, { let n = n.clone(); move |this, window, cx| this.artifacts.insert_asset(&n, window, cx) }));
    let open = std::rc::Rc::new(act(cx, { let n = n.clone(); move |this, cx| this.artifacts.open_asset(&n, cx) }));
    let rename = std::rc::Rc::new(act_window(cx, { let n = n.clone(); move |this, window, cx| this.artifacts.start_asset_rename(&n, window, cx) }));
    let remove = std::rc::Rc::new(act(cx, move |this, cx| this.artifacts.remove_asset(&n, false, cx)));
    move |_, _| {
        let (insert, open, rename, remove) = (insert.clone(), open.clone(), rename.clone(), remove.clone());
        vec![
            MenuItem::new(tr("Insert in the code"), move |window, cx| insert(window, cx)).icon(L::Plus),
            MenuItem::new(tr("Open"), move |window, cx| open(window, cx)).icon(L::ExternalLink),
            MenuItem::new(tr("Rename"), move |window, cx| rename(window, cx)).icon(L::Pencil),
            MenuItem::separator(),
            MenuItem::new(tr("Remove"), move |window, cx| remove(window, cx)).icon(L::X).danger(),
        ]
    }
}

/// The dialog of the moment: putting the artifact in the trash, or taking off an attachment the page still names.
fn confirm_dialog(shell: &Shell, p: &Palette, a: &Artifact, cx: &mut Context<Shell>) -> Option<AnyElement> {
    let confirm = shell.artifacts.confirm.clone()?;
    let (title, text, label, kind) = match &confirm {
        Confirm::Delete => (
            tr_with("Move “{title}” to the trash?", &[("title", &a.meta.title)]),
            tr("Its folder goes into the artifacts' .corbeille folder, where you can take it back by hand."),
            tr("Move to the trash"),
            ButtonKind::Primary,
        ),
        Confirm::RemoveAsset(name) => (
            tr_with("Remove “{name}”?", &[("name", name)]),
            tr("A version or the text being edited still names it: the page will no longer show it."),
            tr("Remove"),
            ButtonKind::Danger,
        ),
        Confirm::Reset | Confirm::Trash(_) => return None,
    };
    let cancel = act(cx, |this, _| this.artifacts.confirm = None);
    let done = act(cx, move |this, cx| match &confirm {
        Confirm::RemoveAsset(name) => this.artifacts.remove_asset(name, true, cx),
        _ => this.artifacts.delete(cx),
    });
    Some(controls::confirm_dialog(p, &title, text, tr("Cancel"), label, kind, cancel, done, cx))
}

#[cfg(test)]
mod tests {
    use super::size_text;

    #[test]
    fn says_sizes() {
        assert_eq!(size_text(820), "820 B");
        assert_eq!(size_text(14 * 1024), "14 KB");
        assert_eq!(size_text(2_516_582), "2.4 MB");
    }
}
