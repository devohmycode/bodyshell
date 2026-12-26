//! Settings > Appearance, in five tabs: **Theme** (light or dark, the accent colour, the look, and under "Fine settings",
//! folded at first, its shapes and details, its layout and the names of its colours), **Window** (its material and tint,
//! the frosted glass inside it and its blur, animations), **Text** (the fonts, the text size, page titles),
//! **Shortcuts** (the keys of the app's actions: `shortcuts.rs`) and **General** (the language, how long notifications
//! stay, the user layer, the way back to the default appearance). Every control writes to the settings
//! (`settings::update`), which applies and saves them; the shortcuts are in the user layer.
//!
//! A shape or a detail the user has not changed follows the theme (the built-in look, or the theme folder's `[style]`);
//! once changed, a button beside it goes back to the theme's value.
//!
//! The settings and their choices come from rustyfiles (`rf-app/src/settings_view.rs`, MIT).

use std::rc::Rc;

use gpui_kit::assets::IconName as L;
use gpui_kit::component::tooltip::Tooltip;
use gpui_kit::component::{Icon, h_flex, v_flex};
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::*;

use crate::accent;
use crate::app::{Page, Shell, act};
use crate::custom::{self, changes};
use crate::controls::{self, ButtonKind};
use crate::settings::{self, AnimPref, BackdropPref, Settings, ThemePref};
use crate::theme::{self, AccentButton, NavSelected, Palette, StyleOverrides};
use crate::themes;
use crate::i18n::{self, Lang, tr, tr_key, tr_with};

/// The accent colours offered beside the look's own blue: each reads on the dark glass as on the light one.
pub const ACCENT_CHOICES: [(u32, &str); 7] = [
    (0xF2856D, tr_key("Coral")),
    (0xE0B23A, tr_key("Honey")),
    (0x5FCB9A, tr_key("Mint")),
    (0x4FB8D6, tr_key("Glacier")),
    (0xF0A04B, tr_key("Amber")),
    (0xA690F0, tr_key("Lavender")),
    (0xE98AB4, tr_key("Pink")),
];

const THEMES: [(ThemePref, &str); 4] =
    [(ThemePref::System, tr_key("Follow the system")), (ThemePref::Light, tr_key("Light")), (ThemePref::Dark, tr_key("Dark")), (ThemePref::Black, tr_key("Black (OLED)"))];
const BACKDROPS: [(BackdropPref, &str); 4] =
    [(BackdropPref::Mica, tr_key("Mica")), (BackdropPref::MicaAlt, tr_key("Mica Alt")), (BackdropPref::Acrylic, tr_key("Acrylic")), (BackdropPref::Solid, tr_key("Solid"))];
const ANIMATIONS: [(AnimPref, &str); 3] = [(AnimPref::System, tr_key("Follow the system")), (AnimPref::On, tr_key("Enabled")), (AnimPref::Off, tr_key("Disabled"))];
const NAV_MARKS: [(NavSelected, &str); 2] = [(NavSelected::Accent, tr_key("In the accent")), (NavSelected::Text, tr_key("In the text's ink"))];
const ACCENT_FILLS: [(AccentButton, &str); 2] = [(AccentButton::Wash, tr_key("A wash of the accent")), (AccentButton::Solid, tr_key("The accent itself"))];
const WEIGHTS: [(f32, &str); 5] = [(400., tr_key("Regular")), (500., tr_key("Medium weight")), (600., tr_key("Semibold")), (700., tr_key("Bold")), (800., tr_key("Extra bold"))];

/// A tab of the page.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Default)]
pub enum Tab {
    #[default]
    Theme,
    Window,
    Text,
    Shortcuts,
    General,
}

const TABS: [(Tab, &str); 5] =
    [(Tab::Theme, tr_key("Theme")), (Tab::Window, tr_key("Window")), (Tab::Text, tr_key("Text")), (Tab::Shortcuts, tr_key("Shortcuts")), (Tab::General, tr_key("General"))];

impl Tab {
    /// Its name in English, as the code writes it.
    pub fn title_en(self) -> &'static str {
        TABS.iter().find(|(tab, _)| *tab == self).map_or("", |(_, name)| name)
    }
}

