//! Toasts: notifications that go away by themselves. [`toast`] shows one at the foot of the window, on glass, with
//! its tone's icon, an optional action and a close button; it leaves after the time the look gives
//! (`theme::Appearance::toast_life`; none: once closed), and waits while the pointer rests on it. An error stays until
//! it is closed. So does what two lines do not hold: they end with "…", and a click opens the toast whole, with a
//! button that copies it. Four show at once: beyond, the oldest that goes by itself leaves, and one that stays waits
//! for a place. They stand in the bottom right corner, above the bars that a page keeps at its foot ([`toasts_above`]):
//! the button that sends a message stays in reach. A toast never takes the focus; the stack is a polite live region, so
//! assistive technology reads each one as it comes. Put [`toast_layer`] once at the window's root.

use std::rc::Rc;
use std::time::{Duration, Instant};

use gpui_kit::assets::IconName as L;
use gpui_kit::component::scroll::Scrollbar;
use gpui_kit::component::{Icon, h_flex, v_flex};
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::*;

use super::button::{ButtonKind, button_of, icon_button};
use super::common::{MenuRun, breakable, whole};
use super::tone::Tone;
use crate::i18n::tr;
use crate::theme::{self, Glass, Palette};

/// The most toasts shown at once.
const MOST: usize = 4;
/// The width of a toast, and of one that is open.
const WIDTH: f32 = 360.;
const OPEN_WIDTH: f32 = 680.;
/// Between the stack and the edges of the window, and between it and a bar it stands above.
const MARGIN: Pixels = px(16.);
const GAP: Pixels = px(8.);
/// The least time a toast with something to press stays.
const ACTION_LIFE: Duration = Duration::from_secs(10);
/// The most characters measured of what two lines show: more than they can hold.
const GLIMPSE: usize = 400;
/// The most lines of an open toast drawn at once; beyond, only those in sight are.
const DRAWN_LINES: usize = 20;

/// How long a toast stays, out of the time `chosen` for them all; an error stays until it is closed (`None`). Pure.
fn life(tone: Tone, action: bool, chosen: Option<Duration>) -> Option<Duration> {
    match (tone, action) {
        (Tone::Danger, _) => None,
        (_, true) => chosen.map(|chosen| chosen.max(ACTION_LIFE)),
        (_, false) => chosen,
    }
}

/// A toast on screen, or one that waits for a place.
#[derive(Clone)]
pub struct Toast {
    id: u64,
    tone: Tone,
    title: SharedString,
    text: Option<SharedString>,
    /// All it says, as it is copied and read aloud.
    message: SharedString,
    action: Option<(SharedString, MenuRun)>,
    /// Whether two lines do not hold it: found once it is drawn (see [`two_lines`]).
    cut: bool,
    /// Its lines, while it is open.
    open: Option<Lines>,
    /// Whether it was copied since it is open.
    copied: bool,
    /// Whether it stays until it is closed.
    stays: bool,
    /// The time it has left, as of `since` (None while the pointer holds it).
    left: Duration,
    since: Option<Instant>,
}

impl Toast {
    /// The time it has left at `now`. Pure.
    fn left_at(&self, now: Instant) -> Duration {
        match self.since {
            Some(since) => self.left.saturating_sub(now.saturating_duration_since(since)),
            None => self.left,
        }
    }

    /// Whether its time is up at `now`. Pure.
    fn is_over(&self, now: Instant) -> bool {
        !self.stays && self.left_at(now).is_zero()
    }

    /// The pointer rests on it (the clock stops) or leaves it (the clock runs again). Pure.
    fn hold(&mut self, held: bool, now: Instant) {
        if held && self.since.is_some() {
            self.left = self.left_at(now);
            self.since = None;
        } else if !held && self.since.is_none() {
            self.since = Some(now);
        }
    }
}

/// The lines of an open toast: those of its title, then those of its text.
#[derive(Clone)]
struct Lines {
    all: Rc<[SharedString]>,
    of_title: usize,
    /// Where a long list, and a short one, are scrolled to.
    list: ListState,
    scroll: ScrollHandle,
}

impl Lines {
    fn of(title: &str, text: Option<&str>) -> Self {
        let line = |line: &str| SharedString::from(line.to_string());
        let mut all: Vec<SharedString> = title.lines().map(line).collect();
        let of_title = all.len();
        all.extend(text.unwrap_or_default().lines().map(line));
        let list = ListState::new(all.len(), ListAlignment::Top, px(200.)).with_uniform_item_height(px(line_height(&all)));
        Self { list, scroll: ScrollHandle::new(), of_title, all: all.into() }
    }
}

