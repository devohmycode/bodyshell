//! Where the keyboard's focus is. A control the Tab key reaches comes into view in whatever scrolls round it. When the
//! control that has the focus is gone, the keyboard goes on from its place, not from the top of the window: a row that
//! left its list gives the focus to the row next to it, a panel that closed to the button that opened it; after
//! anything else the page holds it, and Tab goes to the control that followed.

use gpui_kit::*;

use super::keys::move_in;
use super::ui;

/// The room kept between a control brought into view and the edge of what scrolls.
const MARGIN: f32 = 16.;

/// What the interface remembers of the focus between two draws.
#[derive(Default)]
pub(super) struct Kept {
    /// What scrolls round the element being laid out, the innermost last.
    areas: Vec<Area>,
    /// The controls Tab reaches, in its order: those of this draw, and those of the draw before.
    stops: Vec<Stop>,
    before: Vec<Stop>,
    /// The control that has the focus, or had it before a dialog opened.
    at: Option<Stop>,
    /// Where the keyboard goes on from, while the page holds the focus.
    left: Option<Left>,
}

/// The place of a control that is gone, or that was left ([`leave`]): `page` holds its focus.
struct Left {
    page: FocusHandle,
    /// The control, and whether it is still there: Tab then goes past it.
    id: ElementId,
    there: bool,
    /// The controls that came before it.
    before: Vec<ElementId>,
}

/// What is round a control.
#[derive(Clone)]
enum Area {
    /// Something that scrolls, across, down or both, and how much of its height is hidden at the top and at the bottom.
    Of { id: ElementId, scroll: ScrollHandle, across: bool, down: bool, hidden: (Pixels, Pixels) },
    /// What a button opens in the page, and the control the keyboard starts from: see [`opened_by`].
    Panel { opener: ElementId, start: ElementId },
}

/// A control Tab reaches; the area it is in; the button that opened the panel it is in, and whether the keyboard starts
/// there.
#[derive(Clone)]
struct Stop {
    id: ElementId,
    area: Option<ElementId>,
    panel: Option<(ElementId, bool)>,
    focus: FocusHandle,
}

// ---------------------------------------------------------------- into view

/// How far to move a content along an axis (back when negative) for `item` to be in `view`, both from start to end. An
/// item longer than the view shows its start. Pure.
fn nudge(view: (f32, f32), item: (f32, f32)) -> f32 {
    let room = ((view.1 - view.0 - (item.1 - item.0)) / 2.).clamp(0., MARGIN);
    let (start, end) = (view.0 + room - item.0, view.1 - room - item.1);
    if start > 0. {
        start
    } else if end < 0. {
        end.max(start)
    } else {
        0.
    }
}

/// Brings the control at `at` into view in each of the `areas` round it.
fn show(areas: &[Area], mut at: Bounds<Pixels>, window: &mut Window, cx: &mut App) {
    let mut moved = false;
    for area in areas.iter().rev() {
        let Area::Of { scroll, across, down, hidden, .. } = area else { continue };
        let (view, now, most) = (scroll.bounds(), scroll.offset(), scroll.max_offset());
        let to = |on: bool, now: Pixels, most: Pixels, view: (Pixels, Pixels), item: (Pixels, Pixels)| {
            let by = nudge((view.0.into(), view.1.into()), (item.0.into(), item.1.into()));
            if on { (now + px(by)).clamp(-most, px(0.)) } else { now }
        };
        let to = point(
            to(*across, now.x, most.x, (view.left(), view.right()), (at.left(), at.right())),
            to(*down, now.y, most.y, (view.top() + hidden.0, view.bottom() - hidden.1), (at.top(), at.bottom())),
        );
        if to != now {
            scroll.set_offset(to);
            at.origin = at.origin + (to - now);
            moved = true;
        }
    }
    if moved {
        // (this draw has begun with the old place)
        window.defer(cx, |window, _| window.refresh());
    }
}