fn labels<T>(choices: &[(T, &'static str)]) -> Vec<SharedString> {
    choices.iter().map(|(_, label)| SharedString::from(tr(label))).collect()
}

/// The round swatches of the accent colours; the one in use wears a ring.
fn swatches(p: &Palette, current: Option<u32>) -> AnyElement {
    let (chosen, ring) = (p.text, controls::focus_ring(p));
    h_flex()
        .flex_wrap()
        .gap_2()
        .children(ACCENT_CHOICES.iter().enumerate().map(|(i, (color, name))| {
            let (color, name) = (*color, tr(name));
            let selected = current == Some(color);
            let swatch = div()
                .id(("accent-swatch", i))
                .size(px(28.))
                .flex()
                .items_center()
                .justify_center()
                .rounded_full()
                .border_2()
                .border_color(if selected { chosen } else { transparent_black() })
                .cursor_pointer()
                .focus_visible(move |s| s.border_color(ring))
                .tooltip(move |w, cx| Tooltip::new(name).build(w, cx))
                .child(div().size(px(20.)).rounded_full().bg(theme::hex(color)))
                .on_click(move |_, _, cx| settings::update(cx, |s| s.accent_color = accent::to_hex(color)));
            controls::tab_stop(swatch)
        }))
        .into_any_element()
}

/// The window's tint: how much of what is behind the window it hides. A slider over its opacity, the value beside it
/// and, once the user has moved it, a button back to the theme's own. Greyed where nothing shows through the window.
/// Also on the "Frosted glass" page, under another `id`.
pub fn tint_card(id: &'static str, p: &Palette, cx: &mut App) -> AnyElement {
    let s = settings::get(cx).clone();
    let title = tr("Window tint");
    if !theme::window_shows_through(&s.appearance()) {
        let why = if !settings::materials_available() {
            tr("Needs Mica or Acrylic, on Windows 11 22H2 or later: the window is solid here")
        } else if s.effective_theme() == ThemePref::Black {
            tr("The black theme is always solid: nothing may show through")
        } else {
            tr("With the Solid material nothing shows through: choose Acrylic or Mica")
        };
        return controls::card(p, L::Contrast, title, Some(why), controls::disabled_button(p, tr("Opaque")));
    }
    let percent = theme::tint_percent(p.window_bg);
    let own = s.window_tint.is_none();
    let value = if own { tr_with("{value} (theme)", &[("value", &crate::i18n::percent(percent))]) } else { crate::i18n::percent(percent) };
    let control = h_flex()
        .gap_3()
        .items_center()
        .child(div().min_w(px(84.)).text_sm().text_color(p.text_secondary).child(value))
        .child(controls::slider(id, p, percent.saturating_sub(theme::MIN_TINT), 100 - theme::MIN_TINT, |v, cx| settings::update(cx, |s| s.window_tint = Some(theme::MIN_TINT + v)), cx))
        .when(!own, |d| {
            d.child(controls::icon_button(SharedString::from(format!("{id}-reset")), p, L::RotateCcw, tr("Back to the theme's tint"), |_, cx| {
                settings::update(cx, |s| s.window_tint = None)
            }))
        })
        .into_any_element();
    controls::card(p, L::Contrast, title, Some(tr("The lighter it is, the more the desktop shows through behind the window")), control)
}

/// A number of the style, set with a slider: its range and step in the units shown, the unit, and how many units
/// make one of the style's (100 for a fraction shown in percent).
struct Num {
    id: &'static str,
    min: f32,
    max: f32,
    step: f32,
    unit: &'static str,
    factor: f32,
}

impl Num {
    const fn px(id: &'static str, min: f32, max: f32, step: f32) -> Self {
        Self { id, min, max, step, unit: "px", factor: 1. }
    }

    fn show(&self, value: f32) -> String {
        let shown = value * self.factor;
        let number = if shown.fract().abs() < 0.05 { format!("{}", shown.round()) } else { i18n::decimal(format!("{shown:.1}")) };
        format!("{number} {}", self.unit)
    }
}

/// The setter of one of the user's changes to the style: `None` goes back to the theme's value.
type SetStyle<T> = Rc<dyn Fn(&mut StyleOverrides, Option<T>)>;

/// The setter of one of the user's appearance overrides on `Settings`: `None` goes back to the theme's value.
type SetOpt<T> = Rc<dyn Fn(&mut Settings, Option<T>)>;

/// A button back to the theme's value, shown once the user changed it.
fn reset_button(id: &'static str, p: &Palette, overridden: bool, reset: impl Fn(&mut App) + 'static) -> Option<AnyElement> {
    overridden.then(|| controls::icon_button(SharedString::from(format!("{id}-reset")), p, L::RotateCcw, tr("Back to the theme's value"), move |_, cx| reset(cx)))
}

/// A slider over a number of the style, its value beside it ("(theme)" while the theme's), and the button back.
fn number_control(num: Num, p: &Palette, value: f32, overridden: bool, set: SetStyle<f32>, cx: &mut App) -> AnyElement {
    let steps = ((num.max - num.min) / num.step).round().clamp(1., 255.) as u8;
    let at = ((value * num.factor - num.min) / num.step).round().clamp(0., f32::from(steps)) as u8;
    let shown = num.show(value);
    let label = if overridden { shown } else { tr_with("{value} (theme)", &[("value", &shown)]) };
    let (min, step, factor) = (num.min, num.step, num.factor);
    let on_slide = set.clone();
    h_flex()
        .gap_3()
        .items_center()
        .child(div().min_w(px(96.)).text_sm().text_color(p.text_secondary).child(label))
        .child(controls::slider(num.id, p, at, steps, move |v, cx| {
            let stored = (min + f32::from(v) * step) / factor;
            settings::update(cx, |s| on_slide(&mut s.style, Some(stored)))
        }, cx))
        .children(reset_button(num.id, p, overridden, move |cx| settings::update(cx, |s| set(&mut s.style, None))))
        .into_any_element()
}

/// A switch over a boolean appearance setting, and the button back to the theme's value.
fn bool_control(id: &'static str, p: &Palette, value: bool, overridden: bool, set: SetOpt<bool>) -> AnyElement {
    let on_toggle = set.clone();
    h_flex()
        .gap_3()
        .items_center()
        .children((!overridden).then(|| div().text_sm().text_color(p.text_secondary).child(tr("Theme's"))))
        .child(controls::switch(id, p, value, move |_, cx| settings::update(cx, |s| on_toggle(s, Some(!value)))))
        .children(reset_button(id, p, overridden, move |cx| settings::update(cx, |s| set(s, None))))
        .into_any_element()
}

/// A list over a choice appearance setting: first the theme's ("Theme's (…)"), then each choice.
fn choice_control<T: Copy + PartialEq + 'static>(id: &'static str, p: &Palette, choices: &'static [(T, &'static str)], theme_value: T, current: Option<T>, set: SetOpt<T>, cx: &mut App) -> AnyElement {
    let theme_label = choices.iter().find(|(v, _)| *v == theme_value).map_or("", |(_, l)| tr(l));
    let mut options: Vec<SharedString> = vec![tr_with("Theme's ({value})", &[("value", &theme_label)]).into()];
    options.extend(labels(choices));
    let at = current.and_then(|c| choices.iter().position(|(v, _)| *v == c)).map_or(0, |i| i + 1);
    controls::dropdown(id, p, at, options, move |i, _, cx| {
        let value = i.checked_sub(1).map(|i| choices[i].0);
        settings::update(cx, |s| set(s, value));
    }, cx)
}

