//! The app: the window of `ui/app.slint`, the settings it shows and changes, and the window kept in step with them.
//!
//! The settings live here, in Rust: the `.slint` side reads them from the `AppState` and `Theme` globals and asks
//! for a change through `AppState`'s callbacks (`choose-theme`, `choose-accent`…). Each change is applied at once and
//! written to `settings.toml`.

use std::cell::{Cell, RefCell};
use std::path::PathBuf;
use std::rc::Rc;

use slint::ComponentHandle as _;
use slint::language::ColorScheme;
use slint::winit_030::WinitWindowAccessor as _;

use crate::settings::{self, BackdropPref, Settings, ThemePref};
use crate::theme::{self, Palette};
use crate::{AppState, AppWindow, StylePalette, Theme, i18n, platform};

struct Shared {
    settings: RefCell<Settings>,
    /// The settings folder; none when the system has no configuration folder (nothing is saved then).
    dir: Option<PathBuf>,
    /// Whether the system is dark, as last seen: Slint's colour scheme at start-up, then the window's.
    system_dark: Cell<bool>,
}

pub struct App {
    pub ui: AppWindow,
    shared: Rc<Shared>,
}

impl App {
    /// Creates the window with these settings, read from `dir` (where changes are saved).
    pub fn new(dir: Option<PathBuf>, settings: Settings) -> Result<Self, slint::PlatformError> {
        let ui = AppWindow::new()?;
        // (read before `apply` sets it: until then it is the system's own)
        let system_dark = ui.global::<StylePalette>().get_color_scheme() == ColorScheme::Dark;
        let state = ui.global::<AppState>();
        state.set_app_name(crate::APP_NAME.into());
        state.set_app_initial(crate::APP_NAME.chars().next().map(|c| c.to_uppercase().to_string()).unwrap_or_default().into());
        state.set_version(env!("CARGO_PKG_VERSION").into());
        state.set_settings_folder(dir.as_ref().map(|d| d.display().to_string()).unwrap_or_default().into());
        state.set_materials_available(platform::materials_available());
        let shared = Rc::new(Shared { settings: RefCell::new(settings), dir, system_dark: Cell::new(system_dark) });
        wire(&ui, &shared);
        apply(&ui, &shared);
        Ok(Self { ui, shared })
    }

    /// Shows the window and runs until it closes.
    pub fn run(self) -> Result<(), slint::PlatformError> {
        let weak = self.ui.as_weak();
        let shared = self.shared.clone();
        // the winit window exists only once the event loop runs: then apply the settings to it, and follow the system
        slint::spawn_local(async move {
            let Some(ui) = weak.upgrade() else { return };
            if ui.window().winit_window().await.is_err() {
                return;
            }
            apply(&ui, &shared);
            let weak = ui.as_weak();
            let follow = shared.clone();
            platform::on_system_theme_change(ui.window(), move |dark| {
                follow.system_dark.set(dark);
                if let Some(ui) = weak.upgrade() {
                    apply(&ui, &follow);
                }
            });
        })
        .map_err(|e| slint::PlatformError::Other(e.to_string()))?;
        self.ui.run()
    }
}

/// Connects the callbacks of `AppState` to the settings.
fn wire(ui: &AppWindow, shared: &Rc<Shared>) {
    let state = ui.global::<AppState>();
    state.on_choose_theme(changer(ui, shared, |s, i| {
        if let Some(t) = ThemePref::ALL.get(i as usize) {
            s.theme = *t;
        }
    }));
    state.on_choose_material(changer(ui, shared, |s, i| {
        if let Some(b) = BackdropPref::ALL.get(i as usize) {
            s.backdrop = *b;
        }
    }));
    state.on_choose_language(changer(ui, shared, |s, i| {
        if let Some(l) = i18n::Lang::ALL.get(i as usize) {
            s.language = *l;
        }
    }));
    // @bodyshell:if gallery
    ui.global::<crate::GalleryState>().on_sort_rows(sorted_rows);
    // @bodyshell:end
    state.on_fold_pane(changer(ui, shared, |s, folded| s.sidebar_collapsed = folded));
    let restore = changer(ui, shared, |s, ()| *s = s.restored());
    state.on_restore_defaults(move || restore(()));
    // "" follows the system; "#RRGGBB" is a colour; anything else is refused
    let accent = changer(ui, shared, |s, c: String| s.accent_color = c);
    state.on_choose_accent(move |text| {
        let text = text.trim();
        if text.is_empty() {
            accent(String::new());
            return true;
        }
        match theme::parse_hex(text) {
            Some(c) => {
                accent(theme::to_hex(c));
                true
            }
            None => false,
        }
    });
}

