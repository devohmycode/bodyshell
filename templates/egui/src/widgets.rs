//! The template's own widgets, drawn on the palette: the pieces of a page (header, section, card, setting), the
//! looks of a button, a field with its label, hint and error, a switch, radio buttons, tabs, a list, a table, a
//! dropdown menu, a tooltip the keyboard shows too, a spinner and a progress bar for a task whose end is unknown,
//! toasts, alerts, badges, an empty state, a note, the choice of a colour, the app's mark and dialogs; and egui's
//! combo box and slider with the keys they lack. egui's own widgets (buttons, fields, check boxes, progress bars,
//! menus, separators, collapsing headers) wear the same colours through the egui style (`src/theme.rs`) and are used
//! as they are.
//!
//! Each one is a function that takes the `Ui`, the look and its value: the state stays with the caller, as with any
//! egui widget. Each works with the keyboard as with the mouse (Tab reaches it, Space or Enter presses it, the arrows
//! move a choice: see [`Choices`]), and tells assistive technology what it is: its role and its name, which the
//! tests find it by.
// @bodyshell:if !gallery
// (the widgets this app does not use yet stay ready; the gallery module shows them all: `npx create-bodyshell add gallery`)
#![allow(dead_code)]
// @bodyshell:end

use std::cmp::Ordering;
use std::ops::RangeInclusive;
use std::sync::OnceLock;

use eframe::egui::accesskit::{Invalid, Live, SortDirection};
use eframe::egui::emath::Numeric;
use eframe::egui::{
    self, Align, Align2, Color32, Event, EventFilter, FocusDirection, FontId, Id, IdSalt, Key, Layout, Margin,
    Modifiers, Rect, Response, RichText, Role, Sense, Shape, Stroke, StrokeKind, TextStyle, TextWrapMode, Ui,
    UiBuilder, WidgetInfo, WidgetText, pos2, vec2,
};
use egui_extras::{Column, TableBuilder};

use crate::i18n::tr;
use crate::icons::{self, Icon};
use crate::theme::{self, CONTROL_H, Look, RADIUS, RADIUS_SM, ROW_H, TEXT_SUBTITLE};

// ---------------------------------------------------------------- the pieces of a page

/// The head of a page: its title, and what the page is for.
pub fn page_header(ui: &mut Ui, look: &Look, title: &str, description: &str) {
    heading(ui, 1, title, RichText::new(title).heading());
    ui.label(RichText::new(description).color(look.p.text_muted));
    ui.add_space(8.0);
}

/// The title of a group of cards.
pub fn section(ui: &mut Ui, title: &str) {
    ui.add_space(12.0);
    heading(ui, 2, title, RichText::new(title).size(TEXT_SUBTITLE));
}

/// A title that assistive technology counts among the headings of the page, at this level.
fn heading(ui: &mut Ui, level: usize, title: &str, text: RichText) {
    let label = ui.label(text);
    ui.ctx().accesskit_node_builder(label.id, |node| {
        node.set_role(Role::Heading);
        node.set_level(level);
        // (a label carries its text as its value; a heading carries it as its name)
        node.clear_value();
        node.set_label(title);
    });
}

/// A card: a framed surface as wide as the page's column.
pub fn card<R>(ui: &mut Ui, look: &Look, add_contents: impl FnOnce(&mut Ui) -> R) -> R {
    let frame = egui::Frame::new()
        .fill(look.p.surface)
        .stroke(Stroke::new(1.0, look.p.border))
        .corner_radius(RADIUS)
        .inner_margin(Margin::same(16));
    frame
        .show(ui, |ui| {
            ui.set_width(ui.available_width());
            add_contents(ui)
        })
        .inner
}

/// A title over a line of secondary text, as a card or a setting names itself.
pub fn caption(ui: &mut Ui, look: &Look, title: &str, description: &str) {
    ui.spacing_mut().item_spacing.y = 2.0;
    ui.label(title);
    ui.label(RichText::new(description).small().color(look.p.text_muted));
}

/// A setting: its name and what it does on the left, its one control on the right.
pub fn setting(ui: &mut Ui, look: &Look, title: &str, description: &str, control: impl FnOnce(&mut Ui)) {
    card(ui, look, |ui| {
        let row = vec2(ui.available_width(), 40.0);
        ui.allocate_ui_with_layout(row, Layout::right_to_left(Align::Center), |ui| {
            control(ui);
            // (what is left of the row, so that a long text wraps before the control)
            ui.with_layout(Layout::top_down(Align::Min), |ui| caption(ui, look, title, description));
        });
    });
}

/// A setting whose control is a row of choices: its name and what it does, then the choices under them.
pub fn setting_wide(ui: &mut Ui, look: &Look, title: &str, description: &str, choices: impl FnOnce(&mut Ui)) {
    card(ui, look, |ui| {
        ui.scope(|ui| caption(ui, look, title, description));
        ui.add_space(2.0);
        ui.horizontal_wrapped(choices);
    });
}

/// What a note, an alert or a toast is about.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Tone {
    Information,
    Success,
    Warning,
    Danger,
}

impl Tone {
    /// The colour of the tone, as text and icons wear it.
    fn colour(self, look: &Look) -> Color32 {
        match self {
            Tone::Information => look.accent.text,
            Tone::Success => look.p.success,
            Tone::Warning => look.p.warning,
            Tone::Danger => look.p.danger,
        }
    }

    fn icon(self) -> Icon {
        match self {
            Tone::Information => Icon::About,
            Tone::Success => Icon::Success,
            Tone::Warning => Icon::Warning,
            Tone::Danger => Icon::Error,
        }
    }
}

/// A short line that tells how something went, with a dot in the colour of its tone.
pub fn note(ui: &mut Ui, look: &Look, tone: Tone, text: &str) {
    let colour = tone.colour(look);
    ui.horizontal(|ui| {
        let (dot, _) = ui.allocate_exact_size(vec2(8.0, 8.0), Sense::hover());
        ui.painter().circle_filled(dot.center(), 4.0, colour);
        ui.label(RichText::new(text).color(colour));
    });
}

/// The app's mark: its initial on a square of the accent.
pub fn mark(ui: &mut Ui, look: &Look, size: f32) {
    let (rect, _) = ui.allocate_exact_size(vec2(size, size), Sense::hover());
    if ui.is_rect_visible(rect) {
        let initial: String = crate::APP_NAME.chars().take(1).flat_map(char::to_uppercase).collect();
        ui.painter().rect_filled(rect, (size / 4.0) as u8, look.accent.fill);
        let font = FontId::proportional(size * 0.62);
        ui.painter().text(rect.center(), Align2::CENTER_CENTER, initial, font, look.accent.on_fill);
    }
}

// ---------------------------------------------------------------- buttons

/// The main button of a card or a dialog: filled with the accent.
pub fn accent_button(ui: &mut Ui, look: &Look, text: &str) -> Response {
    filled_button(ui, look, text, look.accent.fill, look.accent.on_fill)
}

/// A button for what cannot be undone: filled with the danger colour.
pub fn danger_button(ui: &mut Ui, look: &Look, text: &str) -> Response {
    filled_button(ui, look, text, look.p.danger, theme::readable_on(look.p.danger))
}

fn filled_button(ui: &mut Ui, look: &Look, text: &str, fill: Color32, on_fill: Color32) -> Response {
    // the button's state at the last frame: under the pointer or pressed, the fill moves towards its text
    let state = ui.ctx().read_response(ui.next_auto_id());
    let fill = match state {
        Some(r) if r.is_pointer_button_down_on() => theme::mix(fill, on_fill, 0.22),
        Some(r) if r.hovered() => theme::mix(fill, on_fill, 0.12),
        _ => fill,
    };
    let response = ui.add(egui::Button::new(RichText::new(text).color(on_fill)).fill(fill));
    if response.has_focus() {
        // the focus ring stands off the button, in the text's colour: the accent's own would not show on the fill
        let ring = Stroke::new(1.5, look.p.text);
        ui.painter().rect_stroke(response.rect.expand(2.5), RADIUS_SM + 2, ring, StrokeKind::Inside);
    }
    response
}

/// A quiet button: no frame until the pointer or the keyboard reaches it, its text in the accent. For the actions
/// beside the main one.
pub fn quiet_button(ui: &mut Ui, look: &Look, text: &str) -> Response {
    ui.add(egui::Button::new(RichText::new(text).color(look.accent.text)).frame_when_inactive(false))
}

/// A button with an icon before its text.
pub fn icon_text_button(ui: &mut Ui, look: &Look, icon: Icon, text: &str) -> Response {
    let salt = IdSalt::new(("icon", text));
    let button = egui::Button::new((egui::Atom::custom(salt, vec2(16.0, 16.0)), text)).atom_ui(ui);
    if let Some(rect) = button.rect(salt) {
        let colour = if ui.is_enabled() { look.p.text } else { look.p.text_muted };
        icons::paint(ui.painter(), rect, icon, colour);
    }
    button.response
}

/// A button that is only an icon. `name` is what assistive technology reads, and what its tooltip shows.
pub fn icon_button(ui: &mut Ui, look: &Look, icon: Icon, name: &str) -> Response {
    let (rect, response) = ui.allocate_exact_size(vec2(CONTROL_H, CONTROL_H), Sense::click());
    response.widget_info(|| WidgetInfo::labeled(Role::Button, ui.is_enabled(), name));
    if ui.is_rect_visible(rect) {
        let p = &look.p;
        let (fill, outline) = if response.is_pointer_button_down_on() {
            (p.control_pressed, p.control_border)
        } else if response.hovered() {
            (p.control_hover, p.text_muted)
        } else {
            (p.control, p.control_border)
        };
        let painter = ui.painter();
        painter.rect(rect, RADIUS_SM, fill, Stroke::new(1.0, outline), StrokeKind::Inside);
        if response.has_focus() {
            painter.rect_stroke(rect, RADIUS_SM, Stroke::new(1.5, look.accent.text), StrokeKind::Inside);
        }
        icons::paint(painter, rect, icon, if ui.is_enabled() { p.text } else { p.text_muted });
    }
    tooltip(response, name)
}

// ---------------------------------------------------------------- fields