/// About how tall one of `lines` is, for the scrollbar to be right before they are all drawn: some 80 characters to a
/// row of 16 px. Pure.
fn line_height(lines: &[SharedString]) -> f32 {
    let rows: usize = lines.iter().map(|line| line.chars().count().div_ceil(80).max(1)).sum();
    4. + 16. * rows as f32 / lines.len().max(1) as f32
}

/// The toasts, the oldest first, the last one's number, whether their clock runs, and where they stand.
#[derive(Default)]
struct Toasts {
    all: Vec<Toast>,
    last: u64,
    clock: bool,
    foot: Foot,
}

/// What stands at the foot of the window.
#[derive(Default)]
struct Foot {
    /// In the frame being drawn: the bars, with the stacks already placed above them, and how far up these reach.
    bars: Vec<Bounds<Pixels>>,
    reach: Pixels,
    /// In the last frame: the room under the toasts, and how far up they reached.
    under: Pixels,
    reached: Pixels,
}

impl Global for Toasts {}

fn toasts(cx: &mut App) -> &mut Toasts {
    cx.default_global::<Toasts>()
}

/// Shows a toast: a title, an optional text, and an optional action (its label and what it does). The same error twice
/// is one toast.
pub fn toast(tone: Tone, title: impl Into<SharedString>, text: Option<SharedString>, action: Option<(SharedString, MenuRun)>, window: &mut Window, cx: &mut App) {
    let life = life(tone, action.is_some(), theme::appearance(cx).toast_life);
    let (title, text) = title_and_text(title.into(), text);
    let message: SharedString = whole(&title, text.as_deref()).into();
    let t = toasts(cx);
    if tone == Tone::Danger
        && let Some(known) = t.all.iter().position(|t| t.tone == tone && t.message == message)
    {
        come_forward(&mut t.all, known);
        window.refresh();
        return;
    }
    t.last += 1;
    let id = t.last;
    t.all.push(Toast {
        id,
        tone,
        title,
        text,
        message,
        action,
        cut: false,
        open: None,
        copied: false,
        stays: life.is_none(),
        left: life.unwrap_or_default(),
        since: Some(Instant::now()),
    });
    make_room(&mut t.all);
    if !t.clock && life.is_some() {
        t.clock = true;
        // a clock that takes the toasts whose time is up away, and stops with the last of them
        window
            .spawn(cx, async move |cx| {
                loop {
                    cx.background_executor().timer(Duration::from_millis(200)).await;
                    let more = cx
                        .update(|window, cx| {
                            let now = Instant::now();
                            let t = toasts(cx);
                            let before = t.all.len();
                            t.all.retain(|t| !t.is_over(now));
                            let more = t.all.iter().any(|t| !t.stays);
                            t.clock = more;
                            if t.all.len() != before {
                                window.refresh();
                            }
                            more
                        })
                        .unwrap_or(false);
                    if !more {
                        break;
                    }
                }
            })
            .detach();
    }
    window.refresh();
}

/// A title of several lines keeps the first; the others are its text, unless it came with one. Pure.
fn title_and_text(title: SharedString, text: Option<SharedString>) -> (SharedString, Option<SharedString>) {
    match title.trim().split_once('\n') {
        Some((first, others)) if text.is_none() => {
            let others = others.trim_start_matches(['\r', '\n']);
            (first.trim_end().to_string().into(), Some(others.to_string().into()))
        }
        _ => (title, text),
    }
}

/// Past [`MOST`] toasts, the oldest leaves for the last one, unless it stays until it is closed: it then waits, and
/// shows again once there is a place (see [`in_sight`]). Pure.
fn make_room(all: &mut Vec<Toast>) {
    if all.len() > MOST
        && let Some(oldest) = all[..all.len() - 1].iter().position(|t| !t.stays)
    {
        all.remove(oldest);
    }
}

/// The toasts that show: the last ones. Pure.
fn in_sight(all: &[Toast]) -> &[Toast] {
    &all[all.len().saturating_sub(MOST)..]
}

/// Shows the toast at `at` as if it had just come, when it waits for a place. Pure.
fn come_forward(all: &mut Vec<Toast>, at: usize) {
    if at + MOST < all.len() {
        let known = all.remove(at);
        all.push(known);
        make_room(all);
    }
}

