//! The tree: rows that hold others, which open and close. It is one stop of the Tab key. The arrows, Page Up and Page
//! Down, Home and End move the keyboard's row; Right opens a row, then goes to the first one it holds; Left closes it,
//! then goes to the one it is in; Enter and Space choose a row, as a click does; typing the first letters goes to the
//! next row that starts with them. The keyboard's row wears a ring while the tree has the focus, and comes into view.
//! What is open and what is chosen stay with the caller, which gives the rows on show ([`TreeRow`]); [`by_folder`] makes
//! those of a list of files.

use std::cell::Cell;
use std::collections::{HashMap, HashSet};
use std::rc::Rc;

use gpui_kit::assets::IconName as L;
use gpui_kit::component::{Icon, h_flex, v_flex};
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::*;

use super::common::{MenuRun, focus_ring};
use super::context_menu::{ContextMenuExt as _, MenuItem, asks_for_menu, open_from_keyboard};
use super::focus::{Reached as _, into_view};
use super::keys::{step, typed_row};
use crate::theme::Palette;

/// The room of the chevron, and how far each level is set in.
const LEVEL: f32 = 18.;
/// The room a name keeps when the levels take the rest.
const NAME_MIN: f32 = 96.;
/// The rows Page Up and Page Down go past.
const PAGE: usize = 10;

type Menu = Rc<dyn Fn(&mut Window, &mut App) -> Vec<MenuItem>>;

/// One row of a [`tree`].
pub struct TreeRow {
    key: SharedString,
    label: SharedString,
    face: AnyElement,
    choose: MenuRun,
    depth: usize,
    fold: Option<(bool, MenuRun)>,
    chosen: bool,
    menu: Option<Menu>,
    under: Option<AnyElement>,
}

impl TreeRow {
    /// A row that shows `face`. `key` tells it from the others from a draw to the next, `label` is what assistive
    /// technology reads and what typing its first letters finds; a click, Enter or Space does `choose`.
    pub fn new(key: impl Into<SharedString>, label: impl Into<SharedString>, face: impl IntoElement, choose: impl Fn(&mut Window, &mut App) + 'static) -> Self {
        Self { key: key.into(), label: label.into(), face: face.into_any_element(), choose: Rc::new(choose), depth: 0, fold: None, chosen: false, menu: None, under: None }
    }

    /// How many rows it is in, one in the other.
    pub fn depth(mut self, depth: usize) -> Self {
        self.depth = depth;
        self
    }

    /// The row holds others, on show while `open`; `fold` opens or closes it.
    pub fn opens(mut self, open: bool, fold: impl Fn(&mut Window, &mut App) + 'static) -> Self {
        self.fold = Some((open, Rc::new(fold)));
        self
    }

    /// The row is the one chosen: the keyboard starts from it.
    pub fn chosen(mut self, on: bool) -> Self {
        self.chosen = on;
        self
    }

    /// The menu of a right click, of the Menu key and of Shift+F10.
    pub fn menu(mut self, items: impl Fn(&mut Window, &mut App) -> Vec<MenuItem> + 'static) -> Self {
        self.menu = Some(Rc::new(items));
        self
    }

    /// Controls drawn under the row, each a stop of the Tab key after the tree.
    pub fn under(mut self, controls: impl IntoElement) -> Self {
        self.under = Some(controls.into_any_element());
        self
    }
}

/// The tree of `rows`, in the order they show: those in a closed row are left out. `name` is what assistive technology
/// reads for the whole.
pub fn tree(id: &'static str, p: &Palette, name: impl Into<SharedString>, rows: Vec<TreeRow>) -> AnyElement {
    Tree { id, p: *p, name: name.into(), rows }.into_any_element()
}

// ---------------------------------------------------------------- the rows, one in the other