/// A field under its label, with a hint under it, or an error in the hint's place. `add_editor` adds the editor
/// itself (`TextEdit::singleline` for one line, `TextEdit::multiline` for several) and returns its response.
///
/// A click on the label puts the focus in the field. Assistive technology reads the label as the field's name, and
/// the hint or the error as its description; an error also marks the field as invalid, and outlines it in the
/// danger colour.
pub fn field(
    ui: &mut Ui,
    look: &Look,
    label: &str,
    hint: Option<&str>,
    error: Option<&str>,
    add_editor: impl FnOnce(&mut Ui) -> Response,
) -> Response {
    ui.scope(|ui| {
        ui.spacing_mut().item_spacing.y = 4.0;
        // (a label the mouse clicks, but that Tab passes by)
        let name = ui.add(egui::Label::new(label).sense(Sense::CLICK));
        if error.is_some() {
            let widgets = &mut ui.visuals_mut().widgets;
            widgets.inactive.bg_stroke = Stroke::new(1.0, look.p.danger);
            widgets.hovered.bg_stroke = Stroke::new(1.0, look.p.danger);
        }
        let editor = add_editor(ui).labelled_by(name.id);
        if name.clicked() {
            editor.request_focus();
        }
        let under = match (error, hint) {
            (Some(error), _) => Some((error, look.p.danger)),
            (None, Some(hint)) => Some((hint, look.p.text_muted)),
            (None, None) => None,
        };
        if let Some((text, colour)) = under {
            ui.label(RichText::new(text).small().color(colour));
            ui.ctx().accesskit_node_builder(editor.id, |node| {
                node.set_description(text);
                if error.is_some() {
                    node.set_invalid(Invalid::True);
                }
            });
        }
        editor
    })
    .inner
}

// ---------------------------------------------------------------- choices

/// A switch: a setting with two states. Space or Enter flips it, as a click does.
pub fn switch(ui: &mut Ui, look: &Look, on: &mut bool, label: &str) -> Response {
    let text = WidgetText::from(label).into_galley(ui, Some(TextWrapMode::Extend), f32::INFINITY, TextStyle::Body);
    let track = vec2(40.0, 20.0);
    let size = vec2(track.x + 8.0 + text.size().x, CONTROL_H.max(text.size().y));
    let (rect, mut response) = ui.allocate_exact_size(size, Sense::click());
    if response.clicked() {
        *on = !*on;
        response.mark_changed();
    }
    response.widget_info(|| WidgetInfo::selected(Role::Switch, ui.is_enabled(), *on, label));
    if ui.is_rect_visible(rect) {
        let how_on = ui.ctx().animate_bool_responsive(response.id, *on);
        let track = Rect::from_min_size(pos2(rect.left(), rect.center().y - track.y / 2.0), track);
        let painter = ui.painter();
        let fill = theme::mix(look.p.track, look.accent.fill, how_on);
        let outline = theme::mix(look.p.control_border, look.accent.fill, how_on);
        painter.rect(track, 10, fill, Stroke::new(1.0, outline), StrokeKind::Inside);
        let knob = pos2(egui::lerp((track.left() + 10.0)..=(track.right() - 10.0), how_on), track.center().y);
        let radius = if response.hovered() { 7.0 } else { 6.0 };
        painter.circle_filled(knob, radius, theme::mix(look.p.text_muted, look.accent.on_fill, how_on));
        if response.has_focus() {
            painter.rect_stroke(track.expand(3.0), 13, Stroke::new(1.5, look.accent.text), StrokeKind::Inside);
        }
        painter.galley(pos2(track.right() + 8.0, rect.center().y - text.size().y / 2.0), text, look.p.text);
    }
    response
}

/// A radio button: one choice of a group, drawn as egui draws its own. `sense` comes from the group
/// ([`Choices::sense`]), which keeps one stop of Tab for all its choices.
pub fn radio(ui: &mut Ui, sense: Sense, checked: bool, text: &str) -> Response {
    let spacing = ui.spacing();
    let (icon_width, gap) = (spacing.icon_width, spacing.icon_spacing);
    let height = spacing.interact_size.y.max(icon_width);
    let galley = WidgetText::from(text).into_galley(ui, Some(TextWrapMode::Extend), f32::INFINITY, TextStyle::Body);
    let size = vec2(icon_width + gap + galley.size().x, height.max(galley.size().y));
    let (rect, response) = ui.allocate_exact_size(size, sense);
    response.widget_info(|| WidgetInfo::selected(Role::RadioButton, ui.is_enabled(), checked, text));
    if ui.is_rect_visible(rect) {
        let visuals = ui.style().interact(&response);
        let icon = Rect::from_min_size(rect.min, vec2(icon_width, rect.height()));
        let (dot, ring) = ui.spacing().icon_rectangles(icon);
        let painter = ui.painter();
        painter.circle(ring.center(), ring.width() / 2.0 + visuals.expansion, visuals.bg_fill, visuals.bg_stroke);
        if checked {
            painter.circle_filled(dot.center(), dot.width() / 3.0, visuals.fg_stroke.color);
        }
        let text_at = pos2(icon.right() + gap, rect.center().y - galley.size().y / 2.0);
        painter.galley(text_at, galley, visuals.text_color());
    }
    response
}

/// A colour to pick among others, as a radio button: a disc of the colour, ringed when it is the chosen one. `sense`
/// comes from the group ([`Choices::sense`]).
pub fn swatch(ui: &mut Ui, look: &Look, sense: Sense, colour: Color32, name: &str, chosen: bool) -> Response {
    let (rect, response) = ui.allocate_exact_size(vec2(30.0, 30.0), sense);
    response.widget_info(|| WidgetInfo::selected(Role::RadioButton, ui.is_enabled(), chosen, name));
    if ui.is_rect_visible(rect) {
        let painter = ui.painter();
        painter.circle_filled(rect.center(), 10.0, colour);
        if response.has_focus() {
            painter.circle_stroke(rect.center(), 13.5, Stroke::new(1.5, look.accent.text));
        } else if chosen {
            painter.circle_stroke(rect.center(), 13.5, Stroke::new(1.5, look.p.text));
        } else if response.hovered() {
            painter.circle_stroke(rect.center(), 13.5, Stroke::new(1.0, look.p.text_muted));
        }
    }
    response.on_hover_text(name)
}

/// Which arrow keys move through a group of choices.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Arrows {
    /// All four, from the last choice back to the first: radio buttons, swatches.
    All,
    /// Left and right, from the last choice back to the first: tabs. Up and down leave the row.
    LeftRight,
    /// Up and down, stopping at the ends: the rows of a list. Left and right leave it.
    UpDown,
}

impl Arrows {
    /// The keys that go back, and those that go on.
    fn keys(self) -> (&'static [Key], &'static [Key]) {
        match self {
            Arrows::All => (&[Key::ArrowLeft, Key::ArrowUp], &[Key::ArrowRight, Key::ArrowDown]),
            Arrows::LeftRight => (&[Key::ArrowLeft], &[Key::ArrowRight]),
            Arrows::UpDown => (&[Key::ArrowUp], &[Key::ArrowDown]),
        }
    }
}

/// A group of choices that is one stop of Tab, and that the arrow keys move through: radio buttons, swatches, tabs,
/// the rows of a list. Start one where the group begins, give each choice the [`Choices::sense`] of its place, and
/// ask [`Choices::picked`] whether it was just chosen.
///
/// Tab reaches the chosen choice (the first one when none is), and the next Tab leaves the group. Inside it, the
/// arrows, Home and End move the focus and the choice follows it, as in any radio group or tab list; Space, Enter
/// and a click choose too, and a click brings the focus.
pub struct Choices {
    ctx: egui::Context,
    id: Id,
    len: usize,
    /// The choice that Tab stops at: the chosen one, else the first.
    stop: usize,
    /// The choice that had the focus when the frame began, and the one the keys move it to.
    focused: Option<usize>,
    to: Option<usize>,
    /// The ids of the choices at this frame, remembered for the next one when the group is dropped.
    ids: Vec<Id>,
}

impl Choices {
    /// A group of `len` choices, `chosen` the one that is, that starts where the next widget of `ui` goes.
    pub fn new(ui: &Ui, arrows: Arrows, len: usize, chosen: Option<usize>) -> Self {
        let id = ui.next_auto_id().with("choices");
        let ids: Vec<Id> = ui.data(|d| d.get_temp(id)).unwrap_or_default();
        let focused = ids.iter().take(len).position(|choice| ui.memory(|m| m.has_focus(*choice)));
        let mut to = None;
        if let Some(at) = focused {
            let pressed = |keys: &[Key]| ui.input(|i| !i.modifiers.any() && keys.iter().any(|key| i.key_pressed(*key)));
            let (back, on) = arrows.keys();
            let (last, wraps) = (len - 1, arrows != Arrows::UpDown);
            if pressed(back) || pressed(on) {
                // (the group moves the focus itself: egui does not send it to the nearest widget)
                ui.memory_mut(|m| m.move_focus(FocusDirection::None));
                to = Some(match (pressed(back), at) {
                    (true, 0) if wraps => last,
                    (true, _) => at.saturating_sub(1),
                    (false, _) if at == last && wraps => 0,
                    (false, _) => (at + 1).min(last),
                });
            } else if pressed(&[Key::Home]) {
                to = Some(0);
            } else if pressed(&[Key::End]) {
                to = Some(last);
            }
            to = to.filter(|to| *to != at);
        }
        let stop = chosen.filter(|chosen| *chosen < len).unwrap_or(0);
        Self { ctx: ui.ctx().clone(), id, len, stop, focused, to, ids: Vec::with_capacity(len) }
    }

    /// Typing while the group has the focus moves it to the next choice whose name starts with what was typed (see
    /// [`type_to_find`]). Call it before the choices are shown, with their names in their order.
    pub fn find_by_typing(&mut self, ui: &Ui, names: &[&str]) {
        if let Some(at) = self.focused
            && self.to.is_none()
        {
            self.to = type_to_find(ui, self.id, names, at).filter(|found| *found != at);
        }
    }

    /// How the choice at `index` answers: the one Tab stops at is clicked and reached by the keys, the others are
    /// only clicked.
    pub fn sense(&self, index: usize) -> Sense {
        let reached = index == self.stop || Some(index) == self.focused || Some(index) == self.to;
        if reached { Sense::click() } else { Sense::CLICK }
    }

    /// Whether the choice at `index` was just chosen: by a click, by Space or Enter, or by a key that moved the focus
    /// to it.
    pub fn picked(&mut self, index: usize, response: &Response) -> bool {
        if index < self.len {
            self.ids.resize(self.ids.len().max(index + 1), Id::NULL);
            self.ids[index] = response.id;
        }
        if !self.sense(index).is_focusable() && !response.has_focus() {
            // (a choice that Tab stopped at before, and that egui still offers to the arrows)
            response.ctx.memory_mut(|m| m.ignore_focus(response.id));
        }
        if Some(index) == self.to {
            response.request_focus();
            response.scroll_to_me(None);
            // (one more frame, which shows the choice where the focus now is)
            response.ctx.request_repaint();
            return true;
        }
        if response.clicked() {
            response.request_focus();
            return true;
        }
        false
    }
}

impl Drop for Choices {
    fn drop(&mut self) {
        let ids = std::mem::take(&mut self.ids);
        self.ctx.data_mut(|d| d.insert_temp(self.id, ids));
    }
}

/// How long a pause ends what was typed to find a choice, in seconds.
pub const TYPING_PAUSE: f64 = 1.0;