/// The palette's colours by their names in `theme.toml`, as small labelled swatches.
fn tokens(p: &Palette) -> AnyElement {
    h_flex()
        .flex_wrap()
        .px_4()
        .py_3()
        .gap_x_4()
        .gap_y_2()
        .children(themes::COLOR_KEYS.iter().filter_map(|key| {
            let color = themes::color_of(p, key)?;
            Some(
                h_flex()
                    .w(px(180.))
                    .gap_2()
                    .items_center()
                    .child(div().size(px(18.)).flex_shrink_0().rounded(px(4.)).border_1().border_color(p.border).bg(color))
                    .child(div().text_xs().text_color(p.text_secondary).child(*key)),
            )
        }))
        .into_any_element()
}

pub fn render(shell: &mut Shell, p: &Palette, _window: &mut Window, cx: &mut Context<Shell>) -> Vec<AnyElement> {
    let at = TABS.iter().position(|(tab, _)| *tab == shell.look_tab).unwrap_or(0);
    let shell_ref = cx.entity().downgrade();
    let tabs = controls::tabs("appearance-tabs", p, &labels(&TABS), at, move |i, _, cx| {
        let _ = shell_ref.update(cx, |this, cx| {
            this.look_tab = TABS[i].0;
            this.shortcuts.stop();
            cx.notify();
        });
    });
    let mut page = vec![
        controls::page_header(p, tr("Appearance"), tr("These settings apply at once and are kept from one session to the next.")),
        // (in a row of its own, or the tabs would stretch over the page's width)
        h_flex().pb_2().child(tabs).into_any_element(),
    ];
    page.extend(match shell.look_tab {
        Tab::Theme => theme_tab(shell, p, cx),
        Tab::Window => window_tab(p, cx),
        Tab::Text => text_tab(shell, p, cx),
        Tab::Shortcuts => super::shortcuts::tab(shell, p, cx),
        Tab::General => general_tab(shell, p, cx),
    });
    page
}

/// Light or dark, the accent colour, the look, and what "Fine settings" unfolds.
fn theme_tab(shell: &Shell, p: &Palette, cx: &mut Context<Shell>) -> Vec<AnyElement> {
    let s = settings::get(cx).clone();
    let theme_look = theme::theme_style();

    // ---- theme
    let theme_card = controls::card(
        p,
        L::SunMoon,
        tr("App theme"),
        Some(tr("Light, dark, or pure black for OLED screens")),
        choice_control("set-theme", p, &THEMES, theme_look.theme, s.theme, Rc::new(|s, v| s.theme = v), cx),
    );

    // ---- accent colour
    let follows_system = s.accent_color.is_empty();
    let current = accent::override_color();
    // (the colour in use: Graphite's or the theme's own while no colour of the user's comes over it)
    let theme_accent = theme::hex_of(p.accent);
    let preview = h_flex()
        .gap_2()
        .items_center()
        .child(div().text_sm().text_color(p.text_secondary).child(if follows_system { tr("Theme").to_string() } else { s.accent_color.clone() }))
        .child(div().size(px(20.)).rounded_full().border_1().border_color(p.border).bg(p.accent))
        .into_any_element();
    let hex_field = shell.hex_input.clone();
    let apply_hex = act(cx, |this, cx| this.apply_hex(cx));
    let accent_card = controls::expander(
        "set-accent",
        p,
        L::Droplet,
        tr("Accent colour"),
        Some(tr("The colour of main buttons, selections and switches")),
        Some(preview),
        |_| {
            vec![
                controls::sub(
                    p,
                    tr("Use the theme's colour"),
                    Some(tr("The look's own colour, bright in the dark theme and deeper in the light one")),
                    controls::switch("set-accent-system", p, follows_system, move |_, cx| {
                        // off: the colour in use becomes the app's own, to be changed below
                        let own = if follows_system { accent::to_hex(theme_accent) } else { String::new() };
                        settings::update(cx, |s| s.accent_color = own.clone());
                    }),
                ),
                controls::sub(p, tr("Suggested colours"), None, swatches(p, current)),
                controls::sub(
                    p,
                    tr("Custom colour"),
                    Some(tr("As #RRGGBB, then Enter")),
                    h_flex().gap_2().items_center().child(div().w(px(130.)).child(controls::text_field(p, &hex_field))).child(controls::button("set-accent-apply", p, tr("Apply"), apply_hex)).into_any_element(),
                ),
            ]
        },
        cx,
    );

    // ---- the look: Graphite, a theme of the library or one of the user's folders
    let looks = themes::choices();
    let mut look_labels: Vec<SharedString> = vec![tr("Graphite (default)").into()];
    look_labels.extend(looks.iter().map(|f| SharedString::from(f.clone())));
    let look_at = looks.iter().position(|f| *f == s.theme_folder).map_or(0, |i| i + 1);
    let folder_card = controls::expander(
        "set-theme-folder",
        p,
        L::SwatchBook,
        tr("Look"),
        Some(tr("Graphite by default, a theme of the library, or one of yours from the themes folder")),
        Some(controls::dropdown("set-theme-folder-list", p, look_at, look_labels, move |i, _, cx| {
            let look = i.checked_sub(1).and_then(|i| looks.get(i)).cloned().unwrap_or_default();
            settings::update(cx, |s| s.theme_folder = look.clone());
        }, cx)),
        |_| {
            vec![
                controls::sub(
                    p,
                    tr("Themes folder"),
                    Some(tr("Each subfolder with a theme.toml is a theme; one named as a theme of the library takes its place. docs/themes.md tells how.")),
                    h_flex()
                        .gap_2()
                        .child(controls::button_of("set-theme-open", p, ButtonKind::Standard, Some(L::FolderOpen), tr("Open"), |_, cx| super::open_folder(themes::dir(), cx)))
                        .child(controls::button_of("set-theme-reload", p, ButtonKind::Standard, Some(L::RotateCcw), tr("Reload"), |_, cx| {
                            // the files were edited: read them again, then redraw (the list of folders with it)
                            themes::reload();
                            settings::apply_component_theme(cx);
                            cx.refresh_windows();
                        }))
                        .into_any_element(),
                ),
            ]
        },
        cx,
    );

    // ---- the finer settings
    let fine = shell.fine_look;
    let fine_card = controls::card(
        p,
        L::SlidersHorizontal,
        tr("Fine settings"),
        Some(tr("Shapes and details, layout, and the names of the colours for a theme of your own")),
        controls::button("set-fine", p, if fine { tr("Hide") } else { tr("Show") }, act(cx, |this, _| this.fine_look = !this.fine_look)),
    );

    let mut tab = vec![sample(p), theme_card, accent_card, folder_card, fine_card];
    if fine {
        tab.extend(fine_settings(p, cx));
    }
    tab
}