/// Where a row is among the others: the row it is in, its place among those of the same one (from 1) and their number,
/// and whether it leaves the room of a chevron before its face. A row that holds nothing does so beside rows that open,
/// for their faces to line up, and in a row that has some like it beside: it would stand in the column of those.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
struct Kin {
    parent: Option<usize>,
    place: usize,
    of: usize,
    room: bool,
}

/// The kin of each row, from its depth and whether it opens. Pure.
fn kin(rows: &[(usize, bool)]) -> Vec<Kin> {
    let mut above: Vec<usize> = Vec::new();
    // (what each row holds: how many rows, whether some open, whether some hold nothing)
    let mut held: HashMap<Option<usize>, (usize, bool, bool)> = HashMap::new();
    let mut out: Vec<Kin> = Vec::with_capacity(rows.len());
    for (i, (depth, opens)) in rows.iter().enumerate() {
        while above.last().is_some_and(|last| rows[*last].0 >= *depth) {
            above.pop();
        }
        let parent = above.last().copied();
        let (of, some_open, some_empty) = held.entry(parent).or_default();
        *of += 1;
        *some_open |= opens;
        *some_empty |= !opens;
        out.push(Kin { parent, place: *of, of: 0, room: false });
        above.push(i);
    }
    for i in 0..out.len() {
        let (of, beside_open, _) = held[&out[i].parent];
        let beside_parent = out[i].parent.is_some_and(|parent| held[&out[parent].parent].2);
        (out[i].of, out[i].room) = (of, !rows[i].1 && (beside_open || beside_parent));
    }
    out
}

/// What a key does in a tree.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum Step {
    /// The keyboard goes to the row.
    To(usize),
    /// The row opens or closes.
    Fold(usize),
    Choose(usize),
}

/// What `key` does with the keyboard on the row `at`, among rows that are open or closed (none: they hold nothing) and in
/// another: see the head of this file. Pure.
fn stepped(rows: &[(Option<bool>, Option<usize>)], at: usize, key: &str) -> Option<Step> {
    let (open, parent) = *rows.get(at)?;
    match key {
        "right" if open == Some(true) => rows.get(at + 1).filter(|next| next.1 == Some(at)).map(|_| Step::To(at + 1)),
        "right" => open.map(|_| Step::Fold(at)),
        "left" if open == Some(true) => Some(Step::Fold(at)),
        "left" => parent.map(Step::To),
        "enter" | "space" => Some(Step::Choose(at)),
        _ => step(at, rows.len(), key, false, PAGE).map(Step::To),
    }
}

/// The keyboard's row among `rows` (the key of each, and whether it is the one chosen): while the tree has the focus, the
/// row the keyboard was on, else the one that took its place; before that, the one chosen. Pure.
fn row_at(rows: &[(&str, bool)], was: Option<&str>, place: usize, focused: bool) -> usize {
    let same = rows.iter().position(|row| Some(row.0) == was);
    let chosen = rows.iter().position(|row| row.1);
    let at = if focused { same } else { chosen.or(same) };
    at.unwrap_or_else(|| place.min(rows.len().saturating_sub(1)))
}

// ---------------------------------------------------------------- the tree

/// What a tree remembers between two draws: its focus, the key and the place of the keyboard's row, and whether that row
/// has been brought into view.
struct Keyboard {
    focus: FocusHandle,
    key: Option<SharedString>,
    place: usize,
    shown: bool,
}

/// What a key needs of a row.
struct Twig {
    key: SharedString,
    kin: Kin,
    choose: MenuRun,
    fold: Option<(bool, MenuRun)>,
    menu: Option<Menu>,
}

/// Puts the keyboard on the row `to`.
fn go(state: &Entity<Keyboard>, twigs: &[Twig], to: usize, cx: &mut App) {
    state.update(cx, |keyboard, cx| {
        (keyboard.key, keyboard.place, keyboard.shown) = (Some(twigs[to].key.clone()), to, false);
        cx.notify();
    });
}