/// Type-to-find in a list of names: what was typed since the last pause of [`TYPING_PAUSE`], kept under `id`, finds
/// the name that starts with it. Returns the place of that name, looking from `current` on and round to the start.
///
/// The same letter again goes on to the next name that starts with it; more letters narrow the name down from the
/// current one, whatever the case. A space counts once a name is being typed, and is then no press of Space.
pub fn type_to_find(ui: &Ui, id: Id, names: &[&str], current: usize) -> Option<usize> {
    let typed: String = ui.input(|i| {
        i.events
            .iter()
            .filter_map(|event| if let Event::Text(text) = event { Some(text.as_str()) } else { None })
            .collect()
    });
    if typed.is_empty() || names.is_empty() {
        return None;
    }
    let key = id.with("typed");
    let now = ui.input(|i| i.time);
    let (mut sought, last) = ui.data(|d| d.get_temp::<(String, f64)>(key)).unwrap_or_default();
    if now - last > TYPING_PAUSE {
        sought.clear();
    }
    let was_typing = !sought.is_empty();
    for c in typed.chars() {
        if !(sought.is_empty() && c.is_whitespace()) {
            sought.extend(c.to_lowercase());
        }
    }
    if sought.is_empty() {
        return None;
    }
    if was_typing && typed.contains(' ') {
        ui.input_mut(|i| i.consume_key(Modifiers::NONE, Key::Space));
    }
    ui.data_mut(|d| d.insert_temp(key, (sought.clone(), now)));

    let first = sought.chars().next()?;
    let (prefix, from) =
        if sought.chars().all(|c| c == first) { (first.to_string(), current + 1) } else { (sought, current) };
    let count = names.len();
    (0..count).map(|k| (from + k) % count).find(|i| names[*i].to_lowercase().starts_with(&prefix))
}

/// Tabs: a row of names, one of them open. Tab stops at the open one; the left and right arrows, Home and End open
/// another. Returns whether another one was just opened.
pub fn tabs(ui: &mut Ui, look: &Look, names: &[&str], open: &mut usize) -> bool {
    let before = *open;
    let row = ui.horizontal(|ui| {
        ui.ctx().accesskit_node_builder(ui.unique_id(), |node| node.set_role(Role::TabList));
        ui.spacing_mut().item_spacing.x = 4.0;
        let mut group = Choices::new(ui, Arrows::LeftRight, names.len(), Some(*open));
        for (i, name) in names.iter().enumerate() {
            let response = ui.add(egui::Button::selectable(*open == i, *name).sense(group.sense(i)));
            ui.ctx().accesskit_node_builder(response.id, |node| node.set_role(Role::Tab));
            if group.picked(i, &response) {
                *open = i;
            }
        }
    });
    // the line the tabs stand on
    let line = row.response.rect.bottom() + 3.0;
    ui.painter().hline(ui.max_rect().x_range(), line, Stroke::new(1.0, look.p.border));
    ui.add_space(4.0);
    *open != before
}

/// A list of rows, one of them selected, that scrolls when it is long. `name` is what assistive technology calls
/// the list.
///
/// The list is one stop of Tab, at its selected row. The up and down arrows, Home and End move the selection, and
/// so does typing the first letters of a row; Enter or a double click opens the row (the caller says what that
/// does), Space or a click selects it. Returns the row just opened, if one was.
pub fn list(ui: &mut Ui, look: &Look, name: &str, rows: &[&str], selected: &mut usize) -> Option<usize> {
    let mut opened = None;
    let frame = egui::Frame::new()
        .fill(look.p.field)
        .stroke(Stroke::new(1.0, look.p.border))
        .corner_radius(RADIUS_SM)
        .inner_margin(Margin::same(4));
    frame.show(ui, |ui| {
        egui::ScrollArea::vertical().id_salt(name).max_height(220.0).show(ui, |ui| {
            let rows_ui = UiBuilder::new()
                .accessibility_role(Role::ListBox)
                .accessibility_label(name)
                .layout(Layout::top_down_justified(Align::Min));
            ui.scope_builder(rows_ui, |ui| {
                ui.spacing_mut().item_spacing.y = 2.0;
                let mut group = Choices::new(ui, Arrows::UpDown, rows.len(), Some(*selected));
                group.find_by_typing(ui, rows);
                for (i, row) in rows.iter().enumerate() {
                    let response = ui.add(egui::Button::selectable(*selected == i, *row).sense(group.sense(i)));
                    ui.ctx().accesskit_node_builder(response.id, |node| node.set_role(Role::ListBoxOption));
                    if group.picked(i, &response) {
                        *selected = i;
                    }
                    // (a click, Space and Enter all click the row: only Enter opens it)
                    let enter = ui.input(|input| input.key_pressed(Key::Enter));
                    if response.double_clicked() || response.clicked() && enter {
                        opened = Some(i);
                    }
                }
            });
        });
    });
    opened
}

/// A choice from a drop-down list: egui's combo box, with `options` in it, the place of the chosen one in
/// `selected`, and `name` for assistive technology. `id_salt` tells it from the page's other combo boxes.
///
/// egui opens it with a click, Enter or Space, and this function with Alt+Down too; egui goes through its options
/// with the arrows, and closes it with Escape without changing the value. Typing the first letters of an option goes
/// to it ([`type_to_find`]): in the open list the focus moves to it, and Enter chooses it and closes the list; on the
/// closed box it is chosen at once. When the list closes from the keyboard, the focus goes back to the box.
pub fn select(ui: &mut Ui, id_salt: &str, name: &str, options: &[&str], selected: &mut usize) -> Response {
    let before = *selected;
    let key = ui.make_persistent_id(("select", id_salt));
    // the box, and its options while it was open, at the last frame
    let (button, shown) = ui.data(|d| d.get_temp::<(Id, Vec<Id>)>(key)).unwrap_or((Id::NULL, Vec::new()));
    let ctx = ui.ctx().clone();
    let has_focus = |id: Id| ctx.memory(|m| m.has_focus(id));
    // Alt+Down on the box opens the list, before the box is drawn. egui keeps a combo box open in its memory, under
    // the box's id with "popup" (`ComboBox::widget_to_popup_id`, private in egui 0.38: the tests see when it moves).
    if has_focus(button) && ui.input_mut(|i| i.consume_key(Modifiers::ALT, Key::ArrowDown)) {
        egui::Popup::open_id(&ctx, button.with("popup"));
    }
    let mut ids = Vec::with_capacity(options.len());
    let text = options.get(*selected).copied().unwrap_or_default();
    let combo = egui::ComboBox::from_id_salt(id_salt).selected_text(text).show_ui(ui, |ui| {
        let at = shown.iter().position(|id| has_focus(*id));
        let ours = at.is_some() || has_focus(button);
        let to = if ours { type_to_find(ui, key, options, at.unwrap_or(*selected)) } else { None };
        for (i, option) in options.iter().enumerate() {
            let response = ui.selectable_value(selected, i, *option);
            if Some(i) == to {
                response.request_focus();
                response.scroll_to_me(None);
            }
            // (egui closes the list on a click of the mouse, not on Enter)
            if response.clicked() {
                ui.close();
            }
            ids.push(response.id);
        }
    });
    let mut response = combo.response.accessible_name(name);
    // the open list, closed by Enter or Escape: the focus comes back to the box
    if combo.inner.is_some() && ui.input(|i| i.key_pressed(Key::Enter) || i.key_pressed(Key::Escape)) {
        response.request_focus();
    }
    if combo.inner.is_none()
        && response.has_focus()
        && let Some(found) = type_to_find(ui, key, options, *selected)
    {
        *selected = found;
    }
    ui.data_mut(|d| d.insert_temp(key, (response.id, ids)));
    if *selected != before {
        response.mark_changed();
        ui.ctx().request_repaint();
    }
    response
}

/// egui's slider for a value within `range`, moved a `step` at a time and named `label`, with the keys egui's
/// lacks: besides the arrows, Page Up and Page Down move it a tenth of its range, Home and End to its ends. egui
/// does not show the value here: show it where it fits (the gallery writes it under the slider).
pub fn slider<N: Numeric>(ui: &mut Ui, value: &mut N, range: RangeInclusive<N>, step: f64, label: &str) -> Response {
    let (start, end) = (range.start().to_f64(), range.end().to_f64());
    // the slider of the last frame: while it has the focus, the keys move the value before it is drawn
    let key = ui.next_auto_id().with("slider");
    let mut moved = false;
    if let Some(id) = ui.data(|d| d.get_temp::<Id>(key))
        && ui.memory(|m| m.has_focus(id))
    {
        let page = ((end - start).abs() / 10.0 / step).round().max(1.0) * step;
        let now = value.to_f64();
        let to = ui.input(|i| {
            if i.modifiers.any() {
                None
            } else if i.key_pressed(Key::PageUp) {
                Some(now + page)
            } else if i.key_pressed(Key::PageDown) {
                Some(now - page)
            } else if i.key_pressed(Key::Home) {
                Some(start)
            } else if i.key_pressed(Key::End) {
                Some(end)
            } else {
                None
            }
        });
        if let Some(to) = to.map(|to| to.clamp(start.min(end), start.max(end)))
            && to != now
        {
            *value = N::from_f64(to);
            moved = true;
        }
    }
    let mut response = ui.add(egui::Slider::new(value, range).step_by(step).show_value(false).text(label));
    ui.data_mut(|d| d.insert_temp(key, response.id));
    if moved {
        response.mark_changed();
    }
    response
}

/// How the rows of a table are sorted: by which column, and which way.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Sort {
    pub column: usize,
    pub descending: bool,
}

/// What a table keeps between two frames: its sort, and its selected row (its place in `rows`, whatever the sort).
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub struct TableState {
    pub sort: Option<Sort>,
    pub selected: Option<usize>,
}