fn close(id: u64, window: &mut Window, cx: &mut App) {
    toasts(cx).all.retain(|t| t.id != id);
    window.refresh();
}

/// Opens the toast `id` (the others close up, for want of room), or closes it up.
fn turn(id: u64, window: &mut Window, cx: &mut App) {
    unfold(&mut toasts(cx).all, id);
    window.refresh();
}

/// See [`turn`]. Pure.
fn unfold(all: &mut [Toast], id: u64) {
    for t in all {
        let opens = t.id == id && t.cut && t.open.is_none();
        t.open = opens.then(|| Lines::of(&t.title, t.text.as_deref()));
        t.copied = false;
    }
}

/// Puts what a toast says on the clipboard, and says so on its button.
fn copy(id: u64, window: &mut Window, cx: &mut App) {
    if let Some(t) = toasts(cx).all.iter_mut().find(|t| t.id == id) {
        t.copied = true;
        let message = t.message.to_string();
        cx.write_to_clipboard(ClipboardItem::new_string(message));
        window.refresh();
    }
}

/// Notes that two lines do not hold the toast `id`: a click opens it, and it stays until it is closed.
fn cut_short(id: u64, window: &mut Window, cx: &mut App) {
    if let Some(t) = toasts(cx).all.iter_mut().find(|t| t.id == id && !t.cut) {
        (t.cut, t.stays) = (true, true);
        // (this frame is being drawn: the next one shows it)
        window.defer(cx, |window, _| window.refresh());
    }
}

/// What is measured of `said` for its two lines to be drawn, whatever its length. Pure.
fn glimpse(said: &str) -> &str {
    said.char_indices().nth(GLIMPSE).map_or(said, |(end, _)| &said[..end])
}

/// `said` in `line`, on two lines at the most. What they do not hold is found from what was drawn, so whatever the
/// font, its size and the room (see [`cut_short`]).
fn two_lines(id: u64, line: Div, said: &str) -> Div {
    let seen = glimpse(said);
    let (drawn, more) = (breakable(seen), seen.len() < said.len());
    let text = StyledText::new(drawn.clone());
    let layout = text.layout().clone();
    let probe = canvas(
        move |_, window, cx| {
            if more || layout.text() != *drawn {
                cut_short(id, window, cx);
            }
        },
        |_, _, _, _| {},
    );
    // (in a column a text has a layout of its own, which the probe reads; in a block it is part of a paragraph)
    line.relative().flex().flex_col().line_clamp(2).text_ellipsis().child(text).child(probe.absolute().size_0())
}

/// The lines of an open toast, at most `height` tall.
fn all_lines(id: u64, lines: &Lines, p: &Palette, height: Pixels) -> AnyElement {
    let (of_title, quiet) = (lines.of_title, p.text_secondary);
    let line = move |at: usize, said: &SharedString| {
        // (a line with nothing on it keeps its height)
        let said = if said.is_empty() { " ".into() } else { breakable(said) };
        let line = div().w_full().pr_3().pb_1().child(said);
        if at < of_title { line.text_sm().font_weight(FontWeight::MEDIUM) } else { line.text_xs().text_color(quiet) }
    };
    let frame = div().relative().w_full().min_w_0();
    if lines.all.len() > DRAWN_LINES {
        let all = lines.all.clone();
        let rows = list(lines.list.clone(), move |at, _, _| line(at, &all[at]).into_any_element()).size_full();
        return frame.h(height).child(rows).child(Scrollbar::vertical(&lines.list).id(("toast-lines-bar", id as usize))).into_any_element();
    }
    let rows = v_flex().id(("toast-lines", id as usize)).w_full().max_h(height).overflow_y_scroll().track_scroll(&lines.scroll);
    frame
        .child(rows.children(lines.all.iter().enumerate().map(|(at, said)| line(at, said))))
        .child(Scrollbar::vertical(&lines.scroll).id(("toast-lines-bar", id as usize)))
        .into_any_element()
}

/// For a bar at the foot of a page, among its children: the toasts stand above the bar, never over its buttons.
pub fn toasts_above() -> impl IntoElement {
    canvas(|bounds, _, cx| toasts(cx).foot.bars.push(bounds), |_, _, _, _| {}).absolute().inset_0()
}

