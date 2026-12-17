//! The window: a title bar the app draws itself, a navigation pane that folds to its icons, and the page chosen in it.
//! It also keeps the window in step with the appearance settings (its material, its light or dark frame).

use std::time::Duration;

use gpui_kit::assets::IconName as L;
use gpui_kit::component::input::{InputEvent, InputState};
// @bodyshell:if gallery
use gpui_kit::component::input::TextareaState;
use gpui_kit::component::table::TableState;
// @bodyshell:end
use gpui_kit::component::scroll::Scrollbar;
use gpui_kit::component::{Icon, TitleBar, h_flex, v_flex};
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::*;

use crate::controls;
use crate::i18n::tr;
use crate::pages;
use crate::settings::{self, BackdropPref, Settings, ThemePref};
use crate::theme::{self, Palette};

/// Width of the navigation pane, open and folded.
const NAV_W: f32 = 240.;
const NAV_W_FOLDED: f32 = 52.;
/// Height of a navigation row.
const NAV_ROW_H: f32 = 36.;

/// The pages of the navigation pane. To add one: a variant here, its title and icon below, its place in [`Page::MAIN`]
/// or [`Page::FOOTER`], and its body in [`Shell::page_body`].
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Page {
    Home,
    // @bodyshell:if gallery
    Components,
    // @bodyshell:end
    Appearance,
    About,
}

impl Page {
    /// The pages at the top of the pane.
    pub const MAIN: &[Page] = &[
        Page::Home,
        // @bodyshell:if gallery
        Page::Components,
        // @bodyshell:end
    ];
    /// The pages kept at its foot, as Windows 11's own apps keep their settings.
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

    pub fn icon(self) -> L {
        match self {
            Page::Home => L::House,
            // @bodyshell:if gallery
            Page::Components => L::LayoutGrid,
            // @bodyshell:end
            Page::Appearance => L::Palette,
            Page::About => L::Info,
        }
    }
}

/// The material GPUI is asked for, for a setting.
pub fn material_of(backdrop: BackdropPref) -> WindowBackgroundAppearance {
    if backdrop == BackdropPref::Solid {
        return WindowBackgroundAppearance::Opaque;
    }
    if !cfg!(windows) {
        // macOS has one material, its blur, which stands in for the three (Linux gets an opaque window: see
        // `settings::window_material`)
        return WindowBackgroundAppearance::Blurred;
    }
    match backdrop {
        BackdropPref::Mica => WindowBackgroundAppearance::MicaBackdrop,
        BackdropPref::MicaAlt => WindowBackgroundAppearance::MicaAltBackdrop,
        BackdropPref::Acrylic => WindowBackgroundAppearance::Blurred,
        BackdropPref::Solid => WindowBackgroundAppearance::Opaque,
    }
}

// @bodyshell:if gallery
/// What the Components page shows and changes: nothing here is kept between runs.
pub struct Demo {
    pub switch_on: bool,
    pub checked: bool,
    pub radio: usize,
    pub choice: usize,
    pub level: u8,
    pub clicks: u32,
    /// What the last button pressed was; empty until one is.
    pub last_action: SharedString,
    /// The two boxes under the mixed one.
    pub boxes: [bool; 2],
    /// The open tab.
    pub tab: usize,
    /// What the list has selected.
    pub list: controls::ListSelection,
    /// The menu's item that is ticked.
    pub hidden_shown: bool,
    /// While the spinner's task runs.
    pub busy: bool,
}

impl Default for Demo {
    fn default() -> Self {
        Self {
            switch_on: true,
            checked: true,
            radio: 0,
            choice: 1,
            level: 40,
            clicks: 0,
            last_action: SharedString::default(),
            boxes: [true, false],
            tab: 0,
            list: controls::ListSelection::single(0),
            hidden_shown: false,
            busy: false,
        }
    }
}
// @bodyshell:end