/// A table: egui_extras' `TableBuilder`, the columns named in a header that stays in sight while the rows scroll.
/// `name` is what assistive technology calls the table. Returns whether another row was just selected.
///
/// A click on a column's name, or Enter on it, sorts the rows by that column (numbers as numbers), then the other
/// way. A click selects a row; once the rows have the focus (Tab reaches them after the header, as one stop), the
/// arrows, Home and End move the selection.
pub fn table(
    ui: &mut Ui,
    look: &Look,
    name: &str,
    columns: &[&str],
    rows: &[Vec<String>],
    state: &mut TableState,
) -> bool {
    let before = state.selected;
    let mut order: Vec<usize> = (0..rows.len()).collect();
    if let Some(sort) = state.sort {
        order.sort_by(|a, b| {
            let order = compare_cells(&rows[*a][sort.column], &rows[*b][sort.column]);
            if sort.descending { order.reverse() } else { order }
        });
    }
    // the rows are one stop of Tab, which keeps the up and down arrows for the selection
    let rows_id = ui.scope_id().with(("table rows", name));
    let mut scroll_to = None;
    if ui.memory(|m| m.has_focus(rows_id)) && !order.is_empty() {
        let arrows = EventFilter { vertical_arrows: true, ..Default::default() };
        ui.memory_mut(|m| m.set_focus_lock_filter(rows_id, arrows));
        let at = state.selected.and_then(|s| order.iter().position(|row| *row == s));
        let last = order.len() - 1;
        let to = ui.input(|i| {
            if i.key_pressed(Key::ArrowUp) {
                Some(at.map_or(0, |at| at.saturating_sub(1)))
            } else if i.key_pressed(Key::ArrowDown) {
                Some(at.map_or(0, |at| (at + 1).min(last)))
            } else if i.key_pressed(Key::Home) {
                Some(0)
            } else if i.key_pressed(Key::End) {
                Some(last)
            } else {
                None
            }
        });
        if let Some(to) = to {
            state.selected = Some(order[to]);
            scroll_to = Some(to);
        }
    }

    let mut builder = TableBuilder::new(ui)
        .id_salt(name)
        // (rows answer the mouse; the keyboard reaches them as a whole, below)
        .sense(Sense::CLICK)
        .max_scroll_height(220.0)
        // (the keys move the selection a row at a time: the rows follow at once)
        .animate_scrolling(false)
        .cell_layout(Layout::left_to_right(Align::Center))
        .columns(Column::remainder().at_least(72.0), columns.len());
    if let Some(row) = scroll_to {
        builder = builder.scroll_to_row(row, None);
    }
    let mut clicked = false;
    let body = builder
        .header(CONTROL_H, |mut header| {
            for (i, column) in columns.iter().enumerate() {
                header.col(|ui| {
                    let sorted = state.sort.filter(|sort| sort.column == i);
                    let response =
                        ui.add(egui::Button::new(RichText::new(*column).strong()).frame_when_inactive(false));
                    ui.ctx().accesskit_node_builder(response.id, |node| {
                        node.set_role(Role::ColumnHeader);
                        if let Some(sort) = sorted {
                            node.set_sort_direction(if sort.descending {
                                SortDirection::Descending
                            } else {
                                SortDirection::Ascending
                            });
                        }
                    });
                    if let Some(sort) = sorted {
                        // a small triangle: up when the rows go up, down when they go down
                        let (rect, _) = ui.allocate_exact_size(vec2(10.0, 10.0), Sense::hover());
                        let (c, tip) = (rect.center(), if sort.descending { 3.0 } else { -3.0 });
                        let points = vec![c + vec2(-4.0, -tip * 0.7), c + vec2(4.0, -tip * 0.7), c + vec2(0.0, tip)];
                        ui.painter().add(Shape::convex_polygon(points, look.accent.text, Stroke::NONE));
                    }
                    if response.clicked() {
                        state.sort = Some(Sort { column: i, descending: sorted.is_some_and(|sort| !sort.descending) });
                    }
                });
            }
        })
        .body(|body| {
            body.rows(ROW_H, order.len(), |mut row| {
                let index = order[row.index()];
                let selected = state.selected == Some(index);
                row.set_selected(selected);
                for cell in &rows[index] {
                    row.col(|ui| _ = ui.label(cell.as_str()));
                }
                let response = row.response();
                // (a row is named by its first cell)
                let first = rows[index].first().map_or("", String::as_str);
                response.widget_info(|| WidgetInfo::labeled(Role::Row, true, first));
                response.ctx.accesskit_node_builder(response.id, |node| node.set_selected(selected));
                if response.clicked() {
                    state.selected = Some(index);
                    clicked = true;
                }
            });
        });

    let rows_rect = body.inner_rect;
    let rows_response = ui.interact(rows_rect, rows_id, Sense::focusable_noninteractive());
    rows_response.widget_info(|| WidgetInfo::labeled(Role::Grid, ui.is_enabled(), name));
    if clicked {
        rows_response.request_focus();
    }
    if rows_response.has_focus() {
        let ring = Stroke::new(1.5, look.accent.text);
        ui.painter().rect_stroke(rows_rect, RADIUS_SM, ring, StrokeKind::Inside);
    }
    state.selected != before
}

/// Two cells in the order of a sort: as numbers when both are, else as texts, whatever their case.
fn compare_cells(a: &str, b: &str) -> Ordering {
    match (a.trim().parse::<f64>(), b.trim().parse::<f64>()) {
        (Ok(a), Ok(b)) => a.total_cmp(&b),
        _ => a.to_lowercase().cmp(&b.to_lowercase()),
    }
}

// ---------------------------------------------------------------- on top of the page

/// A menu opened from a button: egui's `menu_button`, which opens with a click, Enter or Space and goes through its
/// items with the arrows. Enter on an item chooses it and closes the menu, as a click does; and when the menu closes
/// from the keyboard (Escape, or Enter), the focus goes back to its button. Its items are egui's: buttons (with
/// `shortcut_text` for their keys), check boxes, separators, disabled ones. Returns what `add_contents` returned,
/// while the menu is open.
pub fn dropdown_menu<R>(
    ui: &mut Ui,
    text: &str,
    add_contents: impl FnOnce(&mut Ui) -> R,
) -> egui::InnerResponse<Option<R>> {
    let button = ui.next_auto_id();
    let menu = ui.menu_button(text, |ui| {
        let inner = add_contents(ui);
        // (egui closes a menu on a click only)
        let on_an_item = ui.memory(|m| m.focused()).is_some_and(|focused| focused != button);
        if on_an_item && ui.input(|i| i.key_pressed(Key::Enter)) {
            ui.close();
        }
        inner
    });
    // (while it is open: whether the pointer clicked at the last frame, which says how it closed)
    let id = menu.response.id.with("menu open");
    if menu.inner.is_some() {
        let clicked = ui.input(|i| i.pointer.any_click());
        ui.data_mut(|d| d.insert_temp(id, clicked));
    } else if ui.data_mut(|d| d.remove_temp::<bool>(id)) == Some(false) {
        menu.response.request_focus();
    }
    menu
}

/// A short text about a control: egui's tooltip, shown when the pointer rests on the control, and shown too when the
/// keyboard brings the focus to it, after the same delay. Escape hides it until the pointer and the focus leave.
/// Assistive technology reads it as the control's description.
pub fn tooltip(response: Response, text: &str) -> Response {
    let ctx = response.ctx.clone();
    ctx.accesskit_node_builder(response.id, |node| node.set_description(text));
    let hidden = response.id.with("tooltip hidden");
    let since = response.id.with("focused since");
    let focused = response.has_focus();
    if !focused && !response.hovered() {
        ctx.data_mut(|d| {
            d.remove::<bool>(hidden);
            d.remove::<f64>(since);
        });
        return response;
    }
    if ctx.input(|i| i.key_pressed(Key::Escape)) {
        ctx.data_mut(|d| d.insert_temp(hidden, true));
    }
    if ctx.data(|d| d.get_temp::<bool>(hidden)).unwrap_or(false) {
        return response;
    }
    if response.hovered() {
        return response.on_hover_text(text);
    }
    let now = ctx.input(|i| i.time);
    let delay = f64::from(ctx.global_style().interaction.tooltip_delay);
    let waited = now - ctx.data_mut(|d| *d.get_temp_mut_or_insert_with(since, || now));
    if waited >= delay {
        response.show_tooltip_text(text);
    } else {
        ctx.request_repaint_after_secs((delay - waited) as f32);
    }
    response
}

// ---------------------------------------------------------------- dialogs

/// What a dialog remembers from its opening to its closing, kept in egui's memory under the dialog's id.
#[derive(Clone, Copy, Default)]
struct DialogFocus {
    /// What had the keyboard focus when the dialog opened: it gets it back.
    before: Option<Id>,
    /// Whether the dialog is on screen; false once closed, while the focus is still to give back.
    shown: bool,
}

/// A window over the app: its title, then what `add_contents` draws, its content and its buttons. Call it at every
/// frame; it shows while `open` is true. `add_contents` gets whether the dialog just opened (to put the focus where
/// it belongs) and returns whether an answer closes it.
///
/// The dialog keeps Tab inside while it is open; Escape and a click beside it close it. Once closed, the focus goes
/// back where it was.
pub fn dialog(ui: &mut Ui, name: &str, open: &mut bool, title: &str, add_contents: impl FnOnce(&mut Ui, bool) -> bool) {
    let id = Id::unique(("dialog", name));
    let remembered = ui.data(|d| d.get_temp::<DialogFocus>(id));
    if !*open {
        if let Some(focus) = remembered {
            // egui keeps the focus off what lies under a dialog for one more frame: give it back after that
            let layer = egui::LayerId::new(egui::Order::Foreground, id);
            if ui.memory(|m| m.top_modal_layer()) == Some(layer) {
                ui.ctx().request_repaint();
            } else {
                ui.data_mut(|d| d.remove::<DialogFocus>(id));
                if let Some(before) = focus.before {
                    ui.memory_mut(|m| m.request_focus(before));
                }
            }
        }
        return;
    }
    let just_opened = !remembered.is_some_and(|focus| focus.shown);
    if just_opened {
        let before = ui.memory(|m| m.focused());
        ui.data_mut(|d| d.insert_temp(id, DialogFocus { before, shown: true }));
    }
    let frame = egui::Frame::popup(ui.style()).inner_margin(Margin::same(20));
    let modal = egui::Modal::new(id).frame(frame).show(ui.ctx(), |ui| {
        ui.set_width(380.0);
        ui.label(RichText::new(title).size(TEXT_SUBTITLE));
        add_contents(ui, just_opened)
    });
    if modal.inner || modal.should_close() {
        *open = false;
        ui.data_mut(|d| d.get_temp_mut_or_default::<DialogFocus>(id).shown = false);
        ui.ctx().request_repaint();
    }
}

/// The buttons at the foot of a dialog, from right to left: the first one added stands at the right.
pub fn dialog_buttons<R>(ui: &mut Ui, add_buttons: impl FnOnce(&mut Ui) -> R) -> R {
    ui.add_space(8.0);
    ui.with_layout(Layout::right_to_left(Align::Center), add_buttons).inner
}

/// A dialog that asks before an action, with its two answers: `action`, in the danger colour, and "Cancel", which
/// has the focus when it opens, so that Enter does no harm. Escape and a click beside it cancel too. Returns true at
/// the frame the user confirms.
pub fn confirm(ui: &mut Ui, look: &Look, name: &str, open: &mut bool, title: &str, text: &str, action: &str) -> bool {
    let mut confirmed = false;
    dialog(ui, name, open, title, |ui, just_opened| {
        ui.label(RichText::new(text).color(look.p.text_muted));
        dialog_buttons(ui, |ui| {
            // (the action first: Tab goes from it to "Cancel")
            let yes = danger_button(ui, look, action);
            let no = ui.button(tr("Cancel"));
            if just_opened {
                no.request_focus();
            }
            confirmed = yes.clicked();
            yes.clicked() || no.clicked()
        })
    });
    confirmed
}

// ---------------------------------------------------------------- telling what happens