/// What shows through the window, the glass inside it, and what moves.
fn window_tab(p: &Palette, cx: &mut App) -> Vec<AnyElement> {
    let s = settings::get(cx).clone();
    let materials = settings::materials_available();
    let (look, theme_look, mine) = (theme::style(), theme::theme_style(), s.style.clone());

    // ---- window material
    let black = s.effective_theme() == ThemePref::Black;
    let material_title = tr("Window material");
    let backdrop_card = if !materials {
        controls::card(p, L::Layers, material_title, Some(tr("Mica and Acrylic need Windows 11 22H2 or later: the window is solid here")), controls::disabled_button(p, tr("Solid")))
    } else if black {
        controls::card(p, L::Layers, material_title, Some(tr("The black theme is always solid: nothing may show through")), controls::disabled_button(p, tr("Solid")))
    } else {
        controls::card(
            p,
            L::Layers,
            material_title,
            Some(tr("What shows through behind the window: what is under it, blurred (Acrylic, the glass the look is made for), the wallpaper (Mica), or nothing (Solid)")),
            choice_control("set-backdrop", p, &BACKDROPS, theme_look.backdrop, s.backdrop, Rc::new(|s, v| s.backdrop = v), cx),
        )
    };

    let tint = tint_card("set-window-tint", p, cx);

    // ---- frosted glass inside the window, and its blur
    let glass_card = controls::card(
        p,
        L::Blend,
        tr("Frosted glass"),
        Some(tr("Menus, lists, the dialog and islands blur what is under them. Without it they are opaque.")),
        bool_control("set-glass", p, s.effective_glass(), s.glass.is_some(), Rc::new(|s, v| s.glass = v)),
    );
    let card_glass_card = controls::card(
        p,
        L::LayoutGrid,
        tr("Glass cards"),
        Some(tr("The cards on the page blur what is under them, as the islands do. The desktop behind the window is the material's to blur.")),
        bool_control("set-card-glass", p, s.effective_card_glass(), s.card_glass.is_some(), Rc::new(|s, v| s.card_glass = v)),
    );
    // @bodyshell:if agents
    // ---- frost on the composer
    let frost_card = controls::card(
        p,
        L::Snowflake,
        tr("Frost on the prompt input"),
        Some(tr("Ice grows from the corners of the field where a prompt is written, behind its text")),
        bool_control("set-prompt-frost", p, s.effective_prompt_frost(), s.prompt_frost.is_some(), Rc::new(|s, v| s.prompt_frost = v)),
    );
    // @bodyshell:end
    let blur_menu_card = controls::card(
        p,
        L::Droplets,
        tr("Blur of menus and the dialog"),
        Some(tr("How far their glass blurs the page under it")),
        number_control(Num::px("set-blur-menu", 0., 48., 1.), p, look.blur_menu, mine.blur_menu.is_some(), Rc::new(|o, v| o.blur_menu = v), cx),
    );
    let blur_island_card = controls::card(
        p,
        L::Droplets,
        tr("Blur of islands"),
        Some(tr("The bars of controls resting over the page")),
        number_control(Num::px("set-blur-island", 0., 48., 1.), p, look.blur_island, mine.blur_island.is_some(), Rc::new(|o, v| o.blur_island = v), cx),
    );

    // ---- animations
    let anim_card = controls::card(
        p,
        L::Sparkles,
        tr("Animations"),
        Some(tr("The pane that folds, the page that arrives. The system has its own setting, followed by default.")),
        choice_control("set-animations", p, &ANIMATIONS, theme_look.animations, s.animations, Rc::new(|s, v| s.animations = v), cx),
    );

    vec![
        backdrop_card,
        tint,
        glass_card,
        card_glass_card,
        blur_menu_card,
        blur_island_card,
        // @bodyshell:if agents
        frost_card,
        // @bodyshell:end
        anim_card,
    ]
}

