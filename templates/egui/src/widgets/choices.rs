//! A group of choices that is one stop of Tab and that the arrow keys move through (radio buttons, swatches, tabs,
//! the rows of a list), and type-to-find in a list of names (the list, the drop-down list).

use eframe::egui::{self, Event, FocusDirection, Id, Key, Modifiers, Response, Sense, Ui};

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

#[cfg(test)]
mod tests {
    use eframe::egui::accesskit::Toggled;
    use egui_kittest::Harness;
    use egui_kittest::kittest::{NodeT as _, Queryable as _};

    use super::*;

    /// A group of choices as plain buttons that are selected or not, as tabs and radio buttons are.
    fn group(ui: &mut Ui, arrows: Arrows, names: &[&str], chosen: &mut usize) {
        let mut group = Choices::new(ui, arrows, names.len(), Some(*chosen));
        for (i, name) in names.iter().enumerate() {
            let response = ui.add(egui::Button::selectable(*chosen == i, *name).sense(group.sense(i)));
            if group.picked(i, &response) {
                *chosen = i;
            }
        }
    }

    #[test]
    fn a_group_of_choices_is_one_stop_of_tab_and_the_arrows_move_inside_it() {
        // on one row: a button, a group moved by left and right (as tabs), one moved by the four arrows (as radio
        // buttons), another button (the choice of each group)
        let names = ["Overview", "Activity", "Notes"];
        let levels = ["Low", "Medium", "High"];
        let mut harness = Harness::new_ui_state(
            |ui, (open, level): &mut (usize, usize)| {
                ui.horizontal(|ui| {
                    _ = ui.button("Before");
                    group(ui, Arrows::LeftRight, &names, open);
                    group(ui, Arrows::All, &levels, level);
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
        // the second group answers all four arrows
        assert_eq!(reach(&mut harness, Modifiers::NONE, Key::Tab, "High"), (0, 2));
        assert_eq!(reach(&mut harness, Modifiers::NONE, Key::ArrowDown, "Low"), (0, 0));
        assert_eq!(reach(&mut harness, Modifiers::NONE, Key::ArrowRight, "Medium"), (0, 1));
        assert_eq!(reach(&mut harness, Modifiers::NONE, Key::ArrowUp, "Low"), (0, 0));
        let low = harness.get_by_label("Low").accesskit_node().toggled();
        assert_eq!(low, Some(Toggled::True));
        // the next Tab leaves from the new choice
        assert_eq!(reach(&mut harness, Modifiers::NONE, Key::Tab, "After"), (0, 0));

        // a click chooses and brings the focus
        harness.get_by_label("High").click();
        harness.run();
        assert_eq!(*harness.state(), (0, 2));
        assert!(harness.get_by_label("High").is_focused());
    }
}