/// Whether the system asks for less motion: on Windows, "Animation effects" turned off. egui does not tell; the
/// other systems are not asked, and their animations run. Read once, at the first call.
pub fn reduced_motion() -> bool {
    static REDUCED: OnceLock<bool> = OnceLock::new();
    *REDUCED.get_or_init(system_reduces_motion)
}

#[cfg(windows)]
fn system_reduces_motion() -> bool {
    #[link(name = "user32")]
    unsafe extern "system" {
        fn SystemParametersInfoW(action: u32, param: u32, value: *mut std::ffi::c_void, ini: u32) -> i32;
    }
    const SPI_GETCLIENTAREAANIMATION: u32 = 0x1042;
    let mut animate: i32 = 1;
    // SAFETY: the call writes one BOOL into `animate`, which lives through it.
    let read = unsafe { SystemParametersInfoW(SPI_GETCLIENTAREAANIMATION, 0, (&raw mut animate).cast(), 0) };
    read != 0 && animate == 0
}

#[cfg(not(windows))]
fn system_reduces_motion() -> bool {
    false
}

/// A spinner: something is going on, for how long nobody knows. `label` is what assistive technology reads. Show it
/// only while the task runs, so that it stops with it; where the system asks for less motion, it stands still.
pub fn spinner(ui: &mut Ui, look: &Look, label: &str) -> Response {
    spinner_moving(ui, look, label, !reduced_motion())
}

fn spinner_moving(ui: &mut Ui, look: &Look, label: &str, moving: bool) -> Response {
    let response = if moving {
        ui.add(egui::Spinner::new().size(20.0).color(look.accent.text))
    } else {
        // three dots, drawn once
        let (rect, response) = ui.allocate_exact_size(vec2(20.0, 20.0), Sense::hover());
        for dx in [-6.0, 0.0, 6.0] {
            ui.painter().circle_filled(rect.center() + vec2(dx, 0.0), 2.0, look.accent.text);
        }
        response.widget_info(|| WidgetInfo::new(Role::ProgressIndicator));
        response
    };
    ui.ctx().accesskit_node_builder(response.id, |node| node.set_label(label));
    response
}

/// A progress bar for a task whose end is unknown: a stretch of the accent goes along the track, again and again,
/// and stands still in the middle where the system asks for less motion. Assistive technology reads it with no
/// value. egui's `ProgressBar` shows a task whose end is known.
pub fn busy_bar(ui: &mut Ui, look: &Look, label: &str, width: f32) -> Response {
    busy_bar_moving(ui, look, label, width, !reduced_motion())
}

fn busy_bar_moving(ui: &mut Ui, look: &Look, label: &str, width: f32, moving: bool) -> Response {
    let (rect, response) = ui.allocate_exact_size(vec2(width, 6.0), Sense::hover());
    response.widget_info(|| WidgetInfo::labeled(Role::ProgressIndicator, true, label));
    if ui.is_rect_visible(rect) {
        let stretch = rect.width() * 0.3;
        let left = if moving {
            ui.ctx().request_repaint();
            let along = (ui.input(|i| i.time) / 1.6).fract() as f32;
            egui::lerp((rect.left() - stretch)..=rect.right(), along)
        } else {
            rect.center().x - stretch / 2.0
        };
        let bar = Rect::from_x_y_ranges(left.max(rect.left())..=(left + stretch).min(rect.right()), rect.y_range());
        ui.painter().rect_filled(rect, 3, look.p.track);
        ui.painter().rect_filled(bar, 3, look.accent.fill);
    }
    response
}

/// How long a toast stays, in seconds, unless the pointer rests on it.
pub const TOAST_SECONDS: f64 = 5.0;

/// A notification on its way.
struct Toast {
    number: u64,
    tone: Tone,
    text: String,
    action: Option<&'static str>,
    /// When it goes; none until it is first shown.
    until: Option<f64>,
}

/// The toasts on screen: notifications that go away by themselves, at the bottom right of the window. Keep one in
/// what a page (or the app) keeps between two frames, [`push`](Toasts::push) a toast, and [`show`](Toasts::show)
/// them at every frame.
///
/// A toast stays [`TOAST_SECONDS`], and longer while the pointer rests on it. It never takes the focus: assistive
/// technology announces it as it comes, an error at once, the others when it is quiet.
#[derive(Default)]
pub struct Toasts {
    shown: Vec<Toast>,
    next: u64,
}

impl Toasts {
    /// Shows a toast, with an action when `action` is some. Returns its number, which [`Toasts::show`] gives back
    /// when its action is pressed.
    pub fn push(&mut self, tone: Tone, text: impl Into<String>, action: Option<&'static str>) -> u64 {
        self.next += 1;
        self.shown.push(Toast { number: self.next, tone, text: text.into(), action, until: None });
        self.next
    }

    /// Draws the toasts, newest at the bottom, and lets go of those whose time is up. Returns the number of the
    /// toast whose action was just pressed; that toast goes.
    pub fn show(&mut self, ctx: &egui::Context, look: &Look) -> Option<u64> {
        let now = ctx.input(|i| i.time);
        self.shown.retain(|toast| toast.until.is_none_or(|until| until > now));
        if self.shown.is_empty() {
            return None;
        }
        let mut acted = None;
        let area = egui::Area::new(Id::unique("toasts"))
            .order(egui::Order::Foreground)
            .anchor(Align2::RIGHT_BOTTOM, vec2(-16.0, -16.0));
        area.show(ctx, |ui| {
            for toast in &mut self.shown {
                let hovered = toast_ui(ui, look, toast, &mut acted);
                let until = toast.until.get_or_insert(now + TOAST_SECONDS);
                if hovered {
                    *until = now + TOAST_SECONDS;
                }
            }
        });
        if let Some(number) = acted {
            self.shown.retain(|toast| toast.number != number);
        }
        if let Some(next) = self.shown.iter().filter_map(|toast| toast.until).reduce(f64::min) {
            ctx.request_repaint_after_secs((next - now).max(0.0) as f32);
        }
        acted
    }
}

/// One toast; returns whether the pointer rests on it.
fn toast_ui(ui: &mut Ui, look: &Look, toast: &Toast, acted: &mut Option<u64>) -> bool {
    let (role, live) = match toast.tone {
        Tone::Danger => (Role::Alert, Live::Assertive),
        _ => (Role::Status, Live::Polite),
    };
    let builder = UiBuilder::new()
        .id_salt(("toast", toast.number))
        .accessibility_role(role)
        .accessibility_label(toast.text.as_str());
    let frame = ui.scope_builder(builder, |ui| {
        ui.ctx().accesskit_node_builder(ui.unique_id(), |node| node.set_live(live));
        egui::Frame::popup(ui.style()).inner_margin(Margin::same(12)).show(ui, |ui| {
            ui.set_width(300.0);
            ui.horizontal_top(|ui| {
                let (icon, _) = ui.allocate_exact_size(vec2(16.0, 18.0), Sense::hover());
                icons::paint(ui.painter(), icon, toast.tone.icon(), toast.tone.colour(look));
                ui.add(egui::Label::new(toast.text.as_str()).wrap());
            });
            if let Some(action) = toast.action {
                ui.with_layout(Layout::right_to_left(Align::Center), |ui| {
                    if quiet_button(ui, look, action).clicked() {
                        *acted = Some(toast.number);
                    }
                });
            }
        })
    });
    ui.rect_contains_pointer(frame.inner.response.rect)
}

/// A message inside the page, in a tone: its icon and its colour, a title, a text and an optional action. Returns
/// the action's response when there is one.
pub fn alert(ui: &mut Ui, look: &Look, tone: Tone, title: &str, text: &str, action: Option<&str>) -> Option<Response> {
    let colour = tone.colour(look);
    let fill = theme::mix(look.p.surface, colour, 0.08);
    let frame = egui::Frame::new()
        .fill(fill)
        .stroke(Stroke::new(1.0, theme::mix(look.p.border, colour, 0.6)))
        .corner_radius(RADIUS_SM)
        .inner_margin(Margin::same(12));
    let builder = UiBuilder::new().accessibility_role(Role::Note).accessibility_label(title);
    ui.scope_builder(builder, |ui| {
        frame
            .show(ui, |ui| {
                ui.set_width(ui.available_width());
                ui.horizontal_top(|ui| {
                    let (icon, _) = ui.allocate_exact_size(vec2(16.0, 18.0), Sense::hover());
                    icons::paint(ui.painter(), icon, tone.icon(), theme::toward(colour, away(look), fill, 3.0));
                    ui.vertical(|ui| {
                        ui.spacing_mut().item_spacing.y = 2.0;
                        ui.label(RichText::new(title).strong());
                        ui.label(text);
                        action.map(|action| {
                            ui.add_space(6.0);
                            ui.button(action)
                        })
                    })
                    .inner
                })
                .inner
            })
            .inner
    })
    .inner
}

/// What a colour moves towards to stand out on a tint: white in dark mode, black in light mode.
fn away(look: &Look) -> Color32 {
    if look.dark { Color32::WHITE } else { Color32::BLACK }
}

/// What a badge tells, by its colour.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum BadgeTone {
    Neutral,
    Accent,
    Success,
    Warning,
    Danger,
}

/// A small label or a count, on a pill of its tone.
pub fn badge(ui: &mut Ui, look: &Look, tone: BadgeTone, text: &str) -> Response {
    let (fill, ink) = match tone {
        BadgeTone::Neutral => (look.p.control, look.p.text),
        BadgeTone::Accent => (look.accent.soft, look.accent.text),
        _ => {
            let colour = match tone {
                BadgeTone::Success => look.p.success,
                BadgeTone::Warning => look.p.warning,
                _ => look.p.danger,
            };
            let fill = theme::mix(look.p.surface, colour, 0.16);
            (fill, theme::toward(colour, away(look), fill, 4.5))
        }
    };
    let galley = WidgetText::from(text).into_galley(ui, Some(TextWrapMode::Extend), f32::INFINITY, TextStyle::Small);
    let size = galley.size() + vec2(14.0, 4.0);
    let (rect, response) = ui.allocate_exact_size(size, Sense::hover());
    response.widget_info(|| WidgetInfo::labeled(Role::Label, true, text));
    if ui.is_rect_visible(rect) {
        ui.painter().rect_filled(rect, (size.y / 2.0) as u8, fill);
        ui.painter().galley(rect.center() - galley.size() / 2.0, galley, ink);
    }
    response
}

/// What a page shows when it has nothing yet: an icon, a title, a text and an optional action, in the middle.
/// Returns the action's response when there is one.
pub fn empty_state(
    ui: &mut Ui,
    look: &Look,
    icon: Icon,
    title: &str,
    text: &str,
    action: Option<&str>,
) -> Option<Response> {
    ui.vertical_centered(|ui| {
        ui.add_space(8.0);
        let (disc, _) = ui.allocate_exact_size(vec2(48.0, 48.0), Sense::hover());
        ui.painter().circle_filled(disc.center(), 24.0, look.accent.soft);
        icons::paint(ui.painter(), disc, icon, look.accent.text);
        heading(ui, 3, title, RichText::new(title).size(TEXT_SUBTITLE));
        ui.label(RichText::new(text).color(look.p.text_muted));
        let response = action.map(|action| accent_button(ui, look, action));
        ui.add_space(8.0);
        response
    })
    .inner
}