/// The look's shapes and details, its layout, and its colours by name.
fn fine_settings(p: &Palette, cx: &mut App) -> Vec<AnyElement> {
    let (look, theme_look, mine) = (theme::style(), theme::theme_style(), settings::get(cx).style.clone());

    // ---- shapes
    let radius_card = controls::card(
        p,
        L::SquareRoundCorner,
        tr("Corner radius"),
        Some(tr("Of the cards; buttons, menus and the dialog follow in proportion")),
        number_control(Num::px("set-radius", 0., 32., 1.), p, look.radius, mine.radius.is_some(), Rc::new(|o, v| {
            o.radius = v;
            // (the small and the dialog corners follow the card's, in the theme's proportions)
            o.radius_small = None;
            o.radius_dialog = None;
        }), cx),
    );
    let smoothing_card = controls::card(
        p,
        L::Spline,
        tr("Corner smoothing"),
        Some(tr("From circular corners (0%) to squircles that flow into the sides")),
        number_control(Num { id: "set-smoothing", min: 0., max: 100., step: 5., unit: "%", factor: 100. }, p, look.smoothing, mine.smoothing.is_some(), Rc::new(|o, v| o.smoothing = v), cx),
    );
    let sheen_card = controls::card(
        p,
        L::Sparkle,
        tr("Sheen on the glass"),
        Some(tr("A thin line of light along the top of glass panels and cards")),
        bool_control("set-sheen", p, look.sheen, mine.sheen.is_some(), Rc::new(|s, v| s.style.sheen = v)),
    );
    let nav_card = controls::card(
        p,
        L::PanelLeft,
        tr("Page shown in the pane"),
        Some(tr("How the navigation pane marks the page open")),
        choice_control("set-nav-mark", p, &NAV_MARKS, theme_look.nav_selected, mine.nav_selected, Rc::new(|s, v| s.style.nav_selected = v), cx),
    );
    let accent_button_card = controls::card(
        p,
        L::Droplet,
        tr("“Accent” button"),
        Some(tr("Its fill, beside the main button filled with the accent")),
        choice_control("set-accent-button", p, &ACCENT_FILLS, theme_look.accent_button, mine.accent_button, Rc::new(|s, v| s.style.accent_button = v), cx),
    );

    // ---- layout
    let page_card_card = controls::card(
        p,
        L::LayoutPanelLeft,
        tr("Page in a card"),
        Some(tr("Off, the page rests on the window's glass; on, it sits in a card set into it")),
        bool_control("set-page-card", p, look.page_card, mine.page_card.is_some(), Rc::new(|s, v| s.style.page_card = v)),
    );
    let rows_card = controls::card(
        p,
        L::Rows3,
        tr("Row height"),
        Some(tr("Of the navigation pane, menus and lists")),
        number_control(Num::px("set-row-height", 20., 44., 1.), p, look.row_height, mine.row_height.is_some(), Rc::new(|o, v| o.row_height = v), cx),
    );
    let sidebar_card = controls::card(
        p,
        L::MoveHorizontal,
        tr("Pane width"),
        Some(tr("The navigation pane, when it is open")),
        number_control(Num::px("set-sidebar-width", 160., 360., 4.), p, look.sidebar_width, mine.sidebar_width.is_some(), Rc::new(|o, v| o.sidebar_width = v), cx),
    );
    let padding_card = controls::card(
        p,
        L::StretchHorizontal,
        tr("Page margins"),
        Some(tr("The room at the left and right of the page's text")),
        number_control(Num::px("set-page-padding", 8., 72., 2.), p, look.page_padding, mine.page_padding.is_some(), Rc::new(|o, v| o.page_padding = v), cx),
    );
    let titlebar_card = controls::card(
        p,
        L::PanelTop,
        tr("Title bar height"),
        None,
        number_control(Num::px("set-titlebar-height", 28., 64., 2.), p, look.titlebar_height, mine.titlebar_height.is_some(), Rc::new(|o, v| o.titlebar_height = v), cx),
    );

    let tokens_card = controls::expander("set-tokens", p, L::PaintBucket, tr("Palette colours"), Some(tr("The names to use in theme.toml, with their current colour")), None, |_| vec![tokens(p)], cx);

    vec![
        controls::section(p, tr("Shapes and details")),
        radius_card,
        smoothing_card,
        sheen_card,
        nav_card,
        accent_button_card,
        controls::section(p, tr("Layout")),
        page_card_card,
        rows_card,
        sidebar_card,
        padding_card,
        titlebar_card,
        controls::section(p, tr("Custom theme")),
        tokens_card,
    ]
}