pub struct Shell {
    pub page: Page,
    // @bodyshell:if gallery
    pub demo: Demo,
    /// The text fields of the Components page.
    pub name_input: Entity<InputState>,
    pub email_input: Entity<InputState>,
    pub locked_input: Entity<InputState>,
    pub notes_input: Entity<TextareaState>,
    /// The Components page's table.
    pub files: Entity<TableState<pages::components::FilesTable>>,
    /// The Components page's confirm dialog and plain dialog.
    pub dialog_open: bool,
    pub info_open: bool,
    // @bodyshell:end
    /// The `#RRGGBB` field of the Appearance page.
    pub hex_input: Entity<InputState>,
    /// The fonts installed on the PC, read once.
    pub fonts: Vec<SharedString>,
    /// The window's own focus, taken when nothing else has it (see `render`).
    focus: FocusHandle,
    scroll: ScrollHandle,
    /// Independent animation IDs keep a page change from replaying a completed fold and vice versa.
    generation: usize,
    fold_generation: usize,
    /// The pane's width before its last fold, where the animation starts.
    nav_from: f32,
    applied_backdrop: Option<BackdropPref>,
    applied_frame: Option<(bool, WindowAppearance)>,
    _subscriptions: Vec<Subscription>,
}

impl Shell {
    pub fn new(window: &mut Window, cx: &mut Context<Self>) -> Self {
        // @bodyshell:if gallery
        let name_input = cx.new(|cx| InputState::new(window, cx).placeholder(tr("Your first name")));
        let email_input = cx.new(|cx| InputState::new(window, cx).placeholder("name@example.com").default_value("name.example.com"));
        let locked_input = cx.new(|cx| InputState::new(window, cx).default_value(tr("Set by your organisation")));
        let notes_input = cx.new(|cx| TextareaState::new(window, cx).auto_grow(2, 6).placeholder(tr("A few lines about you")));
        let files = cx.new(|cx| TableState::new(pages::components::FilesTable::new(), window, cx));
        // @bodyshell:end
        let hex_input = cx.new(|cx| InputState::new(window, cx).placeholder("#RRGGBB"));
        let subscriptions = vec![
            // Enter in the colour field applies it
            cx.subscribe_in(&hex_input, window, |this: &mut Self, _, event: &InputEvent, _, cx| {
                if matches!(event, InputEvent::PressEnter { .. }) {
                    this.apply_hex(cx);
                }
            }),
            // @bodyshell:if gallery
            // the greeting follows the name as it is typed, and the fields' messages what is in them
            cx.subscribe_in(&name_input, window, |_: &mut Self, _, event: &InputEvent, _, cx| {
                if matches!(event, InputEvent::Change) {
                    cx.notify();
                }
            }),
            cx.subscribe_in(&email_input, window, |_: &mut Self, _, event: &InputEvent, _, cx| {
                if matches!(event, InputEvent::Change) {
                    cx.notify();
                }
            }),
            cx.subscribe_in(&notes_input, window, |_: &mut Self, _, event: &InputEvent, _, cx| {
                if matches!(event, InputEvent::Change) {
                    cx.notify();
                }
            }),
            // @bodyshell:end
            // The system's light / dark switch reaches the window as an event only; nothing else redraws it.
            cx.observe_window_appearance(window, |_: &mut Self, window, cx| {
                settings::apply_component_theme(cx);
                window.refresh();
                cx.notify();
            }),
            cx.observe_global::<Settings>(|_, cx| cx.notify()),
        ];
        let nav_from = if settings::get(cx).sidebar_collapsed { NAV_W_FOLDED } else { NAV_W };
        Self {
            page: Page::Home,
            // @bodyshell:if gallery
            demo: Demo::default(),
            name_input,
            email_input,
            locked_input,
            notes_input,
            files,
            dialog_open: false,
            info_open: false,
            // @bodyshell:end
            hex_input,
            fonts: installed_fonts(cx),
            focus: cx.focus_handle(),
            scroll: ScrollHandle::new(),
            generation: 0,
            fold_generation: 0,
            nav_from,
            applied_backdrop: None,
            applied_frame: None,
            _subscriptions: subscriptions,
        }
    }

    /// Shows a page, from its top.
    pub fn go(&mut self, page: Page, cx: &mut Context<Self>) {
        if self.page != page {
            self.page = page;
            self.generation += 1;
            self.scroll.set_offset(point(px(0.), px(0.)));
            controls::ui(cx).popup = None;
            cx.notify();
        }
    }

    fn fold(&mut self, cx: &mut Context<Self>) {
        let folded = settings::get(cx).sidebar_collapsed;
        self.nav_from = if folded { NAV_W_FOLDED } else { NAV_W };
        self.fold_generation += 1;
        settings::update(cx, |s| s.sidebar_collapsed = !folded);
        cx.notify();
    }

