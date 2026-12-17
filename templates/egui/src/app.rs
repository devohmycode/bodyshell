//! The shell: the title bar the app draws over a window without the system's frame, the navigation pane that folds
//! to its icons, and the page shown beside it. It holds the settings: a change is applied at once and written to
//! `settings.toml` ([`Shell::change`]).
//!
//! egui draws everything again at each frame, so the shell is one function, `ui` (called by eframe), which reads the
//! settings and the page and draws the three parts. The tests at the end drive the whole app with egui's own
//! harness, without a window.

use std::path::PathBuf;

use eframe::egui::{
    self, Align, Align2, Color32, CornerRadius, CursorIcon, FontId, Key, KeyboardShortcut, Layout, Margin, Modifiers,
    PointerButton, Rect, ResizeDirection, Role, Sense, Stroke, StrokeKind, UiBuilder, ViewportCommand, WidgetInfo,
    pos2, vec2,
};

use crate::i18n::{self, tr};
use crate::icons::{self, Icon};
use crate::pages;
use crate::settings::{self, Settings};
use crate::theme::{self, Look, NAV_FOLDED_W, NAV_W, PAGE_W, RADIUS, RADIUS_SM, ROW_H, TEXT_BODY, TITLEBAR_H};

/// The keys that fold and unfold the navigation pane: Ctrl+B (Cmd+B on macOS).
const FOLD: KeyboardShortcut = KeyboardShortcut::new(Modifiers::COMMAND, Key::B);
/// Width of a button of the window (minimize, maximize, close).
const WINDOW_BUTTON_W: f32 = 46.0;
/// How far from the window's edge the pointer resizes it, and how long its corners are.
const EDGE: f32 = 4.0;
const CORNER: f32 = 12.0;

/// A page of the app.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
pub enum Page {
    Home,
    // @bodyshell:if gallery
    Components,
    // @bodyshell:end
    Appearance,
    About,
}

impl Page {
    /// The pages at the top of the navigation pane.
    pub const MAIN: &[Page] = &[
        // (from top to bottom)
        Page::Home,
        // @bodyshell:if gallery
        Page::Components,
        // @bodyshell:end
    ];
    /// The pages at the foot of the navigation pane.
    pub const FOOTER: &[Page] = &[Page::Appearance, Page::About];

    pub fn title(self) -> &'static str {
        match self {
            Page::Home => tr("Home"),
            // @bodyshell:if gallery
            Page::Components => tr("Components"),
            // @bodyshell:end
            Page::Appearance => tr("Appearance"),
            Page::About => tr("About"),
        }
    }

    fn icon(self) -> Icon {
        match self {
            Page::Home => Icon::Home,
            // @bodyshell:if gallery
            Page::Components => Icon::Components,
            // @bodyshell:end
            Page::Appearance => Icon::Appearance,
            Page::About => Icon::About,
        }
    }
}

/// The app: its settings, the page on screen, and what each page keeps between two frames.
pub struct Shell {
    pub settings: Settings,
    /// The settings folder; none on a system with no configuration folder (nothing is saved then).
    pub dir: Option<PathBuf>,
    pub page: Page,
    commands: Option<(String, usize)>,
    animation_times: [(egui::Theme, f32); 2],
    appearance: pages::appearance::State,
    // @bodyshell:if gallery
    gallery: pages::gallery::State,
    // @bodyshell:end
}

impl Shell {
    /// The app as it starts with the settings of `dir` (where changes are saved), shown in `ctx`.
    pub fn new(ctx: &egui::Context, dir: Option<PathBuf>) -> Self {
        let settings = settings::load(dir.as_deref());
        let shell = Self {
            // (what each page keeps between two frames)
            appearance: pages::appearance::State::new(&settings),
            // @bodyshell:if gallery
            gallery: pages::gallery::State::default(),
            // @bodyshell:end
            settings,
            dir,
            page: Page::Home,
            commands: None,
            animation_times: [egui::Theme::Light, egui::Theme::Dark].map(|t| (t, ctx.style_of(t).animation_time)),
        };
        shell.apply(ctx, shell.settings.reduce_motion);
        shell
    }

    /// Shows the settings: the language of the texts, and the look in egui's style.
    fn apply(&self, ctx: &egui::Context, motion_changed: bool) {
        i18n::set(self.settings.language);
        theme::apply(ctx, self.settings.theme.preference(), self.settings.accent());
        if motion_changed {
            for (theme, duration) in self.animation_times {
                ctx.style_mut_of(theme, |style| {
                    style.animation_time = if self.settings.reduce_motion { 0.0 } else { duration };
                });
            }
        }
    }

    /// Changes the settings with `f`. When they did change, they are applied at once and written to `settings.toml`.
    pub fn change(&mut self, ctx: &egui::Context, f: impl FnOnce(&mut Settings)) {
        let before = self.settings.clone();
        f(&mut self.settings);
        if self.settings == before {
            return;
        }
        self.apply(ctx, before.reduce_motion != self.settings.reduce_motion);
        ctx.request_repaint();
        if let Some(dir) = &self.dir
            && let Err(e) = settings::save(dir, &self.settings)
        {
            log::warn!("settings: could not save in {}: {e}", dir.display());
        }
    }