/// The fonts, the text size and the page titles.
fn text_tab(shell: &Shell, p: &Palette, cx: &mut App) -> Vec<AnyElement> {
    let s = settings::get(cx).clone();
    let (look, theme_look, mine) = (theme::style(), theme::theme_style(), s.style.clone());

    let mut font_labels: Vec<SharedString> = vec![tr_with("Look's font ({font})", &[("font", &theme_look.font)]).into()];
    font_labels.extend(shell.fonts.iter().cloned());
    let font_at = s.font.as_ref().and_then(|f| shell.fonts.iter().position(|name| name.as_ref() == f.as_str())).map_or(0, |i| i + 1);
    let fonts = shell.fonts.clone();
    let font_card = controls::card(
        p,
        L::Type,
        tr("Font"),
        Some(tr("Instrument Sans, which comes with the app (or the theme folder's), or a font installed on this PC")),
        controls::dropdown("set-font", p, font_at, font_labels, move |i, _, cx| {
            let font = i.checked_sub(1).and_then(|i| fonts.get(i)).map(|f| f.to_string());
            settings::update(cx, |s| s.font = font.clone());
        }, cx),
    );
    // the code font: the theme's, the system's own monospace, or an installed font
    let theme_mono = if theme_look.mono.eq_ignore_ascii_case("system") { crate::theme::SYSTEM_MONO.to_string() } else { theme_look.mono.clone() };
    let mut mono_labels: Vec<SharedString> = vec![tr_with("Look's font ({font})", &[("font", &theme_mono)]).into(), tr_with("System font ({font})", &[("font", &crate::theme::SYSTEM_MONO)]).into()];
    mono_labels.extend(shell.fonts.iter().cloned());
    let mono_at = match mine.mono.as_deref() {
        None => 0,
        Some(m) if m.eq_ignore_ascii_case("system") => 1,
        Some(m) => shell.fonts.iter().position(|name| name.as_ref() == m).map_or(0, |i| i + 2),
    };
    let fonts = shell.fonts.clone();
    let mono_card = controls::card(
        p,
        L::CodeXml,
        tr("Code font"),
        Some(tr("For code, paths and figures: JetBrains Mono, which comes with the app, the system's, or an installed font")),
        controls::dropdown("set-mono", p, mono_at, mono_labels, move |i, _, cx| {
            let mono = match i {
                0 => None,
                1 => Some("system".to_string()),
                i => fonts.get(i - 2).map(|f| f.to_string()),
            };
            settings::update(cx, |s| s.style.mono = mono.clone());
        }, cx),
    );
    let committed_px = settings::body_px_for(s.effective_font_scale());
    let overridden_scale = s.font_scale.is_some();
    let draft_px = controls::slider_draft("set-font-scale", cx).map(|v| settings::MIN_BODY_PX + u32::from(v));
    let shown_px = draft_px.unwrap_or(committed_px);
    let scale_label = if !overridden_scale && draft_px.is_none() {
        tr_with("{value} (theme)", &[("value", &format!("{shown_px} px"))])
    } else {
        format!("{shown_px} px")
    };
    let max_step = (settings::MAX_BODY_PX - settings::MIN_BODY_PX) as u8;
    let step_val = (committed_px - settings::MIN_BODY_PX) as u8;
    let scale_control = h_flex()
        .gap_3()
        .items_center()
        .child(div().w(rems(8.5)).flex_shrink_0().text_sm().text_color(p.text_secondary).child(scale_label))
        .child(controls::slider_on_release("set-font-scale", p, step_val, max_step, |v, cx| {
            let px_val = settings::MIN_BODY_PX + u32::from(v);
            settings::update(cx, |s| s.font_scale = Some(settings::scale_for_body_px(px_val)));
        }, cx))
        .children(reset_button("set-font-scale", p, overridden_scale, |cx| {
            settings::update(cx, |s| s.font_scale = None);
        }))
        .into_any_element();
    let scale_card = controls::card(
        p,
        L::ALargeSmall,
        tr("Text size"),
        Some(tr("Makes the text larger or smaller, and the spacing that depends on it")),
        scale_control,
    );
    let weight_label = WEIGHTS.iter().min_by_key(|(w, _)| (w - look.title_weight).abs() as u32).map_or("", |(_, l)| tr(l));
    let titles_card = controls::expander(
        "set-titles",
        p,
        L::Heading,
        tr("Page titles"),
        Some(tr("The large title at the top of each page")),
        Some(div().text_sm().text_color(p.text_secondary).child(format!("{} px, {weight_label}", look.title_size.round())).into_any_element()),
        |cx| {
            vec![
                controls::sub(
                    p,
                    tr("Size"),
                    Some(tr("At the normal text size")),
                    number_control(Num::px("set-title-size", 16., 48., 1.), p, look.title_size, mine.title_size.is_some(), Rc::new(|o, v| o.title_size = v), cx),
                ),
                controls::sub(
                    p,
                    tr("Weight"),
                    None,
                    {
                        let theme_weight = WEIGHTS.iter().map(|(w, _)| *w).min_by_key(|w| (w - theme_look.title_weight).abs() as u32).unwrap_or(700.);
                        choice_control("set-title-weight", p, &WEIGHTS, theme_weight, mine.title_weight, Rc::new(|s, v| s.style.title_weight = v), cx)
                    },
                ),
                controls::sub(
                    p,
                    tr("Letter spacing"),
                    Some(tr("Below 0 draws the letters closer")),
                    number_control(Num { id: "set-title-tracking", min: -2., max: 2., step: 0.05, unit: "px", factor: 1. }, p, look.title_tracking, mine.title_tracking.is_some(), Rc::new(|o, v| o.title_tracking = v), cx),
                ),
            ]
        },
        cx,
    );

    vec![sample(p), font_card, mono_card, scale_card, titles_card]
}