    /// Takes the colour typed in the `#RRGGBB` field as the accent, when it is one.
    pub fn apply_hex(&mut self, cx: &mut Context<Self>) {
        let typed = self.hex_input.read(cx).value().to_string();
        if let Some(color) = crate::accent::parse_hex(&typed) {
            settings::update(cx, |s| s.accent_color = crate::accent::to_hex(color));
        }
    }

    /// Keeps the window itself in step with the settings: its material, and the light or dark frame that Mica's tint
    /// follows. Re-applied only when either changes (GPUI resets the frame on a system theme switch).
    fn apply_to_window(&mut self, p: &Palette, window: &mut Window, cx: &mut Context<Self>) {
        let s = settings::get(cx);
        // the pure black theme lets nothing through: the palette paints it
        let backdrop = if s.theme == ThemePref::Black { BackdropPref::Solid } else { s.backdrop };
        if self.applied_backdrop != Some(backdrop) {
            self.applied_backdrop = Some(backdrop);
            window.set_background_appearance(settings::window_material(material_of(backdrop)));
        }
        let frame = (p.dark, window.appearance());
        if self.applied_frame != Some(frame) {
            self.applied_frame = Some(frame);
            crate::platform::set_window_dark(window, p.dark);
        }
    }

    fn title_bar(&self, p: &Palette, folded: bool, cx: &mut Context<Self>) -> impl IntoElement + use<> {
        let hover = p.hover;
        let toggle = div()
            .id("nav-toggle")
            .size(px(32.))
            .flex()
            .items_center()
            .justify_center()
            .rounded(theme::RADIUS_SM)
            .cursor_pointer()
            .hover(move |s| s.bg(hover))
            .tooltip(controls::tooltip_on_hover(if folded { tr("Open the pane") } else { tr("Fold the pane") }))
            .child(Icon::new(if folded { L::PanelLeftOpen } else { L::PanelLeftClose }).size(px(16.)).text_color(p.text_secondary))
            // (the bar under it drags the window: the press stays here)
            .on_mouse_down(MouseButton::Left, |_, _, cx| cx.stop_propagation())
            .on_click(cx.listener(|this, _, _, cx| this.fold(cx)));
        TitleBar::new().h(theme::TITLEBAR_H).bg(p.titlebar_bg).border_color(transparent_black()).child(
            h_flex()
                .h_full()
                .gap_3()
                .items_center()
                .child(toggle)
                .child(Icon::new(L::Shapes).size(px(16.)).text_color(p.accent))
                .child(div().text_sm().font_weight(FontWeight::MEDIUM).child(crate::APP_NAME))
                .child(div().text_sm().text_color(p.text_tertiary).child(self.page.title())),
        )
    }

    fn nav_row(&self, page: Page, p: &Palette, folded: bool, cx: &mut Context<Self>) -> AnyElement {
        let selected = self.page == page;
        let (hover, selection, ring) = (p.hover, p.selection, controls::focus_ring(p));
        let row = div().id(page.title());
        // (folded, the row shows only its icon: its name is its tooltip)
        let row = if folded { controls::with_tooltip(row, page.title(), cx) } else { controls::focusable(row, cx) };
        row.relative()
            .h(px(NAV_ROW_H))
            .flex()
            .items_center()
            .gap_3()
            .rounded(theme::RADIUS_SM)
            .border_1()
            .border_color(transparent_black())
            .cursor_pointer()
            .focus_visible(move |s| s.border_color(ring))
            .when(folded, |d| d.justify_center())
            .when(!folded, |d| d.px_3())
            .when(selected, |d| d.bg(selection))
            .hover(move |s| s.bg(hover))
            .child(theme::selection_pill(p, selected))
            .child(Icon::new(page.icon()).size(px(16.)).flex_shrink_0().text_color(if selected { p.text } else { p.text_secondary }))
            .when(!folded, |d| d.child(div().text_sm().whitespace_nowrap().child(page.title())))
            .on_click(cx.listener(move |this, _, _, cx| this.go(page, cx)))
            .into_any_element()
    }