    /// The title bar: the button that folds the pane, the app's mark and name, and the window's buttons. The bar
    /// moves the window, and a double click on it maximizes the window or restores it.
    fn title_bar(&mut self, ui: &mut egui::Ui, look: &Look, frame: &eframe::Frame) {
        let panel = egui::Panel::top("title_bar")
            .exact_size(TITLEBAR_H)
            .show_separator_line(false)
            .frame(egui::Frame::new().fill(look.p.background));
        panel.show(ui, |ui| {
            let bar = ui.max_rect();
            let mac = cfg!(target_os = "macos");
            let maximized = ui.input(|i| i.viewport().maximized == Some(true));
            // (added first, so that it lies under the buttons: a press on a button stays the button's)
            let grip = ui.interact(bar, ui.scope_id().with("grip"), Sense::CLICK | Sense::DRAG);
            if grip.double_clicked() {
                ui.send_viewport_cmd(ViewportCommand::Maximized(!maximized));
            } else if grip.drag_started_by(PointerButton::Primary) {
                ui.send_viewport_cmd(ViewportCommand::StartDrag);
            }

            let row = |rect: Rect| UiBuilder::new().max_rect(rect).layout(Layout::left_to_right(Align::Center));
            ui.scope_builder(row(bar), |ui| {
                ui.spacing_mut().item_spacing.x = 0.0;
                if mac {
                    // macOS keeps its own buttons, at the left: the bar centres them and leaves them room
                    frame.set_traffic_lights_position(ui.ctx(), bar.y_range(), 14.0);
                    ui.add_space(74.0);
                }
                let folded = self.settings.sidebar_collapsed;
                let fold = if folded { tr("Open the pane") } else { tr("Fold the pane") };
                let hint = format!("{fold} ({})", ui.ctx().format_shortcut(&FOLD));
                if bar_button(ui, look, Icon::Menu, fold, NAV_FOLDED_W, false).on_hover_text(hint).clicked() {
                    self.change(ui.ctx(), |s| s.sidebar_collapsed = !folded);
                }
                mark(ui, look, 18.0);
                ui.add_space(10.0);
                // (not selectable: a drag on the name moves the window, as anywhere on the bar)
                ui.add(egui::Label::new(crate::APP_NAME).selectable(false));
            });
            if mac {
                return;
            }

            // the window's buttons, at the right end of the bar, in the order Tab goes through them
            let buttons = Rect::from_min_max(pos2(bar.right() - 3.0 * WINDOW_BUTTON_W, bar.top()), bar.max);
            ui.scope_builder(row(buttons), |ui| {
                ui.spacing_mut().item_spacing.x = 0.0;
                let window_button = |ui: &mut egui::Ui, icon: Icon, name: &str, command: ViewportCommand| {
                    let closes = command == ViewportCommand::Close;
                    if bar_button(ui, look, icon, name, WINDOW_BUTTON_W, closes).on_hover_text(name).clicked() {
                        ui.send_viewport_cmd(command);
                    }
                };
                window_button(ui, Icon::Minimize, tr("Minimize"), ViewportCommand::Minimized(true));
                if maximized {
                    window_button(ui, Icon::Restore, tr("Restore down"), ViewportCommand::Maximized(false));
                } else {
                    window_button(ui, Icon::Maximize, tr("Maximize"), ViewportCommand::Maximized(true));
                }
                window_button(ui, Icon::Close, tr("Close"), ViewportCommand::Close);
            });
        });
    }

    /// The navigation pane: the pages, by their icon and their name, or by their icon alone when it is folded.
    fn navigation(&mut self, ui: &mut egui::Ui, look: &Look) {
        let frame = egui::Frame::new().fill(look.p.background).inner_margin(Margin::symmetric(6, 4));
        let side = |name: &'static str, width: f32| {
            egui::Panel::left(name).exact_size(width).resizable(false).show_separator_line(false).frame(frame)
        };
        let mut unfolded = !self.settings.sidebar_collapsed;
        let mut go = None;
        egui::Panel::show_switched(
            ui,
            &mut unfolded,
            side("navigation_folded", NAV_FOLDED_W),
            side("navigation", NAV_W),
            |ui, unfolded| {
                ui.spacing_mut().item_spacing.y = 4.0;
                let mut rows = |ui: &mut egui::Ui, pages: &[Page]| {
                    for page in pages {
                        let row = nav_row(ui, look, *page, self.page == *page, unfolded);
                        row.context_menu(|ui| {
                            if let Some(target) = commands(ui, "", None, false) {
                                go = Some(target);
                                ui.close();
                            }
                        });
                        if row.clicked() {
                            go = Some(*page);
                        }
                    }
                };
                rows(ui, Page::MAIN);
                // the foot of the pane, laid out downwards so that Tab follows what the eye sees
                let foot = Page::FOOTER.len() as f32 * (ROW_H + 4.0);
                ui.add_space((ui.available_height() - foot).max(0.0));
                rows(ui, Page::FOOTER);
            },
        );
        if let Some(page) = go {
            self.page = page;
        }
        self.change(ui.ctx(), |s| s.sidebar_collapsed = !unfolded);
    }

    /// The page, on its sheet: a column that scrolls, as wide as [`PAGE_W`] at most.
    fn content(&mut self, ui: &mut egui::Ui, look: &Look) {
        let sheet = egui::Frame::new()
            .fill(look.p.content)
            .stroke(Stroke::new(1.0, look.p.border))
            .corner_radius(CornerRadius { nw: RADIUS, ..CornerRadius::ZERO })
            // (the right margin keeps the scroll bar clear of the edge that resizes the window)
            .inner_margin(Margin { left: 28, right: 6, top: 20, bottom: 0 });
        egui::CentralPanel::default().frame(sheet).show(ui, |ui| {
            egui::ScrollArea::vertical().id_salt(self.page).auto_shrink(false).show(ui, |ui| {
                ui.set_max_width((ui.available_width() - 22.0).min(PAGE_W));
                match self.page {
                    Page::Home => pages::home::show(ui, look, self),
                    // @bodyshell:if gallery
                    Page::Components => pages::gallery::show(ui, look, &mut self.gallery),
                    // @bodyshell:end
                    Page::Appearance => {
                        let mut state = std::mem::take(&mut self.appearance);
                        pages::appearance::show(ui, look, self, &mut state);
                        self.appearance = state;
                    }
                    Page::About => pages::about::show(ui, look, self),
                }
                ui.add_space(24.0);
            });
        });
    }
}

fn commands(ui: &mut egui::Ui, query: &str, mut cursor: Option<&mut usize>, submit: bool) -> Option<Page> {
    let query = query.trim().to_lowercase();
    let pages: Vec<_> = Page::MAIN.iter().chain(Page::FOOTER).copied()
        .filter(|page| page.title().to_lowercase().contains(&query)).collect();
    if pages.is_empty() {
        ui.label(tr("No matches"));
        return None;
    }
    if let Some(index) = cursor.as_deref_mut() {
        let count = pages.len();
        if ui.input(|i| i.key_pressed(Key::ArrowDown)) {
            *index = (*index + 1) % count;
        } else if ui.input(|i| i.key_pressed(Key::ArrowUp)) {
            *index = (*index + count - 1) % count;
        }
    }
    for (index, page) in pages.into_iter().enumerate() {
        let selected = cursor.as_deref() == Some(&index);
        if ui.add(egui::Button::new(page.title()).selected(selected)).clicked() || (selected && submit) {
            return Some(page);
        }
    }
    None
}

impl eframe::App for Shell {
    /// What the window shows before the first frame: the palette's background.
    fn clear_color(&self, visuals: &egui::Visuals) -> [f32; 4] {
        visuals.panel_fill.to_normalized_gamma_f32()
    }