#[cfg(test)]
mod tests {
    use eframe::egui::Key;
    use eframe::egui::accesskit::Toggled;
    use egui_kittest::Harness;
    use egui_kittest::kittest::{NodeT as _, Queryable as _};

    use super::*;

    fn look() -> Look {
        Look::new(false, None)
    }

    /// Whether the widget with this role and name is on, selected or open.
    fn is_on(harness: &Harness<'_, impl Sized>, role: Role, name: &str) -> bool {
        harness.get_by_role_and_label(role, name).accesskit_node().toggled() == Some(Toggled::True)
    }

    #[test]
    fn the_switch_flips_with_a_click_and_with_the_keyboard() {
        let mut harness = Harness::new_ui_state(|ui, on| _ = switch(ui, &look(), on, "Notifications"), false);
        assert!(!is_on(&harness, Role::Switch, "Notifications"));
        harness.get_by_role_and_label(Role::Switch, "Notifications").click();
        harness.run();
        assert!(*harness.state());
        assert!(is_on(&harness, Role::Switch, "Notifications"));

        harness.get_by_role_and_label(Role::Switch, "Notifications").focus();
        harness.run();
        harness.key_press(Key::Space);
        harness.run();
        assert!(!*harness.state(), "Space flips the switch that has the focus");
        harness.key_press(Key::Enter);
        harness.run();
        assert!(*harness.state(), "Enter flips the switch that has the focus");
    }

    /// A harness whose frames are short, as a real window's: what is typed within a second, or two clicks in a row,
    /// arrive close together.
    fn short_frames<State>() -> egui_kittest::HarnessBuilder<State> {
        Harness::<State>::builder().with_step_dt(0.05)
    }

    #[test]
    fn tabs_open_with_a_click_with_the_arrows_and_with_home_and_end() {
        let names = ["Overview", "Activity", "Notes"];
        let mut harness = Harness::new_ui_state(|ui, open| _ = tabs(ui, &look(), &names, open), 0usize);
        assert!(is_on(&harness, Role::Tab, "Overview"));
        harness.get_by_role_and_label(Role::Tab, "Notes").click();
        harness.run();
        assert_eq!(*harness.state(), 2);
        assert!(harness.get_by_role_and_label(Role::Tab, "Notes").is_focused(), "a click brings the focus");

        // the choice follows the arrows, and goes round at the ends; Home and End open the first and the last
        let mut press = |key: Key| {
            harness.key_press(key);
            harness.run();
            *harness.state()
        };
        assert_eq!(press(Key::ArrowLeft), 1);
        assert_eq!(press(Key::Home), 0);
        assert_eq!(press(Key::ArrowLeft), 2);
        assert_eq!(press(Key::ArrowRight), 0);
        assert_eq!(press(Key::End), 2);
        assert!(is_on(&harness, Role::Tab, "Notes"));
        assert!(harness.get_by_role_and_label(Role::Tab, "Notes").is_focused());
    }

    #[test]
    fn a_group_of_choices_is_one_stop_of_tab_and_the_arrows_move_inside_it() {
        // on one row: a button, tabs, radio buttons, another button (the tab that is open, the level that is chosen)
        let names = ["Overview", "Activity", "Notes"];
        let levels = ["Low", "Medium", "High"];
        let mut harness = Harness::new_ui_state(
            |ui, (open, level): &mut (usize, usize)| {
                ui.horizontal(|ui| {
                    _ = ui.button("Before");
                    tabs(ui, &look(), &names, open);
                    let mut group = Choices::new(ui, Arrows::All, levels.len(), Some(*level));
                    for (i, label) in levels.into_iter().enumerate() {
                        if group.picked(i, &radio(ui, group.sense(i), *level == i, label)) {
                            *level = i;
                        }
                    }
                    _ = ui.button("After");
                });
            },
            (1, 2),
        );
        let reach = |harness: &mut Harness<'_, (usize, usize)>, modifiers: Modifiers, key: Key, reached: &str| {
            harness.key_press_modifiers(modifiers, key);
            harness.run();
            assert!(harness.get_by_label(reached).is_focused(), "{key:?} did not reach {reached}");
            *harness.state()
        };
        harness.get_by_label("Before").focus();
        harness.run();

        // Tab stops once in each group, at its choice, and chooses nothing; Shift+Tab comes back the same way
        assert_eq!(reach(&mut harness, Modifiers::NONE, Key::Tab, "Activity"), (1, 2));
        assert_eq!(reach(&mut harness, Modifiers::NONE, Key::Tab, "High"), (1, 2));
        assert_eq!(reach(&mut harness, Modifiers::NONE, Key::Tab, "After"), (1, 2));
        assert_eq!(reach(&mut harness, Modifiers::SHIFT, Key::Tab, "High"), (1, 2));
        assert_eq!(reach(&mut harness, Modifiers::SHIFT, Key::Tab, "Activity"), (1, 2));
        assert_eq!(reach(&mut harness, Modifiers::SHIFT, Key::Tab, "Before"), (1, 2));

        // an arrow from outside brings the focus to the group's choice, without choosing
        assert_eq!(reach(&mut harness, Modifiers::NONE, Key::ArrowRight, "Activity"), (1, 2));
        // inside, the choice follows the arrows, and goes round instead of leaving the group
        assert_eq!(reach(&mut harness, Modifiers::NONE, Key::ArrowRight, "Notes"), (2, 2));
        assert_eq!(reach(&mut harness, Modifiers::NONE, Key::ArrowRight, "Overview"), (0, 2));
        // radio buttons answer all four arrows
        assert_eq!(reach(&mut harness, Modifiers::NONE, Key::Tab, "High"), (0, 2));
        assert_eq!(reach(&mut harness, Modifiers::NONE, Key::ArrowDown, "Low"), (0, 0));
        assert_eq!(reach(&mut harness, Modifiers::NONE, Key::ArrowRight, "Medium"), (0, 1));
        assert_eq!(reach(&mut harness, Modifiers::NONE, Key::ArrowUp, "Low"), (0, 0));
        assert!(is_on(&harness, Role::RadioButton, "Low"));
        // the next Tab leaves from the new choice
        assert_eq!(reach(&mut harness, Modifiers::NONE, Key::Tab, "After"), (0, 0));