    fn nav(&self, p: &Palette, folded: bool, animate: bool, cx: &mut Context<Self>) -> impl IntoElement + use<> {
        let main: Vec<AnyElement> = Page::MAIN.iter().map(|page| self.nav_row(*page, p, folded, cx)).collect();
        let footer: Vec<AnyElement> = Page::FOOTER.iter().map(|page| self.nav_row(*page, p, folded, cx)).collect();
        let (from, to) = (self.nav_from, if folded { NAV_W_FOLDED } else { NAV_W });
        let pane = v_flex()
            .h_full()
            .flex_shrink_0()
            .overflow_hidden()
            .px(px(6.))
            .pt_1()
            .pb_2()
            .gap(px(2.))
            .bg(p.sidebar_bg)
            .children(main)
            .child(div().flex_1())
            .child(div().h(px(1.)).mx_1().my_1().bg(p.divider))
            .children(footer);
        if animate && from != to {
            // (the id carries the count of folds, so each fold plays once, from the width the pane had)
            pane.with_animation(("nav-fold", self.fold_generation), fold_animation(), move |pane, t| {
                pane.w(px(from + (to - from) * t))
            })
            .into_any_element()
        } else {
            pane.w(px(to)).into_any_element()
        }
    }

    /// The page chosen, as the cards and sections of its column.
    fn page_body(&mut self, p: &Palette, window: &mut Window, cx: &mut Context<Self>) -> Vec<AnyElement> {
        match self.page {
            Page::Home => pages::home::render(self, p, cx),
            // @bodyshell:if gallery
            Page::Components => pages::components::render(self, p, window, cx),
            // @bodyshell:end
            Page::Appearance => pages::appearance::render(self, p, window, cx),
            Page::About => pages::about::render(self, p, cx),
        }
    }