    fn ui(&mut self, ui: &mut egui::Ui, frame: &mut eframe::Frame) {
        theme::choose(ui.ctx(), self.settings.theme.preference());
        let look = Look::current(ui.ctx(), self.settings.accent());
        ui.painter().rect_filled(ui.max_rect(), 0, look.p.background);
        if self.commands.is_none() && ui.input_mut(|i| i.consume_shortcut(&FOLD)) {
            self.change(ui.ctx(), |s| s.sidebar_collapsed = !s.sidebar_collapsed);
        }
        self.title_bar(ui, &look, frame);
        self.navigation(ui, &look);
        self.content(ui, &look);
        resize_edges(ui);
        let open = ui.input_mut(|i| i.consume_shortcut(&KeyboardShortcut::new(Modifiers::COMMAND, Key::K)));
        if open {
            self.commands = Some((String::new(), 0));
        }
        if let Some((query, cursor)) = &mut self.commands {
            let modal = egui::Modal::new(ui.scope_id().with("navigation_commands"))
                .frame(egui::Frame::popup(ui.style()).fill(look.p.content))
                .show(ui.ctx(), |ui| {
                    let label = ui.heading(tr("Navigation"));
                    let input = ui.text_edit_singleline(query).labelled_by(label.id);
                    if open {
                        input.request_focus();
                    }
                    if input.changed() {
                        *cursor = 0;
                    }
                    let submit = input.lost_focus() && ui.input(|i| i.key_pressed(Key::Enter));
                    commands(ui, query, Some(cursor), submit)
                });
            if let Some(page) = modal.inner {
                self.page = page;
                self.commands = None;
                ui.ctx().request_repaint();
            } else if modal.should_close() {
                self.commands = None;
            }
        }
    }
}

/// The app's mark: its initial on a square of the accent.
pub fn mark(ui: &mut egui::Ui, look: &Look, size: f32) {
    let (rect, _) = ui.allocate_exact_size(vec2(size, size), Sense::hover());
    if ui.is_rect_visible(rect) {
        let initial: String = crate::APP_NAME.chars().take(1).flat_map(char::to_uppercase).collect();
        ui.painter().rect_filled(rect, (size / 4.0) as u8, look.accent.fill);
        let font = FontId::proportional(size * 0.62);
        ui.painter().text(rect.center(), Align2::CENTER_CENTER, initial, font, look.accent.on_fill);
    }
}

/// A button of the title bar: an icon as tall as the bar. `closes` gives it the danger colour under the pointer.
fn bar_button(ui: &mut egui::Ui, look: &Look, icon: Icon, name: &str, width: f32, closes: bool) -> egui::Response {
    let (rect, response) = ui.allocate_exact_size(vec2(width, TITLEBAR_H), Sense::click());
    response.widget_info(|| WidgetInfo::labeled(Role::Button, ui.is_enabled(), name));
    if ui.is_rect_visible(rect) {
        let p = &look.p;
        let pressed = response.is_pointer_button_down_on();
        let (fill, colour) = match (response.hovered() || pressed, closes) {
            (true, true) => (p.danger, theme::readable_on(p.danger)),
            (true, false) => (if pressed { p.control_pressed } else { p.control_hover }, p.text),
            (false, _) => (Color32::TRANSPARENT, p.text),
        };
        ui.painter().rect_filled(rect, 0, fill);
        if response.has_focus() {
            let ring = Stroke::new(1.5, look.accent.text);
            ui.painter().rect_stroke(rect.shrink(3.0), RADIUS_SM, ring, StrokeKind::Inside);
        }
        icons::paint(ui.painter(), rect, icon, colour);
    }
    response
}

/// A row of the navigation pane: the page's icon and, when the pane is unfolded, its name. The page on screen is
/// marked with a bar of the accent.
fn nav_row(ui: &mut egui::Ui, look: &Look, page: Page, current: bool, unfolded: bool) -> egui::Response {
    let title = page.title();
    let (rect, response) = ui.allocate_exact_size(vec2(ui.available_width(), ROW_H), Sense::click());
    response.widget_info(|| WidgetInfo::selected(Role::Tab, ui.is_enabled(), current, title));
    if ui.is_rect_visible(rect) {
        let p = &look.p;
        let painter = ui.painter();
        let fill = if response.is_pointer_button_down_on() {
            p.control_pressed
        } else if response.hovered() || current {
            p.control_hover
        } else {
            Color32::TRANSPARENT
        };
        painter.rect_filled(rect, RADIUS_SM, fill);
        if current {
            let bar = Rect::from_center_size(pos2(rect.left() + 1.5, rect.center().y), vec2(3.0, 16.0));
            painter.rect_filled(bar, 2, look.accent.fill);
        }
        if response.has_focus() {
            painter.rect_stroke(rect, RADIUS_SM, Stroke::new(1.5, look.accent.text), StrokeKind::Inside);
        }
        // the icon where the folded pane shows it, so that it does not move when the pane folds
        let icon = Rect::from_min_size(rect.min, vec2(NAV_FOLDED_W - 12.0, ROW_H));
        icons::paint(painter, icon, page.icon(), p.text);
        if unfolded {
            let at = pos2(icon.right() + 4.0, rect.center().y);
            painter.text(at, Align2::LEFT_CENTER, title, FontId::proportional(TEXT_BODY), p.text);
        }
    }
    if unfolded { response } else { response.on_hover_text(title) }
}

/// The edges of the window: a window without the system's frame has none to resize it by, so the app gives it
/// eight zones (four sides, four corners) where the pointer becomes an arrow and a press starts resizing.
fn resize_edges(ui: &mut egui::Ui) {
    let (maximized, fullscreen) =
        ui.input(|i| (i.viewport().maximized == Some(true), i.viewport().fullscreen == Some(true)));
    // (macOS keeps the system's frame, which resizes the window itself)
    if cfg!(target_os = "macos") || maximized || fullscreen {
        return;
    }
    for (i, (direction, rect, cursor)) in edges(ui.ctx().viewport_rect()).into_iter().enumerate() {
        let edge = ui.interact(rect, ui.scope_id().with(("edge", i)), Sense::DRAG).on_hover_and_drag_cursor(cursor);
        if edge.drag_started_by(PointerButton::Primary) {
            ui.send_viewport_cmd(ViewportCommand::BeginResize(direction));
        }
    }
}

/// The zones of [`resize_edges`] for a window: the sides, then the corners, which lie over the ends of the sides.
fn edges(window: Rect) -> [(ResizeDirection, Rect, CursorIcon); 8] {
    let (min, max) = (window.min, window.max);
    let zone = |x: (f32, f32), y: (f32, f32)| Rect::from_min_max(pos2(x.0, y.0), pos2(x.1, y.1));
    let (across, down) = ((min.x, max.x), (min.y, max.y));
    let (left, right) = ((min.x, min.x + EDGE), (max.x - EDGE, max.x));
    let (top, bottom) = ((min.y, min.y + EDGE), (max.y - EDGE, max.y));
    let (west, east) = ((min.x, min.x + CORNER), (max.x - CORNER, max.x));
    let (north, south) = ((min.y, min.y + CORNER), (max.y - CORNER, max.y));
    [
        (ResizeDirection::North, zone(across, top), CursorIcon::ResizeNorth),
        (ResizeDirection::South, zone(across, bottom), CursorIcon::ResizeSouth),
        (ResizeDirection::West, zone(left, down), CursorIcon::ResizeWest),
        (ResizeDirection::East, zone(right, down), CursorIcon::ResizeEast),
        (ResizeDirection::NorthWest, zone(west, north), CursorIcon::ResizeNorthWest),
        (ResizeDirection::NorthEast, zone(east, north), CursorIcon::ResizeNorthEast),
        (ResizeDirection::SouthWest, zone(west, south), CursorIcon::ResizeSouthWest),
        (ResizeDirection::SouthEast, zone(east, south), CursorIcon::ResizeSouthEast),
    ]
}