/// See [`tree`].
#[derive(IntoElement)]
struct Tree {
    id: &'static str,
    p: Palette,
    name: SharedString,
    rows: Vec<TreeRow>,
}

impl RenderOnce for Tree {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let (id, p) = (self.id, self.p);
        let state = window.use_keyed_state(id, cx, |_, cx| Keyboard { focus: cx.focus_handle().tab_index(0).tab_stop(true), key: None, place: 0, shown: false });
        let focus = state.read(cx).focus.clone();
        let focused = focus.is_focused(window);
        let at = {
            let rows: Vec<(&str, bool)> = self.rows.iter().map(|row| (row.key.as_ref(), row.chosen)).collect();
            let was = state.read(cx);
            row_at(&rows, was.key.as_deref(), was.place, focused)
        };
        state.update(cx, |keyboard, _| {
            keyboard.shown &= focused;
            if let Some(row) = self.rows.get(at) {
                (keyboard.key, keyboard.place) = (Some(row.key.clone()), at);
            }
        });
        let depths: Vec<(usize, bool)> = self.rows.iter().map(|row| (row.depth, row.fold.is_some())).collect();
        let labels: Rc<Vec<SharedString>> = Rc::new(self.rows.iter().map(|row| row.label.clone()).collect());
        let mut twigs = Vec::with_capacity(self.rows.len());
        let mut faces = Vec::with_capacity(self.rows.len());
        for (row, kin) in self.rows.into_iter().zip(kin(&depths)) {
            twigs.push(Twig { key: row.key, kin, choose: row.choose, fold: row.fold, menu: row.menu });
            faces.push((row.face, row.under, row.chosen));
        }
        let twigs = Rc::new(twigs);
        // (where the keyboard's row is, for its menu to hang from)
        let place = Rc::new(Cell::new(Bounds::default()));
        let keys = {
            let (state, twigs, labels, place, focus) = (state.clone(), twigs.clone(), labels.clone(), place.clone(), focus.clone());
            move |ev: &KeyDownEvent, window: &mut Window, cx: &mut App| {
                let k = &ev.keystroke;
                // (a control under a row keeps its keys)
                if !focus.is_focused(window) || twigs.is_empty() {
                    return;
                }
                if let Some(menu) = twigs[at].menu.clone().filter(|_| asks_for_menu(k)) {
                    cx.stop_propagation();
                    let items = menu(window, cx);
                    open_from_keyboard(place.get(), items, window, cx);
                    return;
                }
                let rows: Vec<(Option<bool>, Option<usize>)> = twigs.iter().map(|twig| (twig.fold.as_ref().map(|fold| fold.0), twig.kin.parent)).collect();
                let act = if k.modifiers.modified() { None } else { stepped(&rows, at, k.key.as_str()) };
                let Some(act) = act.or_else(|| typed_row(k, &labels, at, cx).map(Step::To)) else { return };
                cx.stop_propagation();
                match act {
                    Step::To(to) => go(&state, &twigs, to, cx),
                    // (a key held down moves, and does nothing else)
                    _ if ev.is_held => {}
                    Step::Fold(row) => {
                        go(&state, &twigs, row, cx);
                        if let Some((_, fold)) = &twigs[row].fold {
                            fold(window, cx);
                        }
                    }
                    Step::Choose(row) => {
                        go(&state, &twigs, row, cx);
                        (twigs[row].choose)(window, cx);
                    }
                }
            }
        };
        let (ring, wash) = (focus_ring(&p), p.secondary_bg);
        let keyboard = focused && window.last_input_was_keyboard();
        let rows: Vec<AnyElement> = faces
            .into_iter()
            .enumerate()
            .map(|(i, (face, under, chosen))| {
                let (twig, here) = (&twigs[i], i == at);
                let open = twig.fold.as_ref().map(|fold| fold.0);
                let chevron = open.map(|open| {
                    let (state, twigs) = (state.clone(), twigs.clone());
                    h_flex()
                        .id((SharedString::from(format!("{id}-fold")), i))
                        // (wider than what it shows, for the pointer)
                        .ml(px(-6.))
                        .pl(px(6.))
                        .w(px(LEVEL + 6.))
                        .flex_shrink_0()
                        .self_stretch()
                        .items_center()
                        .child(Icon::new(if open { L::ChevronDown } else { L::ChevronRight }).size(px(14.)).text_color(p.text_secondary))
                        .on_click(move |_, window, cx| {
                            cx.stop_propagation();
                            go(&state, &twigs, i, cx);
                            if let Some((_, fold)) = &twigs[i].fold {
                                fold(window, cx);
                            }
                        })
                        .into_any_element()
                });
                let room = twig.kin.room.then(|| div().w(px(LEVEL)).flex_shrink_0().into_any_element());
                let mut row = h_flex()
                    .id((id, i))
                    .relative()
                    .role(Role::TreeItem)
                    .aria_label(labels[i].clone())
                    .aria_level(depths[i].0 + 1)
                    .aria_position_in_set(twig.kin.place)
                    .aria_size_of_set(twig.kin.of)
                    .aria_selected(chosen)
                    .when_some(open, |d, open| d.aria_expanded(open))
                    .when(here && focused, |d| d.aria_active_descendant())
                    .w_full()
                    .px_2()
                    .py(px(3.))
                    .items_center()
                    .rounded(px(6.))
                    .border_1()
                    .border_color(if here && keyboard { ring } else { transparent_black() })
                    .cursor_pointer()
                    .when(chosen, |d| d.bg(wash))
                    .hover(move |s| s.bg(wash))
                    // (gives way before the name does)
                    .child(div().w(px(LEVEL * depths[i].0 as f32)).min_w_0())
                    .children(chevron.or(room))
                    .child(div().flex_1().min_w(px(NAME_MIN)).child(face));
                if here {
                    let (state, place) = (state.clone(), place.clone());
                    row.interactivity().on_prepaint(move |drawn, window, cx| {
                        place.set(drawn.bounds);
                        if keyboard && !state.read(cx).shown {
                            state.update(cx, |keyboard, _| keyboard.shown = true);
                            into_view(drawn.bounds, window, cx);
                        }
                    });
                }
                if let Some(menu) = twig.menu.clone() {
                    row = row.context_menu(move |window, cx| menu(window, cx));
                }
                let (state, twigs) = (state.clone(), twigs.clone());
                let row = row.on_click(move |_, window, cx| {
                    go(&state, &twigs, i, cx);
                    (twigs[i].choose)(window, cx);
                });
                match under {
                    Some(under) => v_flex().w_full().gap_1().child(row).child(under).into_any_element(),
                    None => row.into_any_element(),
                }
            })
            .collect();
        v_flex().id(id).stop_of_rows(id, &focus).role(Role::Tree).aria_label(self.name).w_full().gap(px(2.)).on_key_down(keys).children(rows)
    }
}