    fn content(&mut self, p: &Palette, animate: bool, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement + use<> {
        let body = self.page_body(p, window, cx);
        let column = v_flex().w_full().max_w(px(920.)).mx_auto().px_6().pt_5().pb_8().gap_2().children(body);
        let column = if animate {
            // a page arrives in a short fade, from a few pixels lower
            column
                .with_animation(("page", self.generation), page_animation(), |column, t| {
                    column.opacity(t).mt(px(8. * (1. - t)))
                })
                .into_any_element()
        } else {
            column.into_any_element()
        };
        div()
            .relative()
            .flex_1()
            .min_w_0()
            .h_full()
            // the content layer: a lighter sheet with one rounded corner, as in Windows 11's Settings
            .bg(p.content_bg)
            .rounded_tl(theme::RADIUS)
            .border_t_1()
            .border_l_1()
            .border_color(p.border)
            .overflow_hidden()
            .child(div().id("page").size_full().overflow_y_scroll().track_scroll(&self.scroll).child(column))
            .child(Scrollbar::vertical(&self.scroll).id("page-scrollbar"))
    }

    /// Escape closes what is open over the page: a menu or a list, then the dialog.
    fn dismiss(&mut self, cx: &mut Context<Self>) {
        // @bodyshell:if gallery
        if controls::ui(cx).popup.is_none() {
            self.dialog_open = false;
            self.info_open = false;
        }
        // @bodyshell:end
        controls::ui(cx).popup = None;
        cx.notify();
    }
}

/// A control's handler that changes the shell, then redraws it.
pub fn act(cx: &Context<Shell>, change: impl Fn(&mut Shell, &mut Context<Shell>) + 'static) -> impl Fn(&mut Window, &mut App) + 'static {
    let shell = cx.entity().downgrade();
    move |_, cx| {
        let _ = shell.update(cx, |this, cx| {
            change(this, cx);
            cx.notify();
        });
    }
}

/// Every font installed on the PC, alphabetical, without the internal (`.…`) and vertical (`@…`) faces.
fn installed_fonts(cx: &App) -> Vec<SharedString> {
    let mut names: Vec<String> = cx.text_system().all_font_names().into_iter().filter(|f| !f.trim().is_empty() && !f.starts_with('.') && !f.starts_with('@')).collect();
    names.sort_by_key(|f| f.to_lowercase());
    names.dedup();
    names.into_iter().map(SharedString::from).collect()
}

fn fold_animation() -> Animation {
    Animation::new(Duration::from_millis(160)).with_easing(ease_out_quint())
}

fn page_animation() -> Animation {
    Animation::new(Duration::from_millis(180)).with_easing(ease_out_quint())
}

#[cfg(test)]
mod animation_tests {
    use gpui_kit::{AnimationExt as _, Context, IntoElement, ParentElement as _, Render, TestAppContext, Window, div, px, size};
    use super::{Duration, fold_animation, page_animation};

    struct Probe;

    impl Render for Probe {
        fn render(&mut self, _: &mut Window, _: &mut Context<Self>) -> impl IntoElement {
            div()
                .child(div().with_animation("pane", fold_animation(), |pane, _| pane))
                .child(div().with_animation("page", page_animation(), |page, _| page))
        }
    }

    #[gpui_kit::test]
    fn shell_transitions_stop_requesting_frames(cx: &mut TestAppContext) {
        let window = cx.open_window(size(px(100.), px(100.)), |_, _| Probe);
        cx.run_until_parked();
        let frame = |cx: &mut TestAppContext| {
            let count = window.update(cx, |_, window, cx| window.simulate_next_frame(cx)).unwrap();
            cx.run_until_parked();
            count
        };
        assert!(frame(cx) > 0);
        cx.executor().advance_clock(Duration::from_millis(250));
        frame(cx);
        assert_eq!(frame(cx), 0);
    }
}

/// Window commands stay independent of the order of the navigation commands.
#[derive(Debug, PartialEq)]
enum Command {
    Fold,
    Navigate(Page),
}

fn command(key: &str, mut pages: impl Iterator<Item = Page>) -> Option<Command> {
    match key {
        "b" => Some(Command::Fold),
        "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" => {
            pages.nth((key.as_bytes()[0] - b'1') as usize).map(Command::Navigate)
        }
        _ => None,
    }
}

#[::core::prelude::v1::test]
fn navigation_commands_follow_visible_pages_even_without_materials() {
    let pages = [Page::About, Page::Home];
    assert_eq!(command("1", pages.into_iter()), Some(Command::Navigate(Page::About)));
    assert_eq!(command("3", pages.into_iter()), None);
    assert_eq!(command("b", [].into_iter()), Some(Command::Fold));
    assert!(matches!(material_of(BackdropPref::Solid), WindowBackgroundAppearance::Opaque));
}

impl Render for Shell {
    fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let p = Palette::for_window(window, cx);
        theme::dress_components(&p, cx);
        self.apply_to_window(&p, window, cx);
        // Keys only reach what is on the focus path: with nothing focused (a new window, a closed popup) Tab and
        // Escape would do nothing. The window takes the focus back.
        if window.focused(cx).is_none() {
            window.focus(&self.focus, cx);
        }
        controls::begin_frame(window, cx);
        let (folded, animate) = {
            let s = settings::get(cx);
            (s.sidebar_collapsed, s.animations())
        };
        let title_bar = self.title_bar(&p, folded, cx);
        let nav = self.nav(&p, folded, animate, cx);
        let content = self.content(&p, animate, window, cx);
        // @bodyshell:if gallery
        let dialog = pages::components::dialogs(self, &p, cx);
        // @bodyshell:end
        let toasts = controls::toast_layer(&p, cx);
        controls::end_frame(window, cx);
        v_flex()
            .relative()
            .size_full()
            .track_focus(&self.focus)
            .on_key_down(cx.listener(|this, event: &KeyDownEvent, _, cx| {
                let k = &event.keystroke;
                let blocked = controls::ui(cx).popup.is_some();
                // @bodyshell:if gallery
                let blocked = blocked || this.dialog_open || this.info_open;
                // @bodyshell:end
                let shortcut = (k.modifiers.control || k.modifiers.platform) && !k.modifiers.alt && !k.modifiers.shift;
                if shortcut && !blocked && !event.is_held && !event.prefer_character_input {
                    let pages = Page::MAIN.iter().chain(Page::FOOTER);
                    if let Some(action) = command(&k.key, pages.copied()) {
                        match action {
                            Command::Fold => this.fold(cx),
                            Command::Navigate(page) => this.go(page, cx),
                        }
                        cx.stop_propagation();
                        return;
                    }
                }
                if k.key == "escape" {
                    this.dismiss(cx);
                }
            }))
            .bg(p.window_bg)
            .text_color(p.text)
            .child(title_bar)
            .child(h_flex().flex_1().min_h_0().items_start().child(nav).child(content))
            // @bodyshell:if gallery
            .children(dialog)
            // @bodyshell:end
            .children(toasts)
    }
}