/// How far up from the foot of the window the toasts reach, 0 without any: the room a page leaves them under a native
/// view, which would hide them.
pub fn toasts_reach(cx: &mut App) -> Pixels {
    toasts(cx).foot.reached
}

/// Where the foot of a stack `width` wide goes in the right corner of `room`: above the `bars` that stand there. Pure.
fn floor(width: Pixels, room: Bounds<Pixels>, bars: &[Bounds<Pixels>]) -> Pixels {
    let right = room.right() - MARGIN;
    let there = bars.iter().filter(|bar| bar.left() < right && bar.right() > right - width);
    there.map(|bar| bar.top() - GAP).fold(room.bottom() - MARGIN, Pixels::min)
}

/// Lays `stack` out in the right corner of `room`, above what stands there already.
fn stand(mut stack: AnyElement, room: Bounds<Pixels>, window: &mut Window, cx: &mut App) -> AnyElement {
    let space = size(AvailableSpace::Definite(room.size.width - MARGIN * 2.), AvailableSpace::MaxContent);
    let taken = stack.layout_as_root(space, window, cx);
    let foot = &mut toasts(cx).foot;
    let bottom = floor(taken.width, room, &foot.bars);
    let at = point(room.right() - MARGIN - taken.width, (bottom - taken.height).max(room.top()));
    if taken.height > px(0.) {
        foot.bars.push(Bounds::new(at, taken));
        foot.reach = foot.reach.max(room.bottom() - at.y);
    }
    stack.prepaint_at(at, window, cx);
    stack
}

/// Another stack for the corner of the toasts, a layer of the window's root too: they stand above it.
pub fn in_the_corner(stack: impl IntoElement) -> AnyElement {
    let stack = stack.into_any_element();
    canvas(move |room, window, cx| stand(stack, room, window, cx), |_, mut stack, window, cx| stack.paint(window, cx))
        .absolute()
        .inset_0()
        .into_any_element()
}

/// The toasts that show, stacked at the foot of the window, over the page (and the dialog).
pub fn toast_layer(p: &Palette, window: &Window, cx: &mut App) -> AnyElement {
    let shown = in_sight(&toasts(cx).all).to_vec();
    let room = window.viewport_size();
    // (the bars of this frame come as they are laid out, which is before the toasts are)
    let foot = &mut toasts(cx).foot;
    foot.bars.clear();
    foot.reach = px(0.);
    // (each of the others takes some 100 px at the most, and so does what is round the lines of the open one)
    let tall = (room.height - foot.under - px(100. * shown.len() as f32)).max(px(96.)).min(px(420.));
    let cards = shown.into_iter().map(|t| {
        let id = t.id;
        let (tint, open) = (t.tone.color(p), t.open.is_some());
        let action = t.action.map(|(label, run)| {
            button_of(("toast-action", id as usize), p, ButtonKind::Subtle, None, label, move |window, cx| {
                run(window, cx);
                close(id, window, cx);
            })
        });
        // (under a text, which needs the whole width; beside a title alone)
        let (under, beside) = if open || t.text.is_some() { (action, None) } else { (None, action) };
        let foot = if open {
            let (icon, label) = if t.copied { (L::Check, tr("Copied")) } else { (L::Copy, tr("Copy")) };
            let copies = button_of(("toast-copy", id as usize), p, ButtonKind::Standard, Some(icon), label, move |window, cx| copy(id, window, cx));
            Some(h_flex().pt_2().gap_2().child(copies).children(under))
        } else {
            // (its label starts where the text does)
            under.map(|action| h_flex().pt_1().ml(px(-12.)).child(action))
        };
        let said = match &t.open {
            Some(lines) => all_lines(id, lines, p, tall),
            None => v_flex()
                .child(two_lines(id, div().text_sm().font_weight(FontWeight::MEDIUM), &t.title))
                .children(t.text.as_ref().map(|text| two_lines(id, div().text_xs().text_color(p.text_secondary), text)))
                .into_any_element(),
        };
        let said = div()
            .id(("toast-said", id as usize))
            .role(Role::Label)
            .aria_label(t.message.clone())
            .w_full()
            .min_w_0()
            .child(said)
            .when(t.cut && !open, |said| said.cursor_pointer().on_click(move |_, window, cx| turn(id, window, cx)));
        let more = t.cut.then(|| {
            let (icon, tip) = if open { (L::ChevronUp, tr("Show less")) } else { (L::ChevronDown, tr("Show all")) };
            icon_button(("toast-more", id as usize), p, icon, tip, move |window, cx| turn(id, window, cx))
        });
        theme::glass(h_flex(), p, Glass::Menu)
            .id(("toast", id as usize))
            .occlude()
            .w(px(if open { OPEN_WIDTH } else { WIDTH }).min(room.width - px(32.)))
            .pl_4()
            .pr_2()
            .py_2()
            .gap_3()
            // (a page full of text would show through the lines)
            .map(|card| if open { card.items_start().bg(p.window_opaque.opacity(0.94)) } else { card.items_center() })
            .rounded(theme::radius())
            .rounded_smoothing(theme::smoothing())
            .text_color(p.text)
            .on_hover(move |held, _, cx| {
                if let Some(t) = toasts(cx).all.iter_mut().find(|t| t.id == id) {
                    t.hold(*held, Instant::now());
                }
            })
            .child(Icon::new(t.tone.icon()).size(px(16.)).when(open, |icon| icon.mt(px(5.))).flex_shrink_0().text_color(tint))
            .child(v_flex().flex_1().min_w_0().py_1().child(said).children(foot))
            .children(beside)
            .children(more)
            .child(icon_button(("toast-close", id as usize), p, L::X, tr("Close"), move |window, cx| close(id, window, cx)))
    });
    let stack = v_flex().id("toasts").role(Role::Status).aria_live(accesskit::Live::Polite).gap_2().items_end().children(cards);
    let layer = canvas(
        move |room, window, cx| {
            let foot = &mut toasts(cx).foot;
            foot.under = room.bottom() - floor(px(OPEN_WIDTH), room, &foot.bars);
            let stack = stand(stack.into_any_element(), room, window, cx);
            keep_reach(window, cx);
            stack
        },
        |_, mut stack, window, cx| stack.paint(window, cx),
    );
    deferred(layer.absolute().inset_0()).priority(4).into_any_element()
}