// ---------------------------------------------------------------- files by folder

/// A row of a list of files put by folder.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Filed {
    /// The path of the file, or of the folder, which then ends with `/`.
    pub path: String,
    /// What the row says: the end of the path, from the folder it is in. Folders that hold nothing but the next one
    /// share a row.
    pub name: String,
    pub depth: usize,
    /// The file's place in the list; none for a folder.
    pub file: Option<usize>,
}

/// The files at `paths` (their parts apart by `/`) and the folders they are in, in the order of the paths, as the rows of
/// a tree; what is in a folder of `closed` is left out. Pure.
pub fn by_folder(paths: &[&str], closed: &HashSet<String>) -> Vec<Filed> {
    let mut sorted: Vec<(usize, &str)> = paths.iter().copied().enumerate().collect();
    // (so that all that is in a folder comes together)
    sorted.sort_by_key(|file| file.1);
    let mut out = Vec::new();
    file_away(&sorted, 0, 0, closed, &mut out);
    out
}

/// The rows of `files`, all in the folder that the first `from` bytes of their paths name.
fn file_away(files: &[(usize, &str)], from: usize, depth: usize, closed: &HashSet<String>, out: &mut Vec<Filed>) {
    let mut rest = files;
    while let Some((file, path)) = rest.first().copied() {
        let part = |from: usize| path[from..].find('/').map(|cut| from + cut + 1);
        let Some(mut end) = part(from) else {
            out.push(Filed { path: path.into(), name: path[from..].into(), depth, file: Some(file) });
            rest = &rest[1..];
            continue;
        };
        let (inside, after) = rest.split_at(rest.iter().take_while(|file| file.1.starts_with(&path[..end])).count());
        while let Some(next) = part(end).filter(|next| inside.iter().all(|file| file.1.starts_with(&path[..*next]))) {
            end = next;
        }
        out.push(Filed { path: path[..end].into(), name: path[from..end - 1].into(), depth, file: None });
        if !closed.contains(&path[..end]) {
            file_away(inside, end, depth + 1, closed, out);
        }
        rest = after;
    }
}