/// Brings into view the row at `at` of the control being laid out, which moves the keyboard among its rows by itself.
pub(super) fn into_view(at: Bounds<Pixels>, window: &mut Window, cx: &mut App) {
    let areas = ui(cx).kept.areas.clone();
    show(&areas, at, window, cx);
}

/// `area`, an element with an id that scrolls (`overflow_y_scroll`, `overflow_x_scroll`): a control in it that the
/// keyboard reaches comes into view.
pub fn scroll_area(area: Stateful<Div>) -> ScrollArea {
    ScrollArea { area, scroll: None, hidden: (px(0.), px(0.)) }
}

/// The same, whose place the caller keeps in `scroll`.
pub fn scroll_area_of(scroll: &ScrollHandle, area: Stateful<Div>) -> ScrollArea {
    ScrollArea { area, scroll: Some(scroll.clone()), hidden: (px(0.), px(0.)) }
}

/// `panel`, which the button `opener` opens in the page. The focus goes in when the keyboard opens it, to the control
/// `start` (else to the first one), and there again when what it holds changes under the focus. When the panel closes,
/// the focus goes back to the button.
pub fn opened_by(opener: impl Into<ElementId>, start: impl Into<ElementId>, panel: AnyElement) -> AnyElement {
    Inside { area: Area::Panel { opener: opener.into(), start: start.into() }, child: panel }.into_any_element()
}

/// See [`scroll_area`].
#[derive(IntoElement)]
pub struct ScrollArea {
    area: Stateful<Div>,
    scroll: Option<ScrollHandle>,
    hidden: (Pixels, Pixels),
}

impl ScrollArea {
    /// What floats over the area hides `top` and `bottom` of its height: a control comes into view between them.
    pub fn under(mut self, top: Pixels, bottom: Pixels) -> Self {
        self.hidden = (top, bottom);
        self
    }
}

impl RenderOnce for ScrollArea {
    fn render(mut self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let id = self.area.interactivity().element_id.clone().unwrap_or(ElementId::Name("area".into()));
        let scroll = self.scroll.unwrap_or_else(|| window.use_keyed_state(id.clone(), cx, |_, _| ScrollHandle::new()).read(cx).clone());
        let overflow = &self.area.style().overflow;
        let (across, down) = (overflow.x == Some(Overflow::Scroll), overflow.y == Some(Overflow::Scroll));
        Inside { child: self.area.track_scroll(&scroll).into_any_element(), area: Area::Of { id, scroll, across, down, hidden: self.hidden } }
    }
}

/// `child`, laid out and drawn as it is; its controls know the `area` or the panel they are in.
struct Inside {
    area: Area,
    child: AnyElement,
}

impl IntoElement for Inside {
    type Element = Self;

    fn into_element(self) -> Self {
        self
    }
}

impl Element for Inside {
    type RequestLayoutState = ();
    type PrepaintState = ();

    fn id(&self) -> Option<ElementId> {
        None
    }

    fn source_location(&self) -> Option<&'static std::panic::Location<'static>> {
        None
    }

    fn request_layout(&mut self, _: Option<&GlobalElementId>, _: Option<&InspectorElementId>, window: &mut Window, cx: &mut App) -> (LayoutId, ()) {
        (self.child.request_layout(window, cx), ())
    }

    fn prepaint(&mut self, _: Option<&GlobalElementId>, _: Option<&InspectorElementId>, _: Bounds<Pixels>, _: &mut (), window: &mut Window, cx: &mut App) {
        ui(cx).kept.areas.push(self.area.clone());
        self.child.prepaint(window, cx);
        let kept = &mut ui(cx).kept;
        kept.areas.pop();
        if let Area::Panel { opener, .. } = &self.area
            && let Some(start) = kept.opened(opener, window)
            && window.last_input_was_keyboard()
        {
            window.defer(cx, move |window, cx| window.focus(&start, cx));
        }
    }