/// The language, how long notifications stay, the user layer, and the way back to the default appearance.
fn general_tab(shell: &Shell, p: &Palette, cx: &mut Context<Shell>) -> Vec<AnyElement> {
    let s = settings::get(cx).clone();

    // ---- language
    let lang_at = Lang::ALL.iter().position(|(l, _)| *l == s.language).unwrap_or(0);
    let language_card = controls::card(
        p,
        L::Languages,
        tr("Language"),
        Some(tr("The language of the interface. The system's until you choose another.")),
        controls::dropdown("set-language", p, lang_at, Lang::ALL.iter().map(|(_, name)| SharedString::from(*name)).collect(), |i, _, cx| {
            settings::update(cx, |s| s.language = Lang::ALL[i].0)
        }, cx),
    );

    // ---- notifications
    let stay_card = controls::card(
        p,
        L::Pin,
        tr("Keep notifications on screen"),
        Some(tr("They stay until you click their close button.")),
        controls::switch("set-toasts-stay", p, s.toasts_stay, |_, cx| settings::update(cx, |s| s.toasts_stay = !s.toasts_stay)),
    );
    // (of no use while they stay until closed)
    let life_card = (!s.toasts_stay).then(|| {
        let (least, most) = (settings::MIN_TOAST_SECONDS, settings::MAX_TOAST_SECONDS);
        let seconds = controls::slider_draft("set-toast-seconds", cx).map_or(s.toast_seconds(), |v| least + u32::from(v));
        let slider = controls::slider_on_release(
            "set-toast-seconds",
            p,
            (s.toast_seconds() - least) as u8,
            (most - least) as u8,
            move |v, cx| settings::update(cx, |s| s.toast_seconds = least + u32::from(v)),
            cx,
        );
        let control = h_flex()
            .gap_3()
            .items_center()
            .child(div().min_w(px(40.)).text_sm().text_color(p.text_secondary).child(tr_with("{n} s", &[("n", &seconds)])))
            .child(slider);
        controls::card(
            p,
            L::Timer,
            tr("Display time of notifications"),
            Some(tr("From 1 to 30 seconds, at least 10 with a button; the pointer on a notification holds it. An error, or a text too long to be shown whole, stays until you close it.")),
            control.into_any_element(),
        )
    });

    // ---- the user layer
    let custom_card = customizations(shell, p, cx);

    // ---- reset
    let reset_card = controls::card(
        p,
        L::RotateCcw,
        tr("Restore the default appearance"),
        Some(tr("Theme, colour, material, tint, frosted glass, animations, shapes, fonts and text size; the language stays")),
        controls::button("set-reset", p, tr("Restore"), act(cx, |this, _| this.restoring_look = true)),
    );

    [Some(language_card), Some(stay_card), life_card, Some(custom_card), Some(reset_card)].into_iter().flatten().collect()
}

/// The question before the appearance goes back to its default.
pub fn question(shell: &mut Shell, p: &Palette, cx: &mut Context<Shell>) -> Option<AnyElement> {
    // (it goes with the tab that asked it)
    if shell.page != Page::Appearance || shell.look_tab != Tab::General {
        shell.restoring_look = false;
    }
    if !shell.restoring_look {
        return None;
    }
    Some(controls::confirm_dialog(
        p,
        tr("Restore the default appearance?"),
        tr("Your choices of theme, colour, material, tint, frosted glass, animations, shapes, fonts and text size are lost. The language and the notification settings do not change."),
        tr("Cancel"),
        tr("Restore"),
        ButtonKind::Danger,
        act(cx, |this, _| this.restoring_look = false),
        act(cx, |this, cx| {
            this.restoring_look = false;
            settings::update(cx, |s| *s = s.with_default_look());
        }),
        cx,
    ))
}

/// A card that shows the theme, the accent and the fonts at work.
fn sample(p: &Palette) -> AnyElement {
    v_flex()
        .relative()
        .w_full()
        .p_4()
        .gap_2()
        .rounded(theme::radius()).rounded_smoothing(theme::smoothing())
        .bg(p.tile_bg)
        .border_1()
        .border_color(p.divider)
        .child(div().text_xs().text_color(p.text_tertiary).child(tr("Preview")))
        .child(div().text_lg().font_weight(FontWeight::SEMIBOLD).child(tr("The quick brown fox jumps over the lazy dog")))
        .child(div().text_sm().text_color(p.text_secondary).child(tr("Secondary text, on a card that rests on the page.")))
        .child(div().text_sm().font_family(crate::ai::look::mono()).text_color(p.text_secondary).child("fn main() { println!(\"0123456789\"); }"))
        .child(
            h_flex()
                .gap_2()
                .items_center()
                .child(controls::button_of("sample-primary", p, ButtonKind::Primary, Some(L::Check), tr("Main action"), |_, _| {}))
                .child(controls::button_of("sample-accent", p, ButtonKind::Accent, None, tr("Accent"), |_, _| {}))
                .child(controls::button("sample-standard", p, tr("Secondary action"), |_, _| {}))
                .child(controls::badge(p, tr("Accent")))
                .when(!p.dark, |d| d.child(Icon::new(L::Sun).size(px(16.)).text_color(p.text_secondary)))
                .when(p.dark, |d| d.child(Icon::new(L::Moon).size(px(16.)).text_color(p.text_secondary))),
        )
        .children(theme::sheen(p))
        .into_any_element()
}

/// How long ago a time of the journal was, in a few words.
fn ago(time: u64) -> String {
    let now = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_secs()).unwrap_or(0);
    let s = now.saturating_sub(time);
    match s {
        0..60 => tr("just now").to_string(),
        60..3600 => tr_with("{n} min ago", &[("n", &(s / 60))]),
        3600..86400 => tr_with("{n} h ago", &[("n", &(s / 3600))]),
        _ => tr_with("{n} d ago", &[("n", &(s / 86400))]),
    }
}