#[cfg(test)]
mod tests {
    // (named, not `super::*`: GPUI's glob brings a `test` macro of its own, which would take the place of `#[test]`)
    use super::{Step, by_folder, kin, row_at, stepped};
    use std::collections::HashSet;

    /// Two rows that open, the first one open on two rows, of which the first is closed.
    const ROWS: [(usize, Option<bool>); 4] = [(0, Some(true)), (1, Some(false)), (1, None), (0, Some(false))];

    fn does(at: usize, key: &str) -> Option<Step> {
        let kin = kin(&ROWS.map(|row| (row.0, row.1.is_some())));
        let rows: Vec<_> = ROWS.iter().zip(&kin).map(|(row, kin)| (row.1, kin.parent)).collect();
        stepped(&rows, at, key)
    }

    #[test]
    fn each_row_knows_the_one_it_is_in_and_its_place_there() {
        let all = kin(&[(0, true), (1, true), (2, false), (1, false), (0, false), (1, false)]);
        let places: Vec<_> = all.iter().map(|kin| (kin.parent, kin.place, kin.of)).collect();
        assert_eq!(places, [(None, 1, 2), (Some(0), 1, 2), (Some(1), 1, 1), (Some(0), 2, 2), (None, 2, 2), (Some(4), 1, 1)]);
        assert!(kin(&[]).is_empty());
    }

    #[test]
    fn what_a_row_holds_never_stands_in_the_column_of_the_rows_beside_it() {
        let rooms = |rows: &[(usize, bool)]| kin(rows).iter().map(|kin| kin.room).collect::<Vec<_>>();
        // (a project and its threads, a flat list)
        assert_eq!(rooms(&[(0, true), (1, false), (1, false), (0, true)]), [false; 4]);
        assert_eq!(rooms(&[(0, false), (0, false)]), [false; 2]);
        // (a folder with a folder and a file in it, each with a file, and a file beside the first one)
        assert_eq!(rooms(&[(0, true), (1, true), (2, false), (1, false), (0, false)]), [false, false, true, true, true]);
        // (the column of each face that holds nothing: its level, and the room of a chevron)
        let rows = [(0, false), (0, true), (1, false), (0, true), (1, false), (1, true), (2, false), (1, false)];
        let columns: Vec<usize> = kin(&rows).iter().zip(&rows).map(|(kin, row)| row.0 + usize::from(kin.room || row.1)).collect();
        assert_eq!(columns, [1, 1, 2, 1, 2, 2, 3, 2]);
    }