/// Keeps how far up the toasts reach, once all are placed. A page that leaves them that room is drawn again when it
/// changes (by more than a rounding, or two frames could go on correcting each other).
fn keep_reach(window: &mut Window, cx: &mut App) {
    let foot = &mut toasts(cx).foot;
    if (foot.reach - foot.reached).abs() > px(0.5) {
        foot.reached = foot.reach;
        // (this frame is being drawn: the next one shows it)
        window.defer(cx, |window, _| window.refresh());
    }
}

#[cfg(test)]
mod tests {
    use std::time::{Duration, Instant};

    use gpui_kit::{Bounds, point, px, size};

    use super::{ACTION_LIFE, GLIMPSE, Lines, Toast, Tone, come_forward, floor, glimpse, in_sight, life, line_height, make_room, title_and_text, unfold};

    fn info(id: u64) -> Toast {
        Toast {
            id,
            tone: Tone::Info,
            title: "x".into(),
            text: None,
            message: "x".into(),
            action: None,
            cut: false,
            open: None,
            copied: false,
            stays: false,
            left: Duration::from_secs(5),
            since: Some(Instant::now()),
        }
    }

    fn error(id: u64) -> Toast {
        Toast { tone: Tone::Danger, stays: true, left: Duration::ZERO, ..info(id) }
    }

    fn ids(toasts: &[Toast]) -> Vec<u64> {
        toasts.iter().map(|t| t.id).collect()
    }

    /// The toasts once each of `coming` came after the others.
    fn after(coming: impl IntoIterator<Item = Toast>) -> Vec<Toast> {
        let mut all = Vec::new();
        for toast in coming {
            all.push(toast);
            make_room(&mut all);
        }
        all
    }

    #[test]
    fn a_toast_waits_while_the_pointer_holds_it() {
        let start = Instant::now();
        let mut t = Toast { since: Some(start), ..info(1) };
        assert_eq!(t.left_at(start + Duration::from_secs(2)), Duration::from_secs(3));
        t.hold(true, start + Duration::from_secs(2));
        assert_eq!(t.left_at(start + Duration::from_secs(60)), Duration::from_secs(3), "held, the clock stops");
        t.hold(false, start + Duration::from_secs(60));
        assert_eq!(t.left_at(start + Duration::from_secs(62)), Duration::from_secs(1));
        assert!(t.left_at(start + Duration::from_secs(70)).is_zero());
    }