        // a click chooses and brings the focus; Space chooses what has it
        harness.get_by_role_and_label(Role::RadioButton, "High").click();
        harness.run();
        assert_eq!(*harness.state(), (0, 2));
        assert!(harness.get_by_label("High").is_focused());
    }

    #[test]
    fn the_list_moves_with_the_arrows_home_end_and_typing_and_opens_with_enter_or_a_double_click() {
        let rows = ["Inbox", "Drafts", "Sent", "Spam", "Archive"];
        let mut harness = short_frames().build_ui_state(
            |ui, (selected, opened): &mut (usize, Option<usize>)| {
                if let Some(row) = list(ui, &look(), "Folders", &rows, selected) {
                    *opened = Some(row);
                }
            },
            (0usize, None),
        );
        let selected = |harness: &Harness<'_, (usize, Option<usize>)>| harness.state().0;
        assert!(is_on(&harness, Role::ListBoxOption, "Inbox"));
        harness.get_by_role_and_label(Role::ListBoxOption, "Sent").click();
        harness.run();
        assert_eq!(*harness.state(), (2, None), "a click selects, and opens nothing");
        assert!(harness.get_by_role_and_label(Role::ListBoxOption, "Sent").is_focused(), "a click brings the focus");

        // the arrows, Home and End; the arrows stop at the ends, and the focus stays in the list
        for (key, row) in [(Key::ArrowUp, 1), (Key::End, 4), (Key::ArrowDown, 4), (Key::Home, 0), (Key::ArrowUp, 0)] {
            harness.key_press(key);
            harness.run();
            assert_eq!(selected(&harness), row, "{key:?}");
        }
        assert!(harness.get_by_role_and_label(Role::ListBoxOption, "Inbox").is_focused());

        // typing: a letter goes to the next row that starts with it, the same letter again to the one after
        let typing = |harness: &mut Harness<'_, (usize, Option<usize>)>, text: &str| {
            harness.get_by_role_and_label(Role::ListBox, "Folders").type_text(text);
            harness.run();
            selected(harness)
        };
        assert_eq!(typing(&mut harness, "s"), 2);
        assert_eq!(typing(&mut harness, "S"), 3);
        assert_eq!(typing(&mut harness, "s"), 2, "round to the first one again");
        // after a pause, more letters narrow the row down
        harness.run_steps(30);
        assert_eq!(typing(&mut harness, "d"), 1);
        assert_eq!(typing(&mut harness, "x"), 1, "no row starts with dx: the selection stays");
        harness.run_steps(30);
        assert_eq!(typing(&mut harness, "ar"), 4);
        assert!(harness.get_by_role_and_label(Role::ListBoxOption, "Archive").is_focused());
        assert_eq!(harness.state().1, None, "typing opens nothing");

        // Space selects only; Enter opens the row that has the focus; so does a double click
        harness.key_press(Key::Space);
        harness.run();
        assert_eq!(harness.state().1, None);
        harness.key_press(Key::Enter);
        harness.run();
        assert_eq!(*harness.state(), (4, Some(4)));
        let drafts = harness.get_by_role_and_label(Role::ListBoxOption, "Drafts");
        drafts.click();
        drafts.click();
        harness.run();
        assert_eq!(*harness.state(), (1, Some(1)));
    }

    #[test]
    fn the_select_goes_to_an_option_by_its_first_letters() {
        let options = ["Draft", "In review", "Published", "Pending"];
        let mut harness = short_frames()
            .build_ui_state(|ui, selected| _ = select(ui, "status", "Status", &options, selected), 0usize);
        let value = |harness: &Harness<'_, usize>| harness.get_by_role_and_label(Role::ComboBox, "Status").value();
        let typing = |harness: &mut Harness<'_, usize>, text: &str| {
            harness.get_by_role_and_label(Role::ComboBox, "Status").type_text(text);
            harness.run();
        };
        assert_eq!(value(&harness).as_deref(), Some("Draft"));

        // on the closed box, a letter chooses at once, and the same letter again the next option with it
        harness.get_by_role_and_label(Role::ComboBox, "Status").focus();
        harness.run();
        typing(&mut harness, "p");
        assert_eq!(value(&harness).as_deref(), Some("Published"));
        typing(&mut harness, "p");
        assert_eq!(value(&harness).as_deref(), Some("Pending"));
        assert!(harness.query_by_label("In review").is_none(), "the box stayed closed");

        // in the open list, a letter moves the focus, and Enter chooses
        harness.run_steps(30);
        harness.key_press(Key::Enter);
        harness.run();
        typing(&mut harness, "i");
        assert!(harness.get_by_label("In review").is_focused());
        assert_eq!(*harness.state(), 3, "the focus moved; the value did not");
        harness.key_press(Key::Enter);
        harness.run();
        assert_eq!(value(&harness).as_deref(), Some("In review"));
        assert!(harness.query_by_label("Draft").is_none(), "Enter closed the list");
        let on_the_box =
            |harness: &Harness<'_, usize>| harness.get_by_role_and_label(Role::ComboBox, "Status").is_focused();
        assert!(on_the_box(&harness), "the focus came back to the box");

        // Escape closes it without changing the value, whatever was typed
        harness.run_steps(30);
        harness.key_press(Key::Enter);
        harness.run();
        typing(&mut harness, "d");
        assert!(harness.get_by_label("Draft").is_focused());
        harness.key_press(Key::Escape);
        harness.run();
        assert_eq!(value(&harness).as_deref(), Some("In review"));
        assert!(harness.query_by_label("Draft").is_none(), "Escape closed the list");
        assert!(on_the_box(&harness), "the focus came back to the box");
    }

    #[test]
    fn the_select_opens_with_alt_down() {
        let options = ["Draft", "In review", "Published"];
        let mut harness = short_frames()
            .build_ui_state(|ui, selected| _ = select(ui, "status", "Status", &options, selected), 1usize);
        let value = |harness: &Harness<'_, usize>| harness.get_by_role_and_label(Role::ComboBox, "Status").value();
        let is_open = |harness: &Harness<'_, usize>| harness.query_by_role(Role::ListBox).is_some();
        let alt_down = |harness: &mut Harness<'_, usize>| {
            harness.key_press_modifiers(Modifiers::ALT, Key::ArrowDown);
            harness.run();
        };

        // without the focus, Alt+Down does nothing
        alt_down(&mut harness);
        assert!(!is_open(&harness));

        // on the box, it opens the list, and chooses nothing
        harness.get_by_role_and_label(Role::ComboBox, "Status").focus();
        harness.run();
        alt_down(&mut harness);
        assert!(is_open(&harness), "Alt+Down opened the list");
        assert_eq!(value(&harness).as_deref(), Some("In review"));
        alt_down(&mut harness);
        assert!(is_open(&harness), "Alt+Down again leaves it open");

        // the arrows then go through the options, and Enter chooses one and closes the list
        harness.key_press(Key::ArrowDown);
        harness.run();
        let reached = options
            .into_iter()
            .find(|option| harness.query_by_role_and_label(Role::Button, option).is_some_and(|node| node.is_focused()));
        assert!(reached.is_some(), "the arrows go through the options");
        harness.key_press(Key::Enter);
        harness.run();
        assert!(!is_open(&harness), "Enter closed the list");
        assert_eq!(value(&harness).as_deref(), reached);
        assert!(harness.get_by_role_and_label(Role::ComboBox, "Status").is_focused(), "the focus came back to the box");

        // opened again with Alt+Down, the list closes with Escape without changing the value
        alt_down(&mut harness);
        assert!(is_open(&harness));
        harness.key_press(Key::Escape);
        harness.run();
        assert!(!is_open(&harness), "Escape closed the list");
        assert_eq!(value(&harness).as_deref(), reached);
    }

    #[test]
    fn the_slider_answers_page_up_page_down_home_and_end() {
        let mut harness = Harness::new_ui_state(|ui, volume| _ = slider(ui, volume, 0.0..=100.0, 1.0, "Volume"), 40.0);
        harness.get_by_role_and_label(Role::Slider, "Volume").focus();
        harness.run();
        let mut press = |key: Key| {
            harness.key_press(key);
            harness.run();
            *harness.state()
        };
        assert_eq!(press(Key::ArrowRight), 41.0);
        assert_eq!(press(Key::PageUp), 51.0, "a tenth of the range");
        assert_eq!(press(Key::PageDown), 41.0);
        assert_eq!(press(Key::End), 100.0);
        assert_eq!(press(Key::PageUp), 100.0, "never past the end");
        assert_eq!(press(Key::Home), 0.0);
        assert_eq!(press(Key::PageDown), 0.0, "nor before the start");
        assert_eq!(press(Key::ArrowLeft), 0.0);
        let value = harness.get_by_role_and_label(Role::Slider, "Volume").accesskit_node().numeric_value();
        assert_eq!(value, Some(0.0), "assistive technology reads the new value");
    }

    #[test]
    fn the_dialog_answers_to_the_mouse_and_to_the_keyboard() {
        // (whether the dialog is open, how many times it was confirmed)
        let mut harness = Harness::new_ui_state(
            |ui, (open, confirmed): &mut (bool, u32)| {
                if ui.button("Delete the draft").clicked() {
                    *open = true;
                }
                if confirm(ui, &look(), "draft", open, "Delete the draft?", "It cannot be brought back.", "Delete") {
                    *confirmed += 1;
                }
            },
            (false, 0),
        );
        assert!(harness.query_by_label("Delete the draft?").is_none());

        // opened by a click, cancelled by its button
        harness.get_by_label("Delete the draft").click();
        harness.run();
        assert!(harness.query_by_label("Delete the draft?").is_some());
        harness.get_by_role_and_label(Role::Button, "Cancel").click();
        harness.run();
        assert_eq!(*harness.state(), (false, 0));
        assert!(harness.query_by_label("Delete the draft?").is_none());

        // opened by Enter on the button that has the focus, cancelled by Escape: the focus goes back to the button
        harness.get_by_label("Delete the draft").focus();
        harness.run();
        harness.key_press(Key::Enter);
        harness.run();
        assert!(harness.state().0);
        let cancel =
            |harness: &Harness<'_, (bool, u32)>| harness.get_by_role_and_label(Role::Button, "Cancel").is_focused();
        assert!(cancel(&harness), "the dialog puts the focus on the safe answer");
        harness.key_press(Key::Escape);
        harness.run();
        assert_eq!(*harness.state(), (false, 0));
        assert!(harness.get_by_label("Delete the draft").is_focused(), "the focus goes back where it was");

        // opened again, Enter on the safe answer cancels
        harness.key_press(Key::Enter);
        harness.run();
        harness.key_press(Key::Enter);
        harness.run();
        assert_eq!(*harness.state(), (false, 0));
        // opened again, Tab reaches the action and stays inside the dialog; Enter on the action confirms
        harness.key_press(Key::Enter);
        harness.run();
        harness.key_press(Key::Tab);
        harness.run();
        assert!(harness.get_by_role_and_label(Role::Button, "Delete").is_focused());
        harness.key_press(Key::Tab);
        harness.run();
        assert!(cancel(&harness), "Tab stays inside the dialog");
        harness.key_press(Key::Tab);
        harness.run();
        harness.key_press(Key::Enter);
        harness.run();
        assert_eq!(*harness.state(), (false, 1));
    }

    /// The description and the invalid state assistive technology reads on a node.
    fn described(harness: &Harness<'_, impl Sized>, role: Role, name: &str) -> (Option<String>, Option<Invalid>) {
        let node = harness.get_by_role_and_label(role, name);
        let node = node.accesskit_node();
        (node.description(), node.data().invalid())
    }

    #[test]
    fn a_field_is_named_by_its_label_and_described_by_its_hint_or_its_error() {
        // (the text, whether it is wrong)
        let mut harness = Harness::new_ui_state(
            |ui, (text, wrong): &mut (String, bool)| {
                let error = wrong.then_some("A first name has no digits.");
                _ = field(ui, &look(), "First name", Some("As it will show."), error, |ui| {
                    ui.text_edit_singleline(text)
                });
            },
            (String::new(), false),
        );
        assert_eq!(described(&harness, Role::TextInput, "First name"), (Some("As it will show.".into()), None));
        // a click on the label puts the focus in the field
        harness.get_by_role_and_label(Role::Label, "First name").click();
        harness.run();
        assert!(harness.get_by_role_and_label(Role::TextInput, "First name").is_focused());
        // an error takes the hint's place, and marks the field
        harness.state_mut().1 = true;
        harness.run();
        let error = (Some("A first name has no digits.".into()), Some(Invalid::True));
        assert_eq!(described(&harness, Role::TextInput, "First name"), error);
        assert!(harness.query_by_label("As it will show.").is_none());
    }

    #[test]
    fn the_table_sorts_by_a_column_and_selects_with_the_mouse_and_the_keys() {
        // thirty files, each of a different size from 1 to 30: file 09 is the smallest, file 22 the largest
        let rows: Vec<Vec<String>> = (1..=30).map(|i| vec![format!("file {i:02}"), (i * 7 % 31).to_string()]).collect();
        let mut harness = Harness::builder().with_size(vec2(400.0, 400.0)).build_ui_state(
            |ui, state| _ = table(ui, &look(), "Files", &["Name", "Size"], &rows, state),
            TableState::default(),
        );
        let top =
            |harness: &Harness<'_, TableState>, row: &str| harness.get_by_role_and_label(Role::Row, row).rect().top();
        let click = |harness: &mut Harness<'_, TableState>, role: Role, name: &str| {
            harness.get_by_role_and_label(role, name).click();
            harness.run();
        };
        let press = |harness: &mut Harness<'_, TableState>, key: Key| {
            harness.key_press(key);
            harness.run();
        };
        assert!(top(&harness, "file 01") < top(&harness, "file 02"), "the rows come in their own order");

        // a click on a column's name sorts the rows by it, numbers as numbers; a second click, the other way
        click(&mut harness, Role::ColumnHeader, "Size");
        assert_eq!(harness.state().sort, Some(Sort { column: 1, descending: false }));
        let size = harness.get_by_role_and_label(Role::ColumnHeader, "Size").accesskit_node().sort_direction();
        assert_eq!(size, Some(SortDirection::Ascending));
        assert!(top(&harness, "file 09") < top(&harness, "file 05"), "1 comes before 4");
        click(&mut harness, Role::ColumnHeader, "Size");
        assert_eq!(harness.state().sort, Some(Sort { column: 1, descending: true }));
        assert!(top(&harness, "file 22") < top(&harness, "file 13"), "30 comes before 29");

        // a click selects a row, and gives the rows the focus: the keys move the selection in the order shown
        click(&mut harness, Role::Row, "file 22");
        assert_eq!(harness.state().selected, Some(21));
        assert_eq!(harness.get_by_role_and_label(Role::Row, "file 22").accesskit_node().is_selected(), Some(true));
        assert!(harness.get_by_role_and_label(Role::Grid, "Files").is_focused());
        press(&mut harness, Key::ArrowDown);
        assert_eq!(harness.state().selected, Some(12), "file 13 comes next");
        press(&mut harness, Key::ArrowUp);
        press(&mut harness, Key::ArrowUp);
        assert_eq!(harness.state().selected, Some(21), "the first row stays the first");

        // End goes down to the last row, which scrolls into sight under the header, which stays
        let header = harness.get_by_role_and_label(Role::ColumnHeader, "Name").rect();
        assert!(harness.query_by_role_and_label(Role::Row, "file 09").is_none(), "the last row is out of sight");
        press(&mut harness, Key::End);
        assert_eq!(harness.state().selected, Some(8));
        assert!(harness.query_by_role_and_label(Role::Row, "file 09").is_some());
        assert_eq!(harness.get_by_role_and_label(Role::ColumnHeader, "Name").rect(), header);
        press(&mut harness, Key::Home);
        assert_eq!(harness.state().selected, Some(21));
    }

    #[test]
    fn the_menu_opens_chooses_and_gives_the_focus_back() {
        // (whether "Pinned" is ticked, how many times "Duplicate" was chosen)
        let mut harness = Harness::new_ui_state(
            |ui, (pinned, chosen): &mut (bool, u32)| {
                dropdown_menu(ui, "Actions", |ui| {
                    if ui.add(egui::Button::new("Duplicate").shortcut_text("Ctrl+D")).clicked() {
                        *chosen += 1;
                    }
                    ui.separator();
                    ui.checkbox(pinned, "Pinned");
                    ui.add_enabled(false, egui::Button::new("Move"));
                });
            },
            (false, 0),
        );
        let open =
            |harness: &Harness<'_, (bool, u32)>| harness.query_by_role_and_label(Role::CheckBox, "Pinned").is_some();
        let back =
            |harness: &Harness<'_, (bool, u32)>| harness.get_by_role_and_label(Role::Button, "Actions").is_focused();
        assert!(!open(&harness));

        // opened by a click, closed by Escape: the focus comes back to the button
        harness.get_by_role_and_label(Role::Button, "Actions").click();
        harness.run();
        assert!(open(&harness));
        harness.key_press(Key::Escape);
        harness.run();
        assert!(!open(&harness));
        assert!(back(&harness), "Escape gives the focus back");

        // opened by Enter; the arrows reach an item, Enter chooses it, and the focus comes back
        harness.key_press(Key::Enter);
        harness.run();
        assert!(open(&harness));
        harness.key_press(Key::ArrowDown);
        harness.run();
        harness.key_press(Key::Enter);
        harness.run();
        assert_eq!(*harness.state(), (false, 1));
        assert!(!open(&harness));
        assert!(back(&harness), "a choice made with the keyboard gives the focus back");

        // the checked item, by a click
        harness.get_by_role_and_label(Role::Button, "Actions").click();
        harness.run();
        harness.get_by_role_and_label(Role::CheckBox, "Pinned").click();
        harness.run();
        assert!(harness.state().0);
    }

    #[test]
    fn the_tooltip_shows_for_the_pointer_and_for_the_keyboard_and_escape_hides_it() {
        let mut harness = Harness::builder().with_step_dt(0.05).build_ui(|ui| {
            _ = ui.button("Before");
            _ = tooltip(ui.button("Share"), "Send a link");
        });
        let wait = |harness: &mut Harness<'_>| {
            for _ in 0..20 {
                harness.step();
            }
        };
        let shown = |harness: &Harness<'_>| harness.query_by_role_and_label(Role::Label, "Send a link").is_some();
        let share = harness.get_by_role_and_label(Role::Button, "Share").accesskit_node().description();
        assert_eq!(share.as_deref(), Some("Send a link"), "assistive technology reads it as a description");
        assert!(!shown(&harness));

        // the pointer rests on the button; Escape hides the tooltip
        harness.get_by_role_and_label(Role::Button, "Share").hover();
        wait(&mut harness);
        assert!(shown(&harness), "the pointer shows it");
        harness.key_press(Key::Escape);
        wait(&mut harness);
        assert!(!shown(&harness), "Escape hides it");

        // the keyboard brings the focus to the button
        harness.hover_at(pos2(300.0, 300.0));
        harness.get_by_role_and_label(Role::Button, "Before").focus();
        harness.step();
        harness.key_press(Key::Tab);
        harness.step();
        assert!(harness.get_by_role_and_label(Role::Button, "Share").is_focused());
        assert!(!shown(&harness), "not at once");
        wait(&mut harness);
        assert!(shown(&harness), "the keyboard shows it, after the same delay");
        harness.key_press(Key::Escape);
        wait(&mut harness);
        assert!(!shown(&harness));
    }

    #[test]
    fn a_toast_goes_by_itself_stays_while_hovered_and_never_takes_the_focus() {
        // (the toasts, the number of the toast whose action was pressed)
        let mut harness = Harness::builder().with_size(vec2(600.0, 400.0)).build_ui_state(
            |ui, (toasts, acted): &mut (Toasts, Option<u64>)| {
                _ = ui.button("Before");
                if let Some(number) = toasts.show(ui.ctx(), &look()) {
                    *acted = Some(number);
                }
            },
            (Toasts::default(), None),
        );
        // (the default step is a quarter of a second)
        let wait = |harness: &mut Harness<'_, (Toasts, Option<u64>)>, seconds: f64| {
            for _ in 0..(seconds * 4.0) as usize {
                harness.step();
            }
        };
        harness.get_by_role_and_label(Role::Button, "Before").focus();
        harness.run();

        harness.state_mut().0.push(Tone::Success, "The file is sent.", None);
        harness.run();
        let toast = harness.get_by_role_and_label(Role::Status, "The file is sent.");
        assert_eq!(toast.accesskit_node().live(), Live::Polite, "announced when it is quiet");
        assert!(harness.get_by_role_and_label(Role::Button, "Before").is_focused(), "a toast never takes the focus");
        wait(&mut harness, TOAST_SECONDS - 1.0);
        assert!(harness.query_by_role_and_label(Role::Status, "The file is sent.").is_some());
        wait(&mut harness, 2.0);
        assert!(harness.query_by_role_and_label(Role::Status, "The file is sent.").is_none(), "it goes by itself");

        // an error is announced at once; it stays while the pointer rests on it
        let number = harness.state_mut().0.push(Tone::Danger, "Not sent.", Some("Try again"));
        harness.run();
        let toast = harness.get_by_role_and_label(Role::Alert, "Not sent.");
        assert_eq!(toast.accesskit_node().live(), Live::Assertive);
        harness.get_by_role_and_label(Role::Label, "Not sent.").hover();
        wait(&mut harness, TOAST_SECONDS + 2.0);
        assert!(harness.query_by_role_and_label(Role::Alert, "Not sent.").is_some(), "it stays while hovered");
        // its action: pressed, it gives back the toast's number, and the toast goes
        harness.get_by_role_and_label(Role::Button, "Try again").click();
        harness.run();
        assert_eq!(harness.state().1, Some(number));
        assert!(harness.query_by_role_and_label(Role::Alert, "Not sent.").is_none());
    }

    #[test]
    fn the_spinner_and_the_busy_bar_are_named_and_stand_still_when_asked() {
        let mut still = Harness::new_ui(|ui| {
            _ = spinner_moving(ui, &look(), "Working", false);
            _ = busy_bar_moving(ui, &look(), "Copying", 160.0, false);
        });
        // (a still one asks for no other frame: run would fail on one that keeps asking)
        still.run();
        assert!(still.query_by_role_and_label(Role::ProgressIndicator, "Working").is_some());
        let bar = still.get_by_role_and_label(Role::ProgressIndicator, "Copying");
        assert_eq!(bar.accesskit_node().data().numeric_value(), None, "the end is unknown");

        let mut moving = Harness::new_ui(|ui| {
            _ = spinner_moving(ui, &look(), "Working", true);
        });
        moving.step();
        assert!(moving.ctx.has_requested_repaint(), "a moving spinner draws itself again");
        assert!(moving.query_by_role_and_label(Role::ProgressIndicator, "Working").is_some());
    }

    #[test]
    fn alerts_badges_and_the_empty_state_hold_what_they_say() {
        // (how many times the alert's action, and the empty state's, were pressed)
        let mut harness = Harness::new_ui_state(
            |ui, (retried, written): &mut (u32, u32)| {
                let look = look();
                for tone in [Tone::Information, Tone::Success, Tone::Warning] {
                    _ = alert(ui, &look, tone, &format!("{tone:?}"), "Some text.", None);
                }
                if alert(ui, &look, Tone::Danger, "Not sent", "No answer.", Some("Send again"))
                    .is_some_and(|b| b.clicked())
                {
                    *retried += 1;
                }
                for (tone, text) in
                    [(BadgeTone::Neutral, "Archived"), (BadgeTone::Accent, "New"), (BadgeTone::Danger, "3")]
                {
                    _ = badge(ui, &look, tone, text);
                }
                let action =
                    empty_state(ui, &look, Icon::Home, "No messages yet", "They will show here.", Some("Write"));
                if action.is_some_and(|b| b.clicked()) {
                    *written += 1;
                }
            },
            (0, 0),
        );
        for title in ["Information", "Success", "Warning", "Not sent"] {
            assert!(harness.query_by_role_and_label(Role::Note, title).is_some(), "{title}");
        }
        for text in ["Archived", "New", "3"] {
            assert!(harness.query_by_role_and_label(Role::Label, text).is_some(), "{text}");
        }
        let title = harness.get_by_role_and_label(Role::Heading, "No messages yet");
        assert_eq!(title.accesskit_node().data().level(), Some(3));
        harness.get_by_role_and_label(Role::Button, "Send again").click();
        harness.run();
        harness.get_by_role_and_label(Role::Button, "Write").focus();
        harness.run();
        harness.key_press(Key::Enter);
        harness.run();
        assert_eq!(*harness.state(), (1, 1));
    }

    #[test]
    fn the_looks_of_a_button_answer_the_mouse_and_the_keyboard() {
        let mut harness = Harness::new_ui_state(
            |ui, pressed: &mut Vec<&'static str>| {
                let look = look();
                if quiet_button(ui, &look, "Later").clicked() {
                    pressed.push("Later");
                }
                if icon_text_button(ui, &look, Icon::Home, "New item").clicked() {
                    pressed.push("New item");
                }
                if icon_button(ui, &look, Icon::About, "Search").clicked() {
                    pressed.push("Search");
                }
                ui.add_enabled_ui(false, |ui| {
                    if icon_button(ui, &look, Icon::About, "Find").clicked() {
                        pressed.push("Find");
                    }
                });
            },
            Vec::new(),
        );
        harness.get_by_role_and_label(Role::Button, "Later").click();
        harness.run();
        harness.get_by_role_and_label(Role::Button, "New item").focus();
        harness.run();
        harness.key_press(Key::Enter);
        harness.run();
        // an icon alone is named for assistive technology, and pressed with Space
        harness.get_by_role_and_label(Role::Button, "Search").focus();
        harness.run();
        harness.key_press(Key::Space);
        harness.run();
        harness.get_by_role_and_label(Role::Button, "Find").click();
        harness.run();
        assert_eq!(*harness.state(), ["Later", "New item", "Search"], "a disabled button does nothing");
    }
}