    #[test]
    fn right_opens_a_row_then_goes_in() {
        assert_eq!(does(3, "right"), Some(Step::Fold(3)));
        assert_eq!(does(0, "right"), Some(Step::To(1)));
        assert_eq!(does(2, "right"), None, "it holds nothing");
        assert_eq!(stepped(&[(Some(true), None), (None, None)], 0, "right"), None, "it is open on nothing");
    }

    #[test]
    fn left_closes_a_row_then_goes_out() {
        assert_eq!(does(0, "left"), Some(Step::Fold(0)));
        assert_eq!((does(1, "left"), does(2, "left")), (Some(Step::To(0)), Some(Step::To(0))));
        assert_eq!(does(3, "left"), None, "it is in no other");
    }

    #[test]
    fn the_other_keys_move_and_choose() {
        assert_eq!((does(0, "down"), does(3, "down"), does(0, "up")), (Some(Step::To(1)), Some(Step::To(3)), Some(Step::To(0))));
        assert_eq!((does(2, "home"), does(0, "end")), (Some(Step::To(0)), Some(Step::To(3))));
        assert_eq!((does(1, "enter"), does(2, "space")), (Some(Step::Choose(1)), Some(Step::Choose(2))));
        assert_eq!(does(0, "x"), None);
        assert_eq!(stepped(&[], 0, "down"), None);
    }

    #[test]
    fn the_keyboard_starts_from_the_row_chosen_and_then_keeps_its_own() {
        let rows = [("a", false), ("b", true), ("c", false)];
        assert_eq!(row_at(&rows, None, 0, false), 1);
        assert_eq!(row_at(&rows, Some("c"), 2, false), 1, "it comes back to the one chosen");
        assert_eq!(row_at(&rows, Some("c"), 0, true), 2, "its row has moved");
        assert_eq!(row_at(&rows, Some("gone"), 2, true), 2, "the row after took its place");
        assert_eq!(row_at(&rows[..1], Some("c"), 2, true), 0, "and none came after");
        assert_eq!(row_at(&[], Some("c"), 2, true), 0);
    }

    fn filed(paths: &[&str], closed: &[&str]) -> Vec<(usize, String, Option<usize>)> {
        let closed: HashSet<String> = closed.iter().map(|path| path.to_string()).collect();
        by_folder(paths, &closed).into_iter().map(|row| (row.depth, row.name, row.file)).collect()
    }

    #[test]
    fn files_come_under_their_folder() {
        let paths = ["README.md", "src/app.rs", "src/controls/keys.rs", "src/controls/tree.rs", "tests/web/unit/a.ts"];
        let all: Vec<(usize, &str, Option<usize>)> = vec![
            (0, "README.md", Some(0)),
            (0, "src", None),
            (1, "app.rs", Some(1)),
            (1, "controls", None),
            (2, "keys.rs", Some(2)),
            (2, "tree.rs", Some(3)),
            (0, "tests/web/unit", None),
            (1, "a.ts", Some(4)),
        ];
        let told = |rows: Vec<(usize, &str, Option<usize>)>| rows.into_iter().map(|row| (row.0, row.1.to_string(), row.2)).collect::<Vec<_>>();
        assert_eq!(filed(&paths, &[]), told(all));
        assert_eq!(filed(&paths, &["src/", "tests/web/unit/"]), told(vec![(0, "README.md", Some(0)), (0, "src", None), (0, "tests/web/unit", None)]));
        assert!(filed(&[], &[]).is_empty());
    }

    #[test]
    fn a_folder_has_one_row_whatever_the_order_of_its_files() {
        assert_eq!(filed(&["a/x", "b", "a/é/y"], &[]).iter().map(|row| row.1.as_str()).collect::<Vec<_>>(), ["a", "x", "é", "y", "b"]);
        let rows = by_folder(&["a/b/c/d", "a/b/e"], &HashSet::new());
        assert_eq!(rows.iter().map(|row| row.path.as_str()).collect::<Vec<_>>(), ["a/b/", "a/b/c/", "a/b/c/d", "a/b/e"]);
    }
}