    #[test]
    fn a_toast_stays_the_time_chosen_and_an_error_until_it_is_closed() {
        let chosen = Some(Duration::from_secs(3));
        assert_eq!(life(Tone::Success, false, chosen), chosen);
        assert_eq!(life(Tone::Success, true, chosen), Some(ACTION_LIFE), "it takes a moment to press its action");
        assert_eq!(life(Tone::Success, true, Some(Duration::from_secs(30))), Some(Duration::from_secs(30)));
        assert_eq!((life(Tone::Warning, false, None), life(Tone::Success, true, None)), (None, None));
        assert_eq!(life(Tone::Danger, false, chosen), None);
        assert!(!error(1).is_over(Instant::now() + Duration::from_secs(3600)));
    }

    #[test]
    fn a_toast_that_stays_waits_for_a_place_and_the_others_leave() {
        let all = after((1..=6).map(|id| if id == 1 { error(id) } else { info(id) }));
        assert_eq!(ids(&all), [1, 4, 5, 6], "the oldest of those that go by themselves leaves");
        let mut all = after((1..=6).map(error));
        assert_eq!(ids(in_sight(&all)), [3, 4, 5, 6]);
        all.retain(|t| t.id != 5);
        assert_eq!(ids(in_sight(&all)), [2, 3, 4, 6], "one closed, one comes back");
    }

    #[test]
    fn the_same_error_shows_once_and_one_that_waited_comes_forward() {
        let mut all = after((1..=6).map(error));
        come_forward(&mut all, 3);
        assert_eq!(ids(&all), [1, 2, 3, 4, 5, 6], "it already shows");
        come_forward(&mut all, 0);
        assert_eq!(ids(in_sight(&all)), [4, 5, 6, 1]);
        assert_eq!(all.len(), 6, "none is lost");
    }

    #[test]
    fn one_toast_is_open_at_a_time() {
        let cut = |id| Toast { cut: true, stays: true, ..info(id) };
        let mut all = [cut(1), cut(2), info(3)];
        let open = |all: &[Toast]| all.iter().filter(|t| t.open.is_some()).map(|t| t.id).collect::<Vec<_>>();
        unfold(&mut all, 1);
        unfold(&mut all, 2);
        assert_eq!(open(&all), [2]);
        unfold(&mut all, 2);
        assert!(open(&all).is_empty());
        unfold(&mut all, 3);
        assert!(open(&all).is_empty(), "it shows whole already");
    }

    #[test]
    fn a_title_of_several_lines_makes_its_own_text() {
        let (title, text) = title_and_text("The push failed\r\n\r\n  remote: no\nerror: refused\n".into(), None);
        assert_eq!((title.as_ref(), text.as_deref()), ("The push failed", Some("  remote: no\nerror: refused")));
        let given = title_and_text("Two\nlines".into(), Some("its text".into()));
        assert_eq!(given, ("Two\nlines".into(), Some("its text".into())));
        assert_eq!(title_and_text("One line".into(), None), ("One line".into(), None));
    }

    #[test]
    fn the_toasts_stand_above_the_bars_of_their_corner() {
        let room = Bounds::new(point(px(0.), px(0.)), size(px(1240.), px(800.)));
        let bar = |left: f32, width: f32, top: f32| Bounds::new(point(px(left), px(top)), size(px(width), px(48.)));
        // (360 px wide, they go from 864 to 1224)
        let foot = |bars: &[Bounds<_>]| floor(px(360.), room, bars);
        assert_eq!(foot(&[]), px(784.));
        assert_eq!(foot(&[bar(560., 600., 736.)]), px(728.));
        assert_eq!(foot(&[bar(200., 600., 736.)]), px(784.), "a bar beside them is not in their way");
        assert_eq!(foot(&[bar(560., 600., 736.), bar(500., 700., 650.)]), px(642.), "the higher of two");
    }

    #[test]
    fn an_open_toast_shows_every_line() {
        let lines = Lines::of("The push failed", Some("remote: no\n\nerror: refused"));
        assert_eq!((lines.of_title, lines.all.len()), (1, 4));
        assert_eq!(line_height(&["x".repeat(200).into(), "short".into()]), 36., "two rows on average");
        // what is measured of a long text is cut between two characters
        assert_eq!(glimpse(&"é".repeat(GLIMPSE + 1)).chars().count(), GLIMPSE);
        assert_eq!(glimpse("short"), "short");
    }
}