/// The user layer (`custom`): its folder, the safe mode, how to connect an agent, what its files get wrong, and the
/// journal of its changes with Keep and Undo.
fn customizations(shell: &Shell, p: &Palette, cx: &mut Context<Shell>) -> AnyElement {
    let layer = custom::current();
    let safe = custom::safe_mode();
    let pending = shell.history.iter().filter(|e| e.status == changes::Status::Pending).count();
    let state = if safe {
        controls::chip(p, tr("Off for this session"))
    } else if pending > 0 {
        controls::badge(p, tr_with("{count} waiting", &[("count", &pending)]))
    } else {
        controls::chip(p, tr_with("{count} changes", &[("count", &shell.history.len())]))
    };
    let folder = custom::base().map(|b| custom::path_in(&b, custom::DIR));
    let folder_text = folder.as_ref().map(|f| f.display().to_string()).unwrap_or_default();
    let history: Vec<changes::Entry> = shell.history.iter().take(12).cloned().collect();
    let issues: Vec<String> = layer.issues.iter().map(|i| i.to_string()).collect();
    let undo_note = shell.undo_note.clone();
    // (made here, where the shell's handlers can be: the card shows them when it is open)
    let rows = {
        let mut rows = vec![
            controls::sub(
                p,
                tr("Customizations folder"),
                Some(&folder_text),
                h_flex()
                    .gap_2()
                    .child(controls::button_of("custom-open", p, ButtonKind::Standard, Some(L::FolderOpen), tr("Open"), move |_, cx| super::open_folder(folder.clone(), cx)))
                    .child(controls::button_of("custom-reload", p, ButtonKind::Standard, Some(L::RotateCcw), tr("Reload"), act(cx, |this, cx| this.sync_layer(cx))))
                    .into_any_element(),
            ),
            controls::sub(
                p,
                tr("Safe mode"),
                Some(tr("Turns the customizations off for this session, to see the app without them")),
                controls::switch("custom-safe", p, safe, act(cx, move |this, cx| this.set_safe_mode(!safe, cx))),
            ),
            controls::sub(
                p,
                tr("Connect an AI agent"),
                Some(tr("An agent such as Claude Code changes the app through its MCP server, the app started with --mcp. The skill bodyshell-customize tells it how.")),
                controls::button_of("custom-copy-mcp", p, ButtonKind::Standard, Some(L::Copy), tr("Copy the command"), |_, cx| {
                    let exe = std::env::current_exe().map(|e| e.display().to_string()).unwrap_or_else(|_| "bodyshell".into());
                    cx.write_to_clipboard(ClipboardItem::new_string(format!("claude mcp add bodyshell -- \"{exe}\" --mcp")));
                }),
            ),
        ];
        let note = |text: String, lines: Vec<String>| {
            v_flex()
                .pl(px(50.))
                .pr_4()
                .py_2()
                .gap_1()
                .child(controls::info_bar(p, L::TriangleAlert, text, true))
                .children(lines.into_iter().map(|l| div().text_xs().font_family(crate::ai::look::mono()).text_color(p.text_secondary).child(l)))
                .into_any_element()
        };
        if !issues.is_empty() {
            let shown: Vec<String> = issues.iter().take(8).cloned().collect();
            rows.push(note(tr_with("{count} problems in the customizations' files: what they get wrong is left out", &[("count", &issues.len())]), shown));
        }
        if let Some(why) = undo_note {
            rows.push(note(tr("This change cannot be undone").to_string(), vec![why]));
        }
        rows.push(div().pl(px(50.)).pt_3().pb_1().text_xs().font_weight(FontWeight::MEDIUM).text_color(p.text_tertiary).child(tr("History")).into_any_element());
        if history.is_empty() {
            rows.push(
                div()
                    .pl(px(50.))
                    .pr_4()
                    .pb_3()
                    .text_sm()
                    .text_color(p.text_secondary)
                    .child(tr("No change yet. The changes an agent makes through the MCP server show here, and can be undone."))
                    .into_any_element(),
            );
        }
        for e in history {
            let who = if e.by_agent { e.author.clone() } else { tr("You").to_string() };
            let summary = match e.undoes {
                Some(_) => tr_with("Undo: {summary}", &[("summary", &e.summary.strip_prefix("Undo: ").unwrap_or(&e.summary))]),
                None => e.summary.clone(),
            };
            let status = match e.status {
                changes::Status::Pending => Some(controls::badge(p, tr("Waiting"))),
                changes::Status::Undone => Some(controls::chip(p, tr("Undone"))),
                changes::Status::Kept => None,
            };
            let id = e.id;
            let mut actions = h_flex().gap_2().items_center().children(status);
            if e.status == changes::Status::Pending {
                actions = actions.child(controls::button(("custom-keep", id as usize), p, tr("Keep"), act(cx, move |this, cx| this.keep_pending(Some(id), cx))));
            }
            if e.status != changes::Status::Undone {
                let label = if e.undoes.is_some() { tr("Redo") } else { tr("Undo") };
                actions = actions.child(controls::button(("custom-undo", id as usize), p, label, act(cx, move |this, cx| this.undo_entry(id, cx))));
            }
            rows.push(
                h_flex()
                    .min_h(px(48.))
                    .pl(px(50.))
                    .pr_4()
                    .py_2()
                    .gap_4()
                    .items_center()
                    .child(
                        v_flex()
                            .flex_1()
                            .min_w_0()
                            .child(div().text_sm().when(e.status == changes::Status::Undone, |d| d.text_color(p.text_secondary)).child(summary))
                            .child(div().text_xs().text_color(p.text_secondary).child(format!("{who} · {}", ago(e.time)))),
                    )
                    .child(actions)
                    .into_any_element(),
            );
        }
        rows
    };
    controls::expander(
        "set-customizations",
        p,
        L::Sparkles,
        tr("Customizations"),
        Some(tr("The look, the pane, the shortcuts and the words, as you or an AI agent changed them, with their history")),
        Some(state),
        move |_| rows,
        cx,
    )
}