    fn paint(&mut self, _: Option<&GlobalElementId>, _: Option<&InspectorElementId>, _: Bounds<Pixels>, _: &mut (), _: &mut (), window: &mut Window, cx: &mut App) {
        self.child.paint(window, cx);
    }
}

// ---------------------------------------------------------------- the stops of the Tab key

/// `control`, an element with an id, as a stop of the Tab key: the last step of its making.
pub fn tab_stop(control: Stateful<Div>) -> TabStop {
    TabStop(control)
}

/// See [`tab_stop`].
#[derive(IntoElement)]
pub struct TabStop(Stateful<Div>);

impl RenderOnce for TabStop {
    fn render(mut self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let Some(id) = self.0.interactivity().element_id.clone() else { return self.0 };
        let focus = window.use_keyed_state(id.clone(), cx, |_, cx| cx.focus_handle().tab_index(0).tab_stop(true)).read(cx).clone();
        self.0.stop(id, &focus)
    }
}

/// The `field` in which the text of `state` is typed (`Textarea::new`), as a stop of the Tab key.
pub fn text_stop<S: Focusable, E: IntoElement>(state: &Entity<S>, field: impl FnOnce(&Entity<S>) -> E) -> Div {
    let of = state.clone();
    div().w_full().child(field(state)).reached(ElementId::View(state.entity_id()), move |cx| of.read(cx).focus_handle(cx))
}

/// For a control that tracks a focus of its own, a stop of the Tab key: `focus` tells it, `id` names the control.
pub(super) trait Reached: InteractiveElement + Sized {
    fn reached(self, id: impl Into<ElementId>, focus: impl Fn(&App) -> FocusHandle + 'static) -> Self {
        self.noted(id.into(), focus, true)
    }

    /// The same for a control that does not track its `focus` yet.
    fn stop(self, id: impl Into<ElementId>, focus: &FocusHandle) -> Self {
        let held = focus.clone();
        self.track_focus(focus).reached(id, move |_| held.clone())
    }

    /// The same for a control that may be longer than the view: it brings the keyboard's row there itself ([`into_view`]).
    fn stop_of_rows(self, id: impl Into<ElementId>, focus: &FocusHandle) -> Self {
        let held = focus.clone();
        self.track_focus(focus).noted(id.into(), move |_| held.clone(), false)
    }

    /// Notes the control at each draw; `whole` when it comes into view as one.
    fn noted(mut self, id: ElementId, focus: impl Fn(&App) -> FocusHandle + 'static, whole: bool) -> Self {
        self.interactivity().on_prepaint(move |drawn, window, cx| {
            let focus = focus(cx);
            let focused = focus.is_focused(window);
            let kept = &mut ui(cx).kept;
            let area = kept.areas.iter().rev().find_map(|area| match area {
                Area::Of { id, .. } => Some(id.clone()),
                Area::Panel { .. } => None,
            });
            let panel = kept.areas.iter().rev().find_map(|area| match area {
                Area::Panel { opener, start } => Some((opener.clone(), *start == id)),
                Area::Of { .. } => None,
            });
            let stop = Stop { id: id.clone(), area, panel, focus };
            kept.stops.push(stop.clone());
            if !focused {
                return;
            }
            // (once: the wheel may then take it out of view)
            let just = kept.at.replace(stop.clone()).is_none_or(|at| at.focus != stop.focus);
            if just && whole && window.last_input_was_keyboard() {
                into_view(drawn.bounds, window, cx);
            }
        });
        self
    }
}

impl<E: InteractiveElement> Reached for E {}