#[cfg(test)]
mod tests {
    use std::path::Path;

    use eframe::egui::accesskit::Toggled;
    use eframe::egui::{Event, ViewportId};
    use egui_kittest::Harness;
    use egui_kittest::kittest::{NodeT as _, Queryable as _};

    use super::*;
    use crate::i18n::Lang;
    use crate::settings::ThemePref;

    /// The size of the window in the tests: tall enough to show a whole page, so that a click reaches any control.
    const WINDOW: egui::Vec2 = vec2(1100.0, 4400.0);

    /// The app as it starts with the settings of `dir`, driven by egui's harness instead of a window.
    fn launch(dir: &Path) -> Harness<'static, Shell> {
        let dir = dir.to_path_buf();
        // (short frames, so that two clicks in a row make a double click)
        let harness = Harness::builder().with_size(WINDOW).with_step_dt(0.05);
        harness.build_eframe(move |cc| Shell::new(&cc.egui_ctx, Some(dir)))
    }

    /// Opens a page from the navigation pane.
    fn open(harness: &mut Harness<'_, Shell>, page: &str) {
        harness.get_by_role_and_label(Role::Tab, page).click();
        harness.run();
    }

    fn click(harness: &mut Harness<'_, Shell>, role: Role, name: &str) {
        harness.get_by_role_and_label(role, name).click();
        harness.run();
    }

    fn press(harness: &mut Harness<'_, Shell>, key: Key) {
        harness.key_press(key);
        harness.run();
    }

    /// Whether the widget with this role and name is on, selected or open.
    fn is_on(harness: &Harness<'_, Shell>, role: Role, name: &str) -> bool {
        harness.get_by_role_and_label(role, name).accesskit_node().toggled() == Some(Toggled::True)
    }

    /// Whether a text is on screen.
    fn shows(harness: &Harness<'_, Shell>, text: &str) -> bool {
        harness.query_all_by_label(text).next().is_some()
    }

    /// The settings file, as it is on the disk.
    fn saved(dir: &Path) -> String {
        std::fs::read_to_string(settings::file_in(dir)).unwrap_or_default()
    }

    /// What the app asked of the window at the last frame (`Minimized(true)`, `StartDrag`…).
    fn asked(harness: &Harness<'_, Shell>) -> Vec<String> {
        harness.output().viewport_output[&ViewportId::ROOT].commands.iter().map(|c| format!("{c:?}")).collect()
    }

    /// A press or a release of the mouse's main button at a point.
    fn button(harness: &Harness<'_, Shell>, pos: egui::Pos2, pressed: bool) {
        harness.event(Event::PointerButton {
            pos,
            button: PointerButton::Primary,
            pressed,
            modifiers: Modifiers::NONE,
        });
    }

    #[test]
    fn cancelling_navigation_preserves_the_page_and_reopening_dispatches_once() {
        let dir = settings::temp_dir("navigation");
        let mut harness = launch(&dir);
        harness.key_press_modifiers(Modifiers::COMMAND, Key::K);
        harness.run();
        assert!(harness.state().commands.is_some());
        press(&mut harness, Key::Escape);
        assert!(harness.state().commands.is_none());
        assert_eq!(harness.state().page, Page::Home);
        harness.key_press_modifiers(Modifiers::COMMAND, Key::K);
        harness.run();
        click(&mut harness, Role::Button, "About");
        assert_eq!(harness.state().page, Page::About);
        assert!(harness.state().commands.is_none());
        open(&mut harness, "Appearance");
        click(&mut harness, Role::Switch, "Reduce motion");
        assert!(harness.state().settings.reduce_motion);
        harness.key_press_modifiers(Modifiers::COMMAND, Key::K);
        harness.run();
        press(&mut harness, Key::ArrowUp);
        press(&mut harness, Key::Enter);
        assert_eq!(harness.state().page, Page::About);
        assert!(harness.state().commands.is_none());
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn the_shell_shows_its_pages_and_the_pane_folds() {
        let dir = settings::temp_dir("shell");
        let mut harness = launch(&dir);
        assert!(shows(&harness, "Welcome to Bodyshell"));
        assert!(is_on(&harness, Role::Tab, "Home"));
        for page in ["Appearance", "About", "Home"] {
            open(&mut harness, page);
            assert!(is_on(&harness, Role::Tab, page), "{page} is not marked as the page on screen");
        }
        open(&mut harness, "About");
        assert!(harness.query_by_role_and_label(Role::Heading, "About").is_some(), "a page's title is a heading");
        assert!(harness.query_by_role_and_label(Role::Heading, "Technical stack").is_some());
        assert!(shows(&harness, &format!("Version {}", env!("CARGO_PKG_VERSION"))));
        // a button of a page opens another page
        open(&mut harness, "Home");
        click(&mut harness, Role::Button, "Open Appearance");
        assert!(is_on(&harness, Role::Tab, "Appearance"));

        // the pane folds to its icons by its button, and the fold is kept
        let width = |harness: &Harness<'_, Shell>| harness.get_by_role_and_label(Role::Tab, "Home").rect().width();
        let unfolded = width(&harness);
        click(&mut harness, Role::Button, "Fold the pane");
        assert!(harness.state().settings.sidebar_collapsed);
        assert!(width(&harness) < unfolded / 2.0, "the pane did not fold");
        assert!(saved(&dir).contains("sidebar_collapsed = true"));
        // folded, a page still opens by its icon
        open(&mut harness, "About");
        assert!(is_on(&harness, Role::Tab, "About"));
        // it unfolds by its keys, Ctrl+B
        harness.key_press_modifiers(Modifiers::COMMAND, Key::B);
        harness.run();
        assert!(!harness.state().settings.sidebar_collapsed);
        assert_eq!(width(&harness), unfolded);
        assert!(saved(&dir).contains("sidebar_collapsed = false"));
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn the_keyboard_goes_through_the_shell_in_the_order_of_the_eye() {
        let dir = settings::temp_dir("keyboard");
        let mut harness = launch(&dir);
        let order = [
            // Tab from nothing: the title bar from left to right, then the pane from top to bottom
            (Role::Button, "Fold the pane"),
            (Role::Button, "Minimize"),
            (Role::Button, "Maximize"),
            (Role::Button, "Close"),
            (Role::Tab, "Home"),
            // @bodyshell:if gallery
            (Role::Tab, "Components"),
            // @bodyshell:end
            (Role::Tab, "Appearance"),
            (Role::Tab, "About"),
        ];
        // (macOS keeps the system's own window buttons, which are not the app's to focus)
        let systems = |name: &str| cfg!(target_os = "macos") && ["Minimize", "Maximize", "Close"].contains(&name);
        for (role, name) in order.into_iter().filter(|(_, name)| !systems(name)) {
            press(&mut harness, Key::Tab);
            assert!(harness.get_by_role_and_label(role, name).is_focused(), "Tab did not reach {name}");
        }
        // Enter opens the page that has the focus; Space presses a button
        press(&mut harness, Key::Enter);
        assert!(is_on(&harness, Role::Tab, "About"));
        harness.get_by_role_and_label(Role::Button, "Fold the pane").focus();
        harness.run();
        press(&mut harness, Key::Space);
        assert!(harness.state().settings.sidebar_collapsed);
        assert!(harness.get_by_role_and_label(Role::Button, "Open the pane").is_focused());
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn the_title_bar_moves_and_sizes_the_window() {
        let dir = settings::temp_dir("window");
        let mut harness = launch(&dir);
        // the window's buttons ask the window (the harness has none, so nothing happens next); macOS keeps its own
        let mac = cfg!(target_os = "macos");
        for (name, command) in [("Minimize", "Minimized(true)"), ("Maximize", "Maximized(true)"), ("Close", "Close")] {
            if mac {
                assert!(harness.query_by_role_and_label(Role::Button, name).is_none(), "{name}");
                continue;
            }
            harness.get_by_role_and_label(Role::Button, name).click();
            harness.step();
            assert_eq!(asked(&harness), [command], "{name}");
        }

        // a drag on the bar moves the window; a double click maximizes it
        let bar = pos2(500.0, TITLEBAR_H / 2.0);
        harness.hover_at(bar);
        button(&harness, bar, true);
        harness.hover_at(bar + vec2(40.0, 10.0));
        harness.step();
        assert_eq!(asked(&harness), ["StartDrag"]);
        button(&harness, bar + vec2(40.0, 10.0), false);
        harness.run();
        for pressed in [true, false, true, false] {
            button(&harness, bar, pressed);
        }
        harness.step();
        assert_eq!(asked(&harness), ["Maximized(true)"]);

        // near an edge the pointer becomes an arrow, and a press starts resizing; on macOS the system's frame does it
        let east = pos2(WINDOW.x - 2.0, 600.0);
        harness.hover_at(east);
        harness.run();
        if mac {
            assert_ne!(harness.output().platform_output.cursor_icon, CursorIcon::ResizeEast);
            let _ = std::fs::remove_dir_all(&dir);
            return;
        }
        assert_eq!(harness.output().platform_output.cursor_icon, CursorIcon::ResizeEast);
        button(&harness, east, true);
        harness.step();
        assert_eq!(asked(&harness), ["BeginResize(East)"]);
        button(&harness, east, false);
        let corner = pos2(WINDOW.x - 2.0, WINDOW.y - 2.0);
        harness.hover_at(corner);
        button(&harness, corner, true);
        harness.step();
        assert_eq!(asked(&harness), ["BeginResize(SouthEast)"]);
        button(&harness, corner, false);
        harness.run();

        // a maximized window has no edge to drag, and its button restores it
        harness.input_mut().viewports.get_mut(&ViewportId::ROOT).unwrap().maximized = Some(true);
        harness.hover_at(east);
        harness.run();
        assert_ne!(harness.output().platform_output.cursor_icon, CursorIcon::ResizeEast);
        harness.get_by_role_and_label(Role::Button, "Restore down").click();
        harness.step();
        assert_eq!(asked(&harness), ["Maximized(false)"]);
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn a_changed_setting_is_found_at_the_next_launch() {
        let dir = settings::temp_dir("next-launch");
        {
            let mut harness = launch(&dir);
            assert_eq!(harness.state().settings, Settings::default());
            open(&mut harness, "Appearance");
            assert!(is_on(&harness, Role::RadioButton, "System"));
            click(&mut harness, Role::RadioButton, "Dark");
            assert_eq!(harness.ctx.theme(), egui::Theme::Dark);
            click(&mut harness, Role::RadioButton, "Purple");
        }
        // the file, read back
        let text = saved(&dir);
        assert!(text.contains("theme = \"dark\""), "{text}");
        assert!(text.contains("accent_color = \"#8764B8\""), "{text}");

        let mut harness = launch(&dir);
        assert_eq!(harness.state().settings.theme, ThemePref::Dark);
        assert_eq!(harness.state().settings.accent_color, "#8764B8");
        assert_eq!(harness.ctx.theme(), egui::Theme::Dark);
        let look = Look::new(true, theme::parse_hex("#8764B8"));
        assert_eq!(harness.ctx.global_style().visuals.selection.bg_fill, look.accent.soft);
        open(&mut harness, "Appearance");
        assert!(is_on(&harness, Role::RadioButton, "Dark"));
        assert!(is_on(&harness, Role::RadioButton, "Purple"));
        // light again: egui follows at once
        click(&mut harness, Role::RadioButton, "Light");
        assert_eq!(harness.ctx.theme(), egui::Theme::Light);
        assert_eq!(harness.ctx.global_style().visuals.panel_fill, theme::Palette::light().background);
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn two_apps_do_not_share_their_settings() {
        let (one, other) = (settings::temp_dir("one-app"), settings::temp_dir("other-app"));
        let mut harness = launch(&one);
        open(&mut harness, "Appearance");
        click(&mut harness, Role::RadioButton, "Light");
        assert!(saved(&one).contains("theme = \"light\""));
        // the other folder is untouched, and an app started on it has the defaults
        assert!(!settings::file_in(&other).exists());
        assert_eq!(launch(&other).state().settings, Settings::default());
        for dir in [one, other] {
            let _ = std::fs::remove_dir_all(dir);
        }
    }

    #[test]
    fn the_interface_speaks_french_once_chosen() {
        let dir = settings::temp_dir("french");
        let mut harness = launch(&dir);
        open(&mut harness, "Appearance");
        click(&mut harness, Role::ComboBox, "Language of the interface");
        harness.get_by_label("Français").click();
        harness.run();
        assert_eq!(harness.state().settings.language, Lang::Fr);
        assert!(harness.query_by_role_and_label(Role::Tab, "Home").is_none());
        assert!(is_on(&harness, Role::Tab, "Apparence"));
        assert!(shows(&harness, "Thème et couleurs"));
        assert!(saved(&dir).contains("language = \"fr\""));
        let pages = [
            // every page draws in French: the harness panics on a character the fonts lack
            "À propos",
            // @bodyshell:if gallery
            "Composants",
            // @bodyshell:end
            "Accueil",
        ];
        for page in pages {
            open(&mut harness, page);
            assert!(is_on(&harness, Role::Tab, page));
        }
        assert!(shows(&harness, "Bienvenue dans Bodyshell"));

        // found again at the next launch, and English comes back by the same list
        drop(harness);
        let mut harness = launch(&dir);
        assert!(shows(&harness, "Bienvenue dans Bodyshell"));
        open(&mut harness, "Apparence");
        click(&mut harness, Role::ComboBox, "Langue de l'interface");
        harness.get_by_label("English").click();
        harness.run();
        assert!(is_on(&harness, Role::Tab, "Appearance"));
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn the_accent_takes_a_colour_and_refuses_anything_else() {
        let dir = settings::temp_dir("accent");
        let mut harness = launch(&dir);
        open(&mut harness, "Appearance");
        assert!(is_on(&harness, Role::RadioButton, "Theme's own colour"));
        let refusal = "This is not a colour: write it as #RRGGBB, for example #8764B8.";

        // a colour typed in the field, then Enter
        harness.get_by_role_and_label(Role::TextInput, "Custom colour").focus();
        harness.run();
        harness.get_by_role_and_label(Role::TextInput, "Custom colour").type_text("#8764b8");
        harness.run();
        press(&mut harness, Key::Enter);
        assert_eq!(harness.state().settings.accent_color, "#8764B8");
        assert!(is_on(&harness, Role::RadioButton, "Purple"), "the offered colour that was typed is marked");
        assert!(!shows(&harness, refusal));

        // anything else is refused, and says why
        harness.get_by_role_and_label(Role::TextInput, "Custom colour").focus();
        harness.run();
        harness.get_by_role_and_label(Role::TextInput, "Custom colour").type_text(" or so");
        harness.run();
        press(&mut harness, Key::Enter);
        assert_eq!(harness.state().settings.accent_color, "#8764B8");
        assert!(shows(&harness, refusal));

        // an offered colour, by the arrows: the choice follows them
        harness.get_by_role_and_label(Role::RadioButton, "Purple").focus();
        harness.run();
        press(&mut harness, Key::ArrowLeft);
        assert_eq!(harness.state().settings.accent_color, "#0078D4");
        assert!(is_on(&harness, Role::RadioButton, "Blue"));
        assert!(!shows(&harness, refusal));
        // the arrows stay among the colours: up goes back too, to the theme's own colour, and chooses it
        press(&mut harness, Key::ArrowUp);
        assert!(harness.get_by_role_and_label(Role::RadioButton, "Theme's own colour").is_focused());
        assert_eq!(harness.state().settings.theme, ThemePref::System);
        assert_eq!(harness.state().settings.accent_color, "");
        assert!(saved(&dir).contains("accent_color = \"\""));
        // the colours are one stop of Tab: the next one is the field of the custom colour
        press(&mut harness, Key::Tab);
        assert!(harness.get_by_role_and_label(Role::TextInput, "Custom colour").is_focused());
        // a click chooses again
        click(&mut harness, Role::RadioButton, "Blue");
        assert_eq!(harness.state().settings.accent_color, "#0078D4");
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn restoring_the_defaults_asks_first_and_keeps_the_language_and_the_pane() {
        let dir = settings::temp_dir("restore");
        let chosen = Settings {
            theme: ThemePref::Dark,
            accent_color: "#D13438".into(),
            reduce_motion: false,
            language: Lang::Fr,
            sidebar_collapsed: true,
        };
        settings::save(&dir, &chosen).unwrap();
        let mut harness = launch(&dir);
        open(&mut harness, "Apparence");
        let question = "Rétablir l'apparence par défaut ?";

        // cancelled: nothing changes
        click(&mut harness, Role::Button, "Rétablir");
        assert!(shows(&harness, question));
        click(&mut harness, Role::Button, "Annuler");
        assert!(!shows(&harness, question));
        assert_eq!(harness.state().settings, chosen);

        // the focus on the safe answer, Tab to the action, then Enter
        click(&mut harness, Role::Button, "Rétablir");
        assert!(harness.get_by_role_and_label(Role::Button, "Annuler").is_focused());
        press(&mut harness, Key::Tab);
        press(&mut harness, Key::Enter);
        assert!(!shows(&harness, question));
        assert_eq!(harness.state().settings, chosen.restored());
        assert_eq!(
            settings::load(Some(&dir)),
            Settings { language: Lang::Fr, sidebar_collapsed: true, ..Settings::default() }
        );
        assert!(is_on(&harness, Role::RadioButton, "Système"));
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn every_page_draws_in_both_modes() {
        // (the harness checks at each step that every control has a name and every character a glyph)
        for theme in [ThemePref::Light, ThemePref::Dark] {
            let dir = settings::temp_dir("modes");
            settings::save(&dir, &Settings { theme, ..Settings::default() }).unwrap();
            let mut harness = launch(&dir);
            let dark = theme == ThemePref::Dark;
            assert_eq!(harness.ctx.theme() == egui::Theme::Dark, dark);
            assert_eq!(harness.ctx.global_style().visuals.panel_fill, theme::Palette::of(dark).background);
            for page in Page::MAIN.iter().chain(Page::FOOTER) {
                open(&mut harness, page.title());
                assert_eq!(harness.state().page, *page);
            }
            let _ = std::fs::remove_dir_all(&dir);
        }
    }
    // @bodyshell:if gallery

    #[test]
    fn every_component_of_the_gallery_works_with_the_keyboard_and_the_mouse() {
        let dir = settings::temp_dir("gallery");
        let mut harness = launch(&dir);
        open(&mut harness, "Components");
        let focus = |harness: &mut Harness<'_, Shell>, role: Role, name: &str| {
            harness.get_by_role_and_label(role, name).focus();
            harness.run();
        };

        // buttons: a click, then Enter and Space on the one that has the focus; a disabled one stays out of reach
        assert!(shows(&harness, "No action yet"));
        click(&mut harness, Role::Button, "Standard");
        assert!(shows(&harness, "Last action: Standard"));
        focus(&mut harness, Role::Button, "Accent");
        press(&mut harness, Key::Enter);
        assert!(shows(&harness, "Last action: Accent"));
        press(&mut harness, Key::Tab);
        assert!(harness.get_by_role_and_label(Role::Button, "Delete").is_focused());
        press(&mut harness, Key::Space);
        assert!(shows(&harness, "Last action: Delete"));
        click(&mut harness, Role::Button, "Unavailable");
        assert!(shows(&harness, "Last action: Delete"));

        // the text field: the focus, then typing
        focus(&mut harness, Role::TextInput, "Your first name");
        harness.get_by_role_and_label(Role::TextInput, "Your first name").type_text("Ada");
        harness.run();
        assert!(shows(&harness, "Hello, Ada!"));

        // the check box and the switch: a click, then Space
        for (role, name) in [(Role::CheckBox, "Remind me"), (Role::Switch, "Notifications")] {
            let before = is_on(&harness, role, name);
            click(&mut harness, role, name);
            assert_eq!(is_on(&harness, role, name), !before, "{name}: click");
            focus(&mut harness, role, name);
            press(&mut harness, Key::Space);
            assert_eq!(is_on(&harness, role, name), before, "{name}: Space");
        }

        // radio buttons: a click, then the arrows; the group is one stop of Tab
        click(&mut harness, Role::RadioButton, "Roomy");
        assert!(is_on(&harness, Role::RadioButton, "Roomy"));
        focus(&mut harness, Role::RadioButton, "Roomy");
        press(&mut harness, Key::ArrowLeft);
        assert!(is_on(&harness, Role::RadioButton, "Regular"));
        assert!(!is_on(&harness, Role::RadioButton, "Roomy"));
        press(&mut harness, Key::Tab);
        assert!(harness.get_by_role_and_label(Role::ComboBox, "Status").is_focused(), "Tab left the group");

        // the combo box: opened by a click, a choice by a click; then opened by Enter, a choice by Enter
        let status = |harness: &Harness<'_, Shell>| harness.get_by_role_and_label(Role::ComboBox, "Status").value();
        assert_eq!(status(&harness).as_deref(), Some("Draft"));
        click(&mut harness, Role::ComboBox, "Status");
        harness.get_by_label("Published").click();
        harness.run();
        assert_eq!(status(&harness).as_deref(), Some("Published"));
        focus(&mut harness, Role::ComboBox, "Status");
        press(&mut harness, Key::Enter);
        focus(&mut harness, Role::Button, "In review");
        press(&mut harness, Key::Enter);
        assert_eq!(status(&harness).as_deref(), Some("In review"));

        // the slider: the arrows, then a click in its middle; the progress bar follows
        let level = "Level: 40 out of 100. The progress bar follows the slider.";
        assert!(shows(&harness, level));
        focus(&mut harness, Role::Slider, "Volume");
        press(&mut harness, Key::ArrowRight);
        assert!(shows(&harness, &level.replace("40", "41")));
        press(&mut harness, Key::ArrowLeft);
        press(&mut harness, Key::ArrowLeft);
        assert!(shows(&harness, &level.replace("40", "39")));
        // Page Up and Page Down by a tenth, Home and End to the ends
        press(&mut harness, Key::PageUp);
        assert!(shows(&harness, &level.replace("40", "49")));
        press(&mut harness, Key::End);
        assert!(shows(&harness, &level.replace("40", "100")));
        press(&mut harness, Key::Home);
        assert!(shows(&harness, &level.replace("40", "0")));
        click(&mut harness, Role::Slider, "Volume");
        assert!(shows(&harness, &level.replace("40", "50")));

        // the list: a click on a row, then the arrows, End and Home, and typing; Enter or a double click opens
        click(&mut harness, Role::ListBoxOption, "Sent");
        assert!(shows(&harness, "Selected: Sent"));
        focus(&mut harness, Role::ListBoxOption, "Sent");
        press(&mut harness, Key::ArrowDown);
        assert!(shows(&harness, "Selected: Archive"));
        assert!(is_on(&harness, Role::ListBoxOption, "Archive"));
        press(&mut harness, Key::End);
        assert!(shows(&harness, "Selected: Bin"));
        press(&mut harness, Key::Home);
        assert!(shows(&harness, "Selected: Inbox"));
        harness.get_by_role_and_label(Role::ListBox, "Folders").type_text("s");
        harness.run();
        assert!(shows(&harness, "Selected: Sent"));
        harness.get_by_role_and_label(Role::ListBox, "Folders").type_text("s");
        harness.run();
        assert!(shows(&harness, "Selected: Spam"));
        press(&mut harness, Key::Enter);
        assert!(harness.query_by_role_and_label(Role::Status, "Opened: Spam").is_some());
        let drafts = harness.get_by_role_and_label(Role::ListBoxOption, "Drafts");
        drafts.click();
        drafts.click();
        harness.run();
        assert!(harness.query_by_role_and_label(Role::Status, "Opened: Drafts").is_some());

        // tabs: a click, then the arrows; the row is one stop of Tab
        assert!(shows(&harness, "What the project is about, in a few lines."));
        click(&mut harness, Role::Tab, "Notes");
        assert!(shows(&harness, "What to remember for the next time."));
        focus(&mut harness, Role::Tab, "Notes");
        press(&mut harness, Key::ArrowLeft);
        assert!(shows(&harness, "What changed lately, the latest first."));
        press(&mut harness, Key::Tab);
        let in_the_row = ["Overview", "Activity", "Notes"];
        assert!(!in_the_row.iter().any(|tab| harness.get_by_role_and_label(Role::Tab, tab).is_focused()));

        // the dialog: opened by a click, closed by Escape; opened by Enter, confirmed by Enter
        click(&mut harness, Role::Button, "Reset the demo");
        assert!(shows(&harness, "Reset the demo?"));
        press(&mut harness, Key::Escape);
        assert!(!shows(&harness, "Reset the demo?"));
        assert!(shows(&harness, "Hello, Ada!"), "cancelled: the page keeps its state");
        focus(&mut harness, Role::Button, "Reset the demo");
        press(&mut harness, Key::Enter);
        assert!(shows(&harness, "Reset the demo?"));
        assert!(harness.get_by_role_and_label(Role::Button, "Cancel").is_focused(), "the focus is on the safe answer");
        press(&mut harness, Key::Tab);
        press(&mut harness, Key::Enter);
        assert!(!shows(&harness, "Reset the demo?"));
        assert!(shows(&harness, "No action yet"));
        assert!(shows(&harness, level));
        assert!(!shows(&harness, "Hello, Ada!"));
        assert!(harness.get_by_role_and_label(Role::Button, "Reset the demo").is_focused(), "the focus comes back");
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn the_other_components_of_the_gallery_answer_too() {
        let dir = settings::temp_dir("gallery-more");
        let mut harness = launch(&dir);
        open(&mut harness, "Components");
        let focus = |harness: &mut Harness<'_, Shell>, role: Role, name: &str| {
            harness.get_by_role_and_label(role, name).focus();
            harness.run();
        };
        let toggled = |harness: &Harness<'_, Shell>, role: Role, name: &str| {
            harness.get_by_role_and_label(role, name).accesskit_node().toggled()
        };
        let toasts = |harness: &Harness<'_, Shell>, role: Role, text: &str| {
            harness.query_by_role_and_label(role, text).is_some()
        };
        let bottom = harness.get_by_label("Advanced options").rect().bottom();
        assert!(bottom < WINDOW.y, "the page ends at {bottom}: make the window of the tests taller");

        // the text field says what is wrong; the text area counts what it holds
        focus(&mut harness, Role::TextInput, "Your first name");
        harness.get_by_role_and_label(Role::TextInput, "Your first name").type_text("Ada1");
        harness.run();
        assert!(shows(&harness, "A first name has no digits."));
        focus(&mut harness, Role::MultilineTextInput, "About you");
        harness.get_by_role_and_label(Role::MultilineTextInput, "About you").type_text("Hello\nworld");
        harness.run();
        assert!(shows(&harness, "11 of 200 characters"));

        // the box over the others: mixed, then all, then none
        assert_eq!(toggled(&harness, Role::CheckBox, "Every channel"), Some(Toggled::Mixed));
        click(&mut harness, Role::CheckBox, "Every channel");
        assert!(is_on(&harness, Role::CheckBox, "Every channel"));
        assert!(is_on(&harness, Role::CheckBox, "Text message"));
        click(&mut harness, Role::CheckBox, "Every channel");
        assert!(!is_on(&harness, Role::CheckBox, "Email"));

        // the combo box: Escape closes it without changing the value
        let status = |harness: &Harness<'_, Shell>| harness.get_by_role_and_label(Role::ComboBox, "Status").value();
        focus(&mut harness, Role::ComboBox, "Status");
        press(&mut harness, Key::Enter);
        assert!(shows(&harness, "Published"));
        press(&mut harness, Key::ArrowDown);
        let reached = ["Draft", "In review"].into_iter().any(|choice| harness.get_by_label(choice).is_focused());
        assert!(reached, "the arrows go through the choices");
        press(&mut harness, Key::Escape);
        assert!(!shows(&harness, "Published"));
        assert_eq!(status(&harness).as_deref(), Some("Draft"));
        // typing the first letters: in the open list the focus goes to the option, on the closed box it is chosen
        focus(&mut harness, Role::ComboBox, "Status");
        press(&mut harness, Key::Enter);
        harness.get_by_role_and_label(Role::ComboBox, "Status").type_text("in");
        harness.run();
        assert!(harness.get_by_label("In review").is_focused());
        press(&mut harness, Key::Escape);
        focus(&mut harness, Role::ComboBox, "Status");
        // (after a pause, what is typed is a new search)
        harness.run_steps(25);
        harness.get_by_role_and_label(Role::ComboBox, "Status").type_text("p");
        harness.run();
        assert_eq!(status(&harness).as_deref(), Some("Published"));

        // the table: sorted by a click on a column's name, a row selected by a click
        let top = |harness: &Harness<'_, Shell>, row: &str| harness.get_by_role_and_label(Role::Row, row).rect().top();
        assert!(top(&harness, "notes.md") < top(&harness, "todo.txt"));
        click(&mut harness, Role::ColumnHeader, "Size (KB)");
        assert!(top(&harness, "todo.txt") < top(&harness, "notes.md"), "1 KB before 3 KB");
        click(&mut harness, Role::Row, "report.pdf");
        assert!(shows(&harness, "Selected file: report.pdf"));

        // the dialog: the focus in its field; Escape closes it, Save keeps the new name
        click(&mut harness, Role::Button, "Rename");
        assert!(harness.get_by_role_and_label(Role::TextInput, "Project name").is_focused());
        press(&mut harness, Key::Escape);
        assert!(!shows(&harness, "Rename the project"));
        click(&mut harness, Role::Button, "Rename");
        harness.key_press_modifiers(Modifiers::COMMAND, Key::A);
        harness.get_by_role_and_label(Role::TextInput, "Project name").type_text("Zephyr");
        harness.run();
        click(&mut harness, Role::Button, "Save");
        assert!(shows(&harness, "Project: Zephyr"));

        // the menu: an item's keys work while it is closed; an item by a click; each says what was chosen
        harness.key_press_modifiers(Modifiers::COMMAND, Key::D);
        harness.run();
        assert!(toasts(&harness, Role::Status, "Chosen: Duplicate"));
        click(&mut harness, Role::Button, "Actions");
        click(&mut harness, Role::Button, "Remove");
        assert!(toasts(&harness, Role::Status, "Chosen: Remove"));

        // toasts by their buttons; an error's action
        click(&mut harness, Role::Button, "Warning");
        assert!(toasts(&harness, Role::Status, "The disk is almost full."));
        click(&mut harness, Role::Button, "Error");
        assert!(toasts(&harness, Role::Alert, "The file could not be sent."));
        click(&mut harness, Role::Button, "Try again");
        assert!(!toasts(&harness, Role::Alert, "The file could not be sent."));
        assert!(toasts(&harness, Role::Status, "The file is sent."));

        // the empty state's action
        click(&mut harness, Role::Button, "Write a message");
        assert!(toasts(&harness, Role::Status, "A new message is open."));

        // the task: a spinner and a progress bar with no end while it runs, gone when it ends
        harness.get_by_role_and_label(Role::Button, "Start a task").click();
        harness.step();
        harness.step();
        assert_eq!(harness.query_all_by_role_and_label(Role::ProgressIndicator, "Working").count(), 2);
        for _ in 0..70 {
            harness.step();
        }
        harness.run();
        assert!(harness.query_by_role_and_label(Role::ProgressIndicator, "Working").is_none());
        assert!(shows(&harness, "The task is done."));

        // the collapsible: a click, Enter and Space; assistive technology hears whether it is open
        let open = |harness: &Harness<'_, Shell>| {
            harness.get_by_label("Advanced options").accesskit_node().data().is_expanded()
        };
        assert_eq!(open(&harness), Some(false));
        harness.get_by_label("Advanced options").click();
        harness.run();
        assert_eq!(open(&harness), Some(true));
        assert!(shows(&harness, "What most people never need to change."));
        harness.get_by_label("Advanced options").focus();
        harness.run();
        press(&mut harness, Key::Enter);
        assert_eq!(open(&harness), Some(false));
        press(&mut harness, Key::Space);
        assert_eq!(open(&harness), Some(true));
        let _ = std::fs::remove_dir_all(&dir);
    }
    // @bodyshell:end
}