// @bodyshell:if gallery
/// The rows of the gallery's table sorted by one column: numbers as numbers, other texts without regard to case.
/// Slint's table shows the sort and asks for it; the rows themselves are sorted here.
fn sorted_rows(rows: TableRows, column: i32, ascending: bool) -> TableRows {
    use slint::Model as _;
    let cell = |row: &slint::ModelRc<slint::StandardListViewItem>| {
        usize::try_from(column).ok().and_then(|c| row.row_data(c)).map(|item| item.text.to_lowercase()).unwrap_or_default()
    };
    let mut all: Vec<_> = rows.iter().collect();
    all.sort_by(|a, b| {
        let (a, b) = (cell(a), cell(b));
        let order = match (a.parse::<f64>(), b.parse::<f64>()) {
            (Ok(x), Ok(y)) => x.total_cmp(&y),
            _ => a.cmp(&b),
        };
        if ascending { order } else { order.reverse() }
    });
    slint::ModelRc::new(slint::VecModel::from(all))
}

/// Rows of texts, as Slint's `StandardTableView` takes them.
type TableRows = slint::ModelRc<slint::ModelRc<slint::StandardListViewItem>>;
// @bodyshell:end

/// A callback that changes the settings with `f`, then applies and saves them if they changed.
fn changer<T>(ui: &AppWindow, shared: &Rc<Shared>, f: impl Fn(&mut Settings, T) + 'static) -> impl Fn(T) + 'static {
    let weak = ui.as_weak();
    let shared = shared.clone();
    move |value| {
        let Some(ui) = weak.upgrade() else { return };
        let before = shared.settings.borrow().clone();
        f(&mut shared.settings.borrow_mut(), value);
        let after = shared.settings.borrow().clone();
        if after == before {
            return;
        }
        apply(&ui, &shared);
        if let Some(dir) = &shared.dir
            && let Err(e) = settings::save(dir, &after)
        {
            log::warn!("settings: could not save in {}: {e}", dir.display());
        }
    }
}

/// Shows the settings: language, palette, accent, material, frame, and the state of the Appearance page.
fn apply(ui: &AppWindow, shared: &Shared) {
    let s = shared.settings.borrow().clone();
    i18n::select(s.language);
    let chosen = match s.theme {
        ThemePref::System => None,
        ThemePref::Light => Some(false),
        ThemePref::Dark => Some(true),
    };
    if let Some(system) = platform::apply(ui.window(), chosen, s.backdrop) {
        shared.system_dark.set(system);
    }
    let dark = chosen.unwrap_or(shared.system_dark.get());
    let material = platform::material_on(s.backdrop);

    let t = ui.global::<Theme>();
    t.set_light(Palette::light().for_window(material).to_slint());
    t.set_dark(Palette::dark().for_window(material).to_slint());
    t.set_is_dark(dark);
    t.set_reduced_motion(platform::reduced_motion());
    t.set_custom_accent(theme::parse_hex(&s.accent_color).map_or(slint::Color::from_argb_u8(0, 0, 0, 0), |c| c.to_slint()));
    // Slint's own widgets (scroll bars, the Slint logo of the About page) follow the same mode
    ui.global::<StylePalette>().set_color_scheme(if dark { ColorScheme::Dark } else { ColorScheme::Light });

    let state = ui.global::<AppState>();
    let index = |found: Option<usize>| found.unwrap_or(0) as i32;
    state.set_theme_choice(index(ThemePref::ALL.iter().position(|t| *t == s.theme)));
    state.set_material_choice(index(BackdropPref::ALL.iter().position(|b| *b == s.backdrop)));
    state.set_language_choice(index(i18n::Lang::ALL.iter().position(|l| *l == s.language)));
    state.set_accent_choice(s.accent_color.clone().into());
    state.set_accent_follows_system(s.accent_color.is_empty());
    state.set_pane_folded(s.sidebar_collapsed);
}

#[cfg(test)]
mod tests {
    use std::path::Path;

    use i_slint_backend_testing::{AccessibleRole, ElementHandle, ElementQuery};
    use slint::platform::{Key, PointerEventButton, WindowEvent};
    use slint::{LogicalPosition, SharedString};

    use super::*;

    /// Slint's headless testing backend, once per test thread.
    fn init() {
        thread_local!(static DONE: Cell<bool> = const { Cell::new(false) });
        DONE.with(|done| {
            if !done.replace(true) {
                i_slint_backend_testing::init_no_event_loop();
            }
        });
    }

    /// The app as it starts with the settings of `dir`, in a window tall enough to show a whole page.
    fn launch(dir: &Path) -> App {
        init();
        let app = App::new(Some(dir.to_path_buf()), settings::load(Some(dir))).unwrap();
        app.ui.window().set_size(slint::LogicalSize::new(1200., 4400.));
        app.ui.show().unwrap();
        app
    }

    fn find(ui: &AppWindow, role: AccessibleRole, label: &str) -> ElementHandle {
        ElementQuery::from_root(ui)
            .match_descendants()
            .match_accessible_role(role)
            .match_accessible_label(label)
            .find_first()
            .unwrap_or_else(|| panic!("no {role:?} labelled {label:?}"))
    }

    fn shows(ui: &AppWindow, text: &str) -> bool {
        ElementHandle::find_by_accessible_label(ui, text).next().is_some()
    }

    /// A click in the middle of an element, as the mouse makes it.
    fn click(ui: &AppWindow, e: &ElementHandle) {
        let (p, s) = (e.absolute_position(), e.size());
        let position = LogicalPosition::new(p.x + s.width / 2., p.y + s.height / 2.);
        let w = ui.window();
        w.dispatch_event(WindowEvent::PointerMoved { position });
        w.dispatch_event(WindowEvent::PointerPressed { position, button: PointerEventButton::Left });
        w.dispatch_event(WindowEvent::PointerReleased { position, button: PointerEventButton::Left });
        w.dispatch_event(WindowEvent::PointerExited);
    }

    /// A key pressed and released, as the keyboard sends it.
    fn press(ui: &AppWindow, text: impl Into<SharedString>) {
        let text = text.into();
        ui.window().dispatch_event(WindowEvent::KeyPressed { text: text.clone() });
        ui.window().dispatch_event(WindowEvent::KeyReleased { text });
    }

    #[test]
    fn a_changed_setting_is_found_at_the_next_launch() {
        let dir = settings::temp_dir("next-launch");
        {
            let app = launch(&dir);
            assert_eq!(app.ui.global::<AppState>().get_theme_choice(), 0);
            click(&app.ui, &find(&app.ui, AccessibleRole::Tab, "Appearance"));
            click(&app.ui, &find(&app.ui, AccessibleRole::RadioButton, "Dark"));
            assert!(app.ui.global::<Theme>().get_is_dark());
        }
        let text = std::fs::read_to_string(settings::file_in(&dir)).unwrap();
        assert!(text.contains("theme = \"dark\""), "{text}");

        let app = launch(&dir);
        assert!(app.ui.global::<Theme>().get_is_dark());
        assert_eq!(app.ui.global::<AppState>().get_theme_choice(), 2);
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn the_interface_speaks_french_once_chosen() {
        let dir = settings::temp_dir("french");
        let app = launch(&dir);
        assert!(shows(&app.ui, "Home"));
        click(&app.ui, &find(&app.ui, AccessibleRole::Tab, "Appearance"));
        // the language group takes the focus on a click on its current choice; the arrow moves the choice
        click(&app.ui, &find(&app.ui, AccessibleRole::RadioButton, "English"));
        press(&app.ui, Key::DownArrow);
        assert_eq!(find(&app.ui, AccessibleRole::RadioButton, "Français").accessible_checked(), Some(true));
        assert!(shows(&app.ui, "Accueil"), "the navigation pane is not in French");
        assert!(!shows(&app.ui, "Home"));
        assert!(std::fs::read_to_string(settings::file_in(&dir)).unwrap().contains("language = \"fr\""));
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn the_accent_takes_a_colour_and_refuses_anything_else() {
        let dir = settings::temp_dir("accent");
        let app = launch(&dir);
        let state = app.ui.global::<AppState>();
        assert!(state.invoke_choose_accent("#8764b8".into()));
        assert_eq!(state.get_accent_choice(), "#8764B8");
        assert!(!state.invoke_choose_accent("purple".into()));
        assert_eq!(state.get_accent_choice(), "#8764B8");
        assert!(state.invoke_choose_accent("".into()));
        assert_eq!(state.get_accent_choice(), "");
        let _ = std::fs::remove_dir_all(&dir);
    }

    /// What `f` does while a modifier key (Ctrl, Shift) is held down.
    fn holding(ui: &AppWindow, key: Key, f: impl FnOnce()) {
        ui.window().dispatch_event(WindowEvent::KeyPressed { text: key.into() });
        f();
        ui.window().dispatch_event(WindowEvent::KeyReleased { text: key.into() });
    }

    #[test]
    fn cancelled_navigation_can_be_reopened() {
        let dir = settings::temp_dir("navigation");
        let app = launch(&dir);
        let ui = &app.ui;
        click(ui, &find(ui, AccessibleRole::Tab, "About"));
        holding(ui, Key::Control, || press(ui, "k"));
        press(ui, Key::Escape);
        assert_eq!(ui.global::<AppState>().get_page(), crate::Page::About);
        holding(ui, Key::Control, || press(ui, "k"));
        press(ui, Key::Return);
        assert_eq!(ui.global::<AppState>().get_page(), crate::Page::Home);
        let _ = std::fs::remove_dir_all(&dir);
    }

    // @bodyshell:if gallery
    /// A click at a point of the window.
    fn click_at(ui: &AppWindow, x: f32, y: f32) {
        let position = LogicalPosition::new(x, y);
        let w = ui.window();
        w.dispatch_event(WindowEvent::PointerMoved { position });
        w.dispatch_event(WindowEvent::PointerPressed { position, button: PointerEventButton::Left });
        w.dispatch_event(WindowEvent::PointerReleased { position, button: PointerEventButton::Left });
        w.dispatch_event(WindowEvent::PointerExited);
    }

    /// Two clicks in a row on an element, as a double click makes them.
    fn double_click(ui: &AppWindow, e: &ElementHandle) {
        let (p, s) = (e.absolute_position(), e.size());
        let position = LogicalPosition::new(p.x + s.width / 2., p.y + s.height / 2.);
        let w = ui.window();
        w.dispatch_event(WindowEvent::PointerMoved { position });
        for _ in 0..2 {
            w.dispatch_event(WindowEvent::PointerPressed { position, button: PointerEventButton::Left });
            w.dispatch_event(WindowEvent::PointerReleased { position, button: PointerEventButton::Left });
        }
        w.dispatch_event(WindowEvent::PointerExited);
    }

    /// Whether a row of a list is selected.
    fn selected(ui: &AppWindow, item: &str) -> bool {
        find(ui, AccessibleRole::ListItem, item).accessible_item_selected() == Some(true)
    }

    #[test]
    fn every_component_of_the_gallery_works_with_the_keyboard_and_the_mouse() {
        use crate::GalleryState;
        let dir = settings::temp_dir("gallery");
        let app = launch(&dir);
        let ui = &app.ui;
        click(ui, &find(ui, AccessibleRole::Tab, "Components"));
        let gallery = ui.global::<GalleryState>();

        // a button: a click, then Space and Enter once it has the focus
        click(ui, &find(ui, AccessibleRole::Button, "Standard"));
        assert_eq!(gallery.get_clicks(), 1);
        press(ui, Key::Space);
        press(ui, Key::Return);
        assert_eq!(gallery.get_clicks(), 3);
        // Tab moves the focus to the next button
        press(ui, Key::Tab);
        press(ui, Key::Space);
        assert_eq!(gallery.get_clicks(), 4);

        // a checkbox and a switch: a click, then Space
        for label in ["Send me the news", "Notifications"] {
            let role = if label == "Notifications" { AccessibleRole::Switch } else { AccessibleRole::Checkbox };
            let before = find(ui, role, label).accessible_checked().unwrap();
            click(ui, &find(ui, role, label));
            assert_eq!(find(ui, role, label).accessible_checked(), Some(!before), "{label}: click");
            press(ui, Key::Space);
            assert_eq!(find(ui, role, label).accessible_checked(), Some(before), "{label}: Space");
        }

        // a box over two others: mixed while one of them is ticked; a click ticks them all, Space unticks them
        let every = || find(ui, AccessibleRole::Checkbox, "Every report");
        let ticked = |label: &str| find(ui, AccessibleRole::Checkbox, label).accessible_checked() == Some(true);
        assert_eq!(every().accessible_checked(), Some(false));
        assert_eq!(every().accessible_value().as_deref(), Some("Mixed"));
        click(ui, &every());
        assert_eq!(every().accessible_checked(), Some(true));
        assert_eq!(every().accessible_value().as_deref(), Some(""));
        assert!(ticked("Daily report") && ticked("Weekly report"));
        press(ui, Key::Space);
        assert_eq!(every().accessible_checked(), Some(false));
        assert!(!ticked("Daily report") && !ticked("Weekly report"));
        click(ui, &find(ui, AccessibleRole::Checkbox, "Weekly report"));
        assert_eq!(every().accessible_value().as_deref(), Some("Mixed"));
        press(ui, Key::Space);
        assert_eq!(every().accessible_value().as_deref(), Some(""));
        assert_eq!(every().accessible_checked(), Some(false));

        // radio buttons: a click, then the arrows
        click(ui, &find(ui, AccessibleRole::RadioButton, "Large"));
        assert_eq!(find(ui, AccessibleRole::RadioButton, "Large").accessible_checked(), Some(true));
        press(ui, Key::UpArrow);
        assert_eq!(find(ui, AccessibleRole::RadioButton, "Medium").accessible_checked(), Some(true));

        // the slider: the arrows, Home and End, then a click in its middle
        let volume = || find(ui, AccessibleRole::Slider, "Volume");
        click(ui, &volume());
        press(ui, Key::Home);
        assert_eq!(volume().accessible_value().as_deref(), Some("0"));
        press(ui, Key::RightArrow);
        assert_eq!(volume().accessible_value().as_deref(), Some("1"));
        press(ui, Key::End);
        assert_eq!(volume().accessible_value().as_deref(), Some("100"));
        click(ui, &volume());
        assert_eq!(volume().accessible_value().as_deref(), Some("50"));

        // the list: a click on a row, then the arrows, End and Home; Enter and a double click open a row
        click(ui, &find(ui, AccessibleRole::ListItem, "Drafts"));
        assert!(selected(ui, "Drafts"));
        press(ui, Key::DownArrow);
        assert!(selected(ui, "Sent") && !selected(ui, "Drafts"));
        press(ui, Key::End);
        assert!(selected(ui, "Deleted"));
        press(ui, Key::Home);
        assert!(selected(ui, "Inbox"));
        press(ui, Key::Return);
        assert!(shows(ui, "Opened: Inbox"));
        double_click(ui, &find(ui, AccessibleRole::ListItem, "Archive"));
        assert!(shows(ui, "Opened: Archive"));

        // the text field: its hint under it; a click on its label puts the focus in it; a name without a letter is
        // an error, which takes the hint's place
        let name = || find(ui, AccessibleRole::TextInput, "Your name");
        assert_eq!(name().accessible_description().as_deref(), Some("As the others will see it."));
        let label = name().absolute_position();
        click_at(ui, label.x + 8., label.y + 6.);
        press(ui, "4");
        assert_eq!(name().accessible_value().as_deref(), Some("4"));
        assert_eq!(name().accessible_description().as_deref(), Some("A name is written with letters."));
        press(ui, Key::Backspace);
        for c in ["A", "d", "a"] {
            press(ui, c);
        }
        assert_eq!(name().accessible_value().as_deref(), Some("Ada"));
        assert_eq!(name().accessible_description().as_deref(), Some("As the others will see it."));
        assert!(shows(ui, "Hello, Ada!"));
        // a disabled field takes neither the focus nor the keys
        let plan = || find(ui, AccessibleRole::TextInput, "Plan");
        assert_eq!(plan().accessible_enabled(), Some(false));
        click(ui, &plan());
        press(ui, "x");
        assert_eq!(plan().accessible_value().as_deref(), Some("Personal"));

        // the dialog: opened by a click, closed by Escape; opened by Enter, confirmed by Enter
        click(ui, &find(ui, AccessibleRole::Button, "Open the dialog"));
        assert!(gallery.get_dialog_open());
        press(ui, Key::Escape);
        assert!(!gallery.get_dialog_open());
        press(ui, Key::Return);
        assert!(gallery.get_dialog_open(), "Enter on the focused button opens the dialog again");
        press(ui, Key::Return);
        assert!(!gallery.get_dialog_open());
        assert!(shows(ui, "The draft was published."));
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn the_lists_menus_and_messages_of_the_gallery_work_with_the_keyboard_and_the_mouse() {
        use crate::{GalleryState, ToastState, TooltipState};
        use std::time::Duration;
        let dir = settings::temp_dir("gallery-more");
        let app = launch(&dir);
        let ui = &app.ui;
        click(ui, &find(ui, AccessibleRole::Tab, "Components"));
        let gallery = ui.global::<GalleryState>();

        // the text area: typing, then an error past 200 characters
        let message = || find(ui, AccessibleRole::TextInput, "Message");
        click(ui, &message());
        for c in ["H", "i"] {
            press(ui, c);
        }
        assert_eq!(message().accessible_value().as_deref(), Some("Hi"));
        message().set_accessible_value("x".repeat(205));
        assert_eq!(message().accessible_description().as_deref(), Some("At most 200 characters: 5 too many."));

        // the select: a click opens it, Escape closes it without a change; Down and Enter choose; letters jump
        let country = || find(ui, AccessibleRole::Combobox, "Country");
        click(ui, &country());
        assert_eq!(country().accessible_expanded(), Some(true));
        press(ui, Key::Escape);
        assert_eq!(country().accessible_expanded(), Some(false));
        assert_eq!(country().accessible_value().as_deref(), Some(""));
        press(ui, Key::Return);
        assert_eq!(country().accessible_expanded(), Some(true), "Enter opens the list again");
        press(ui, Key::DownArrow);
        press(ui, Key::Return);
        assert_eq!(country().accessible_value().as_deref(), Some("Canada"));
        press(ui, "s");
        press(ui, "w");
        press(ui, Key::Return);
        assert_eq!(country().accessible_value().as_deref(), Some("Switzerland"));
        press(ui, Key::Space);
        press(ui, Key::UpArrow);
        press(ui, Key::Escape);
        assert_eq!(country().accessible_value().as_deref(), Some("Switzerland"), "Escape keeps the value");

        // the menu: Enter opens it on its first item, Down skips the separator, Enter chooses; a disabled item stays
        let file = || find(ui, AccessibleRole::Button, "File");
        click(ui, &file());
        assert_eq!(file().accessible_expanded(), Some(true));
        press(ui, Key::Escape);
        assert_eq!(file().accessible_expanded(), Some(false));
        press(ui, Key::Return);
        press(ui, Key::DownArrow);
        press(ui, Key::DownArrow);
        press(ui, Key::Return);
        assert!(shows(ui, "Chosen: Word wrap"));
        assert_eq!(file().accessible_expanded(), Some(false));
        press(ui, Key::UpArrow);
        press(ui, Key::Return);
        assert_eq!(file().accessible_expanded(), Some(true), "the disabled Print… does nothing");
        press(ui, Key::Escape);

        // the confirmation: the focus starts on the safe answer
        click(ui, &find(ui, AccessibleRole::Button, "Delete the report…"));
        assert!(gallery.get_confirm_open());
        press(ui, Key::Return);
        assert!(!gallery.get_confirm_open());
        assert_eq!(gallery.get_confirm_answer(), 2);

        // the tabs: a click opens a tab and gives the row the focus, so the arrows go on from it
        let tab = |title: &str| find(ui, AccessibleRole::Tab, title).accessible_item_selected() == Some(true);
        click(ui, &find(ui, AccessibleRole::Tab, "Sharing"));
        assert!(tab("Sharing") && !tab("General"));
        assert!(shows(ui, "Only you can see this document."));
        press(ui, Key::RightArrow);
        assert!(tab("Sharing"), "the arrows move the focus, not the selection");
        press(ui, Key::Return);
        assert!(tab("Advanced"));
        assert!(shows(ui, "Nothing to change here yet."));
        // Tab comes back to the row on the selected tab, whatever tab the arrows left the focus on
        press(ui, Key::RightArrow);
        click(ui, &find(ui, AccessibleRole::Button, "Stop"));
        press(ui, Key::Tab);
        press(ui, Key::LeftArrow);
        press(ui, Key::Space);
        assert!(tab("Sharing"));
        // the row is one stop: Tab leaves it for the list after it
        press(ui, Key::Tab);
        press(ui, Key::DownArrow);
        assert!(selected(ui, "Inbox"));

        // the collapsible: a click, then Space
        let advanced = || find(ui, AccessibleRole::Button, "Advanced options");
        assert_eq!(advanced().accessible_expanded(), Some(false));
        click(ui, &advanced());
        assert_eq!(advanced().accessible_expanded(), Some(true));
        press(ui, Key::Space);
        assert_eq!(advanced().accessible_expanded(), Some(false));

        // the tooltip: shown a moment after the keyboard reaches its button, hidden by Escape
        let tooltip = ui.global::<TooltipState>();
        click(ui, &find(ui, AccessibleRole::Button, "New folder"));
        press(ui, Key::Tab);
        assert!(!tooltip.get_shown());
        i_slint_backend_testing::mock_elapsed_time(Duration::from_millis(800));
        assert!(tooltip.get_shown());
        assert_eq!(tooltip.get_text(), "Add a folder");
        let add = find(ui, AccessibleRole::Button, "Add");
        assert_eq!(tooltip.get_anchor_width(), add.size().width, "the tooltip is about the whole button");
        press(ui, Key::Escape);
        assert!(!tooltip.get_shown());

        // the toast: it goes away by itself, and its action runs once
        let toast = ui.global::<ToastState>();
        click(ui, &find(ui, AccessibleRole::Button, "Success"));
        assert!(toast.get_shown());
        // at the bottom right of the window, 16 px from its edges
        let shown = find(ui, AccessibleRole::Text, "Success: Message archived");
        let (p, s) = (shown.absolute_position(), shown.size());
        let window = ui.window().size().to_logical(ui.window().scale_factor());
        assert!((p.x + s.width + 16. - window.width).abs() < 1. && (p.y + s.height + 16. - window.height).abs() < 1., "{p:?} {s:?}");
        i_slint_backend_testing::mock_elapsed_time(Duration::from_secs(6));
        assert!(!toast.get_shown());
        click(ui, &find(ui, AccessibleRole::Button, "Success"));
        click(ui, &find(ui, AccessibleRole::Button, "Undo"));
        assert!(!toast.get_shown());
        assert!(shows(ui, "The message is back in the inbox."));
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn a_list_finds_a_row_by_its_first_letters_and_selects_several_rows() {
        use std::time::Duration;
        let dir = settings::temp_dir("gallery-lists");
        let app = launch(&dir);
        let ui = &app.ui;
        click(ui, &find(ui, AccessibleRole::Tab, "Components"));
        // a second apart, the letters start a new search
        let pause = || i_slint_backend_testing::mock_elapsed_time(Duration::from_millis(1100));

        // the first letters: from the row after the selected one, around to the top; letters typed together add up
        click(ui, &find(ui, AccessibleRole::ListItem, "Inbox"));
        press(ui, "j");
        assert!(selected(ui, "Junk"));
        pause();
        press(ui, "d");
        assert!(selected(ui, "Deleted"));
        pause();
        press(ui, "d");
        assert!(selected(ui, "Drafts"));
        pause();
        press(ui, "a");
        press(ui, "R");
        assert!(selected(ui, "Archive"));
        press(ui, "z");
        assert!(selected(ui, "Archive"), "no row starts with \"arz\"");
        pause();

        // several rows: a click selects one, Ctrl+click adds one, Shift with an arrow selects from the last one clicked
        let labels = ["Work", "Family", "Travel", "Receipts", "Ideas", "Later"];
        let chosen = || labels.iter().filter(|l| selected(ui, l)).copied().collect::<Vec<_>>();
        click(ui, &find(ui, AccessibleRole::ListItem, "Work"));
        assert_eq!(chosen(), ["Work"]);
        holding(ui, Key::Control, || click(ui, &find(ui, AccessibleRole::ListItem, "Travel")));
        assert_eq!(chosen(), ["Work", "Travel"]);
        holding(ui, Key::Shift, || press(ui, Key::DownArrow));
        assert_eq!(chosen(), ["Travel", "Receipts"]);
        // Ctrl with an arrow moves without selecting; Space adds the row there
        holding(ui, Key::Control, || press(ui, Key::DownArrow));
        assert_eq!(chosen(), ["Travel", "Receipts"]);
        press(ui, Key::Space);
        assert_eq!(chosen(), ["Travel", "Receipts", "Ideas"]);
        press(ui, Key::Space);
        assert_eq!(chosen(), ["Travel", "Receipts"]);
        // Shift+click selects from the last row added or taken out, Ctrl+A all, a click one again; the first letters
        // select the row they find
        holding(ui, Key::Shift, || click(ui, &find(ui, AccessibleRole::ListItem, "Family")));
        assert_eq!(chosen(), ["Family", "Travel", "Receipts", "Ideas"]);
        holding(ui, Key::Control, || press(ui, "a"));
        assert_eq!(chosen(), labels);
        click(ui, &find(ui, AccessibleRole::ListItem, "Family"));
        assert_eq!(chosen(), ["Family"]);
        press(ui, "l");
        assert_eq!(chosen(), ["Later"]);
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn a_list_keeps_its_rows_in_a_page_taller_than_the_window() {
        let dir = settings::temp_dir("gallery-short");
        let app = launch(&dir);
        let ui = &app.ui;
        click(ui, &find(ui, AccessibleRole::Tab, "Components"));
        // (found while the window shows them: the search skips what the page hides)
        let lists = [("Folders", 4.), ("Labels", 6.)].map(|(label, rows)| (find(ui, AccessibleRole::List, label), rows));
        ui.window().set_size(slint::LogicalSize::new(1000., 600.));
        // the rows the gallery asks for, 36 px each, and the frame's 8 px
        for (list, rows) in &lists {
            let height = list.size().height;
            assert!((height - (rows * 36. + 8.)).abs() < 0.5, "{:?}: {height} px", list.accessible_label());
        }
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn a_progress_bar_runs_while_the_total_is_unknown() {
        use std::time::Duration;
        let dir = settings::temp_dir("gallery-progress");
        let app = launch(&dir);
        let ui = &app.ui;
        click(ui, &find(ui, AccessibleRole::Tab, "Components"));
        let copying = || find(ui, AccessibleRole::ProgressIndicator, "Copying the files");
        let runner = || copying().query_descendants().match_id("ProgressBar::segment").find_first().unwrap().absolute_position().x;
        // no value to tell, and a bar that moves (motion on, whatever the machine's setting: CI runners turn
        // animations off)
        ui.global::<Theme>().set_reduced_motion(false);
        assert_eq!(copying().accessible_value().unwrap_or_default(), "");
        let before = runner();
        i_slint_backend_testing::mock_elapsed_time(Duration::from_millis(400));
        assert_ne!(runner(), before);
        // where the system asks for less motion, it stands still
        ui.global::<Theme>().set_reduced_motion(true);
        let still = runner();
        i_slint_backend_testing::mock_elapsed_time(Duration::from_millis(400));
        assert_eq!(runner(), still);
        ui.global::<Theme>().set_reduced_motion(false);
        // the task over, the bar is full and tells its value
        click(ui, &find(ui, AccessibleRole::Button, "Stop"));
        assert_eq!(copying().accessible_value().as_deref(), Some("100%"));
        assert_eq!(find(ui, AccessibleRole::ProgressIndicator, "Progress").accessible_value().as_deref(), Some("40%"));
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn the_table_sorts_numbers_as_numbers_and_texts_without_case() {
        use slint::{Model as _, ModelRc, StandardListViewItem, VecModel};
        let row = |a: &str, b: &str| ModelRc::new(VecModel::from(vec![StandardListViewItem::from(a), StandardListViewItem::from(b)]));
        let rows: TableRows = ModelRc::new(VecModel::from(vec![row("venus", "12104"), row("Earth", "12756"), row("Mars", "6792")]));
        let names = |rows: TableRows| rows.iter().map(|r| r.row_data(0).unwrap().text.to_string()).collect::<Vec<_>>();
        assert_eq!(names(sorted_rows(rows.clone(), 1, true)), ["Mars", "venus", "Earth"]);
        assert_eq!(names(sorted_rows(rows.clone(), 0, true)), ["Earth", "Mars", "venus"]);
        assert_eq!(names(sorted_rows(rows, 0, false)), ["venus", "Mars", "Earth"]);
    }
    // @bodyshell:end
}