/// For the `on_key_down` of a column of rows, each a stop of the Tab key numbered `(name, row)`: Up and Down go to the next
/// one, coming round, Home and End to the ends.
pub fn row_keys(name: &'static str) -> impl Fn(&KeyDownEvent, &mut Window, &mut App) + 'static {
    move |ev, window, cx| {
        let key = &ev.keystroke;
        let rows: Vec<FocusHandle> = ui(cx).kept.stops.iter().filter(|stop| row_of(&stop.id).is_some_and(|(n, _)| n == name)).map(|stop| stop.focus.clone()).collect();
        let Some(at) = rows.iter().position(|row| row.is_focused(window)) else { return };
        if let Some(to) = move_in(&vec![true; rows.len()], at, key.key.as_str()).filter(|_| !key.modifiers.modified()) {
            window.focus(&rows[to], cx);
            cx.stop_propagation();
        }
    }
}

// ---------------------------------------------------------------- a control that is gone

/// The number of a row's control: `("row", 3)`, and nothing for the others.
fn row_of(id: &ElementId) -> Option<(&SharedString, u64)> {
    match id {
        ElementId::NamedInteger(name, row) => Some((name, *row)),
        _ => None,
    }
}

/// The place in `now` of the control to go to when the one at `lost` in `before` left with its row: the same control of
/// the row before, else of the row after. Nothing when it is not in a row, when its row is still there, or when
/// something else took its place. Pure.
fn neighbour(before: &[(ElementId, Option<ElementId>)], lost: usize, now: &[(ElementId, Option<ElementId>)]) -> Option<usize> {
    let (id, area) = &before[lost];
    let (name, row) = row_of(id)?;
    area.as_ref()?;
    // (only what scrolls with it counts: the toast that tells the change is elsewhere)
    let place = |stop: &(ElementId, Option<ElementId>)| if stop.1 == *area { now.iter().position(|n| n == stop) } else { None };
    let (up, down) = (before[..lost].iter().rev(), &before[lost + 1..]);
    let (above, below) = (up.clone().find_map(place), down.iter().find_map(place));
    let same_row = |at: Option<usize>| at.is_some_and(|at| row_of(&now[at].0).is_some_and(|(_, r)| r == row));
    let between = above.map_or(0, |at| at + 1)..below.unwrap_or(now.len());
    if same_row(above) || same_row(below) || now.get(between).is_none_or(|new| new.iter().any(|stop| stop.1 == *area)) {
        return None;
    }
    up.chain(down).filter(|stop| row_of(&stop.0).is_some_and(|(n, _)| n == name)).find_map(place)
}

/// The place in `now` where Tab goes on after a control that is gone, or where Shift+Tab does (`back`), with what came
/// before that control. Pure.
fn onwards(left: &[ElementId], back: bool, now: &[ElementId]) -> Option<usize> {
    let last = left.iter().rev().find_map(|id| now.iter().rposition(|n| n == id));
    match (last, back) {
        (Some(at), true) => Some(at),
        (None, true) => now.len().checked_sub(1),
        (Some(at), false) if at + 1 < now.len() => Some(at + 1),
        (_, false) => (!now.is_empty()).then_some(0),
    }
}

/// The control that had the focus is not drawn any more: see the head of this file. For the window's `on_focus_lost`;
/// `page` is tracked by what holds the page, and is no stop of the Tab key.
pub fn focus_lost(page: &FocusHandle, window: &mut Window, cx: &mut App) {
    let keyboard = window.last_input_was_keyboard();
    let u = ui(cx);
    let to = if u.dialog_shown { u.dialog_stops.first().cloned() } else { u.kept.gone(page, keyboard) };
    window.focus(to.as_ref().unwrap_or(page), cx);
    // (told at the end of a draw, which does not show the new focus)
    window.defer(cx, |window, _| window.refresh());
}

/// Takes the focus from the control that has it and keeps the Tab key for itself, as a code editor does: `page` holds
/// it, and Tab goes on to the control that follows.
pub fn leave(page: &FocusHandle, window: &mut Window, cx: &mut App) {
    let kept = &mut ui(cx).kept;
    let Some(at) = kept.at.take() else { return };
    let before = kept.stops.iter().take_while(|stop| stop.id != at.id).map(|stop| stop.id.clone()).collect();
    kept.left = Some(Left { page: page.clone(), id: at.id, there: true, before });
    window.focus(page, cx);
}

impl Kept {
    /// The control the keyboard starts from in the panel of the button `opener`, while that panel is open.
    fn start_in(&self, opener: &ElementId) -> Option<FocusHandle> {
        let mut inside = self.stops.iter().filter_map(|stop| stop.panel.as_ref().filter(|panel| panel.0 == *opener).map(|panel| (panel.1, &stop.focus)));
        let first = inside.clone().next()?;
        Some(inside.find(|stop| stop.0).unwrap_or(first).1.clone())
    }

    /// The same when the panel has just opened, and its button has the focus, or had it and left the screen meanwhile.
    fn opened(&self, opener: &ElementId, window: &Window) -> Option<FocusHandle> {
        let new = self.before.iter().all(|stop| stop.panel.as_ref().is_none_or(|panel| panel.0 != *opener));
        let left = self.left.as_ref().filter(|left| left.page.is_focused(window)).map(|left| &left.id);
        let from = self.at.as_ref().map(|at| &at.id).or(left);
        if new && from == Some(opener) { self.start_in(opener) } else { None }
    }

    /// Where the focus of the control that is gone goes; when nowhere, what came before it is kept for the Tab key.
    /// (After a click it goes nowhere: another control would take the Enter key without a ring that says so.)
    fn gone(&mut self, page: &FocusHandle, keyboard: bool) -> Option<FocusHandle> {
        let ids = |stops: &[Stop]| stops.iter().map(|stop| (stop.id.clone(), stop.area.clone())).collect::<Vec<_>>();
        let (at, before) = (self.at.take()?, ids(&self.before));
        if let Some((opener, _)) = at.panel.filter(|_| keyboard) {
            let button = || self.stops.iter().find(|stop| stop.id == opener).map(|stop| stop.focus.clone());
            if let Some(to) = self.start_in(&opener).or_else(button) {
                return Some(to);
            }
        }
        let at = (at.id, at.area);
        let lost = before.iter().position(|stop| *stop == at)?;
        if let Some(next) = neighbour(&before, lost, &ids(&self.stops)).filter(|_| keyboard) {
            return self.stops.get(next).map(|stop| stop.focus.clone());
        }
        self.left = Some(Left { page: page.clone(), id: at.0, there: false, before: before.into_iter().take(lost).map(|(id, _)| id).collect() });
        None
    }

    /// The control Tab goes to, or Shift+Tab (`back`), while the page holds the focus of one that is gone or was left.
    pub(super) fn tab(&mut self, back: bool, window: &Window) -> Option<FocusHandle> {
        let left = self.left.take().filter(|left| left.page.is_focused(window))?;
        let stops: Vec<&Stop> = self.stops.iter().filter(|stop| !left.there || stop.id != left.id).collect();
        let now: Vec<ElementId> = stops.iter().map(|stop| stop.id.clone()).collect();
        onwards(&left.before, back, &now).map(|at| stops[at].focus.clone())
    }

    pub(super) fn begin_frame(&mut self) {
        self.before = std::mem::take(&mut self.stops);
    }

    /// Forgets the control that no longer has the focus, but for the one a dialog gives it back to.
    pub(super) fn end_frame(&mut self, dialog: bool, window: &Window) {
        if !dialog && self.at.as_ref().is_some_and(|at| !at.focus.is_focused(window)) {
            self.at = None;
        }
    }
}

#[cfg(test)]
mod tests {
    // (named, not `super::*`: GPUI's glob brings a `test` macro of its own, which would take the place of `#[test]`)
    use super::{ElementId, neighbour, nudge, onwards};

    /// Controls as `name` or `name:row`, all in one area but for those that start with `!`.
    fn stops(all: &str) -> Vec<(ElementId, Option<ElementId>)> {
        all.split_whitespace()
            .map(|stop| {
                let (stop, area) = stop.strip_prefix('!').map_or((stop, Some("list".into())), |stop| (stop, None));
                let id = match stop.split_once(':') {
                    Some((name, row)) => ElementId::NamedInteger(name.to_string().into(), row.parse().unwrap()),
                    None => ElementId::Name(stop.to_string().into()),
                };
                (id, area)
            })
            .collect()
    }

    /// Where the focus of `lost` goes when `before` becomes `now`.
    fn after(before: &str, lost: &str, now: &str) -> Option<String> {
        let (before, now, lost) = (stops(before), stops(now), stops(lost).remove(0));
        let at = before.iter().position(|stop| *stop == lost).unwrap();
        neighbour(&before, at, &now).map(|to| now[to].0.to_string())
    }

    /// Where Tab, then Shift+Tab, go once `lost` is gone.
    fn tab(before: &str, lost: &str, now: &str) -> (String, String) {
        let ids = |all: &str| stops(all).into_iter().map(|stop| stop.0).collect::<Vec<_>>();
        let (before, now, lost) = (ids(before), ids(now), ids(lost).remove(0));
        let left = &before[..before.iter().position(|id| *id == lost).unwrap()];
        let to = |back| now[onwards(left, back, &now).unwrap()].to_string();
        (to(false), to(true))
    }

    #[test]
    fn a_control_out_of_view_moves_in_with_some_room() {
        let view = (100., 500.);
        assert_eq!(nudge(view, (200., 232.)), 0.);
        assert_eq!(nudge(view, (520., 552.)), -68.);
        assert_eq!(nudge(view, (40., 72.)), 76.);
        assert_eq!(nudge(view, (90., 700.)), 10., "longer than the view: its start shows");
        assert_eq!(nudge(view, (300., 900.)), -200., "and no further than its start");
    }

    #[test]
    fn a_row_that_left_gives_the_focus_to_the_one_next_to_it() {
        assert_eq!(after("new row:0 row:1 row:2 foot", "row:2", "new row:0 row:1 foot").as_deref(), Some("row-1"));
        assert_eq!(after("open:0 remove:0 open:1 remove:1", "remove:1", "open:0 remove:0").as_deref(), Some("remove-0"));
        assert_eq!(after("row:4 row:7 foot", "row:4", "row:7 foot").as_deref(), Some("row-7"), "none before it: the one after");
        assert_eq!(after("row:0 row:1", "row:1", "row:0 !undo:9").as_deref(), Some("row-0"), "a toast tells it");
        assert_eq!(after("new row:0 foot", "row:0", "new foot"), None, "it was the only one");
    }

    #[test]
    fn a_control_that_changes_in_its_row_gives_the_focus_to_no_other_row() {
        let rows = "toggle:0 remove:0 toggle:1 remove:1";
        assert_eq!(after(rows, "remove:1", "toggle:0 remove:0 keep:1 confirm:1"), None, "a question took its place");
        assert_eq!(after(rows, "remove:1", "toggle:0 remove:0 toggle:1"), None, "the rest of its row is there");
        assert_eq!(after(rows, "remove:1", "wait"), None, "the list is being read again");
        assert_eq!(after("save cancel", "save", "cancel"), None, "it is not in a row");
        assert_eq!(after("!undo:3 !undo:5", "!undo:3", "!undo:5"), None, "its place is not known");
    }

    #[test]
    fn tab_goes_on_from_the_place_of_a_control_that_is_gone() {
        let go = |to: &str, back: &str| (to.to_string(), back.to_string());
        assert_eq!(tab("menu find go list", "go", "menu find list"), go("list", "find"));
        assert_eq!(tab("menu toggle:1 remove:1 foot", "remove:1", "menu keep:1 confirm:1 foot"), go("keep-1", "menu"));
        assert_eq!(tab("menu find go", "go", "menu find"), go("menu", "find"), "it was the last one: round to the first");
        assert_eq!(tab("menu find go", "go", "back title"), go("back", "title"), "nothing that was before it is left");
    }
}
