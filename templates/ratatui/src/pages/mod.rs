//! The pages. Each one lays itself out as a [`Doc`], a column of items as wide as the content area, each with its
//! height and, for a control, its number in the page's Tab order. The shell draws the whole column off screen and
//! shows the rows that fit, so that every page scrolls when it is longer than the area.
//!
//! To add a page: a variant of `Page` in `src/app.rs` (with its title), a module here with a `doc` function (and
//! `on_key` and `on_click` when it has controls), and its lines in [`doc`], [`controls`], [`on_key`] and [`on_click`].

pub mod about;
// @bodyshell:if agents
pub mod agent;
// @bodyshell:end
pub mod appearance;
// @bodyshell:if gallery
pub mod components;
// @bodyshell:end
pub mod home;

use ratatui::buffer::Buffer;
use ratatui::crossterm::event::KeyEvent;
use ratatui::layout::Rect;
use ratatui::style::Style;
use ratatui::text::{Line, Span};
use ratatui::widgets::{Paragraph, Widget};

use crate::app::{App, Page};
use crate::i18n::tr;
use crate::text::{pad, width, wrap};
use crate::theme::Theme;

/// What kind of control has the focus: it says which keys the status bar shows and whether ↑ ↓ stay in it.
// @bodyshell:if !gallery
// (the kinds of the components this app does not use yet stay ready: the gallery's Components page uses them all)
#[allow(dead_code)]
// @bodyshell:end
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Control {
    /// Radio buttons.
    Choice,
    /// A dropdown list.
    Select,
    Button,
    List,
    Table,
    /// A text field: it takes every printable key.
    Field,
    Check,
    Tabs,
    Progress,
    /// Something Enter starts and stops (the spinner).
    Toggle,
}

/// What draws an item, into the rectangle it is given.
pub type Draw<'a> = Box<dyn FnOnce(Rect, &mut Buffer) + 'a>;

/// One item of a page: `height` rows, drawn by `draw` into a rectangle as wide as the content.
pub struct Item<'a> {
    pub height: u16,
    /// The control it is, by its number in the page's Tab order.
    pub control: Option<usize>,
    /// Places inside the item that a click tells apart (an option, a row, a tab), each with its number.
    pub targets: Vec<(Rect, usize)>,
    pub draw: Draw<'a>,
}

/// A page laid out: its items, from top to bottom.
#[derive(Default)]
pub struct Doc<'a> {
    pub items: Vec<Item<'a>>,
}

impl<'a> Doc<'a> {
    pub fn push(&mut self, height: u16, control: Option<usize>, draw: impl FnOnce(Rect, &mut Buffer) + 'a) {
        self.items.push(Item { height, control, targets: Vec::new(), draw: Box::new(draw) });
    }

    /// Gives the last item its click targets, each moved by `origin` (where they are measured from in the item).
    pub fn targets(&mut self, origin: (u16, u16), targets: impl IntoIterator<Item = (Rect, usize)>) {
        if let Some(item) = self.items.last_mut() {
            item.targets = targets.into_iter().map(|(r, n)| (Rect { x: r.x + origin.0, y: r.y + origin.1, ..r }, n)).collect();
        }
    }

    /// Lines already cut to the width.
    pub fn lines(&mut self, lines: Vec<Line<'static>>) {
        let height = lines.len() as u16;
        self.push(height, None, move |area, buf| Paragraph::new(lines).render(area, buf));
    }

    pub fn blank(&mut self) {
        self.push(1, None, |_, _| {});
    }

    /// The page's title, in bold.
    pub fn title(&mut self, text: &str, t: &Theme) {
        self.lines(vec![Line::styled(text.to_string(), t.bold())]);
    }

    /// A paragraph wrapped to `width`, `indent` columns in.
    pub fn para(&mut self, text: &str, style: Style, width: u16, indent: u16) {
        let margin = " ".repeat(indent as usize);
        let lines = wrap(text, width.saturating_sub(indent) as usize).into_iter().map(|l| Line::styled(format!("{margin}{l}"), style)).collect();
        self.lines(lines);
    }

    /// A horizontal rule across the width.
    pub fn rule(&mut self, t: &Theme, width: u16) {
        self.lines(vec![Line::styled(t.sym.rule.repeat(width as usize), t.border(false))]);
    }

    pub fn height(&self) -> u16 {
        self.items.iter().map(|i| i.height).sum()
    }
}

/// The label column of a page of settings: 29 columns on a wide screen, else just wider than its longest label.
pub fn label_width(labels: &[&str], width: u16) -> u16 {
    if width >= 90 { 29 } else { labels.iter().map(|l| text_width(l)).max().unwrap_or(0) + 2 }
}

/// The width of a text, in columns.
pub fn text_width(s: &str) -> u16 {
    width(s) as u16
}

/// A setting: its label in the label column, its value (`value_size` columns and rows, drawn by `value`) beside it,
/// or under it when there is no room, and its hint under both in muted text. Returns where the value starts in the
/// item, to give it click targets.
#[allow(clippy::too_many_arguments)]
pub fn setting<'a>(
    doc: &mut Doc<'a>,
    t: &Theme,
    width: u16,
    label_w: u16,
    label: &str,
    focused: bool,
    control: Option<usize>,
    value_size: (u16, u16),
    hint: Option<&str>,
    value: impl FnOnce(Rect, &mut Buffer) + 'a,
) -> (u16, u16) {
    let (value_w, value_h) = value_size;
    let (vx, vy) = if label_w + value_w <= width { (label_w, 0) } else { (2, 1) };
    let rows = vy + value_h.max(1);
    let hint: Vec<String> = hint.map(|h| wrap(h, width.saturating_sub(2) as usize)).unwrap_or_default();
    let label_style = if focused { t.focus() } else { t.text() };
    let label_line = Line::from(Span::styled(pad(label, label_w as usize), label_style));
    let muted = t.muted();
    doc.push(rows + hint.len() as u16, control, move |area, buf| {
        label_line.render(Rect { height: 1, ..area }, buf);
        let v = Rect::new(area.x + vx, area.y + vy, value_w.min(area.width.saturating_sub(vx)), value_h);
        value(v, buf);
        for (i, line) in hint.into_iter().enumerate() {
            Line::styled(format!("  {line}"), muted).render(Rect::new(area.x, area.y + rows + i as u16, area.width, 1), buf);
        }
    });
    (vx, vy)
}

/// The settings file as the pages show it, the home folder written `~`.
pub fn settings_file(app: &App) -> String {
    let Some(path) = &app.settings_path else { return tr("none: the system has no configuration folder").to_string() };
    match dirs::home_dir().and_then(|home| path.strip_prefix(home).ok().map(|rest| rest.to_path_buf())) {
        Some(rest) => format!("~{}{}", std::path::MAIN_SEPARATOR, rest.display()),
        None => path.display().to_string(),
    }
}

/// The page laid out for a content area `width` columns wide.
pub fn doc<'a>(app: &'a App, t: &'a Theme, width: u16) -> Doc<'a> {
    match app.page {
        Page::Home => home::doc(t, width),
        // @bodyshell:if agents
        // (the Agent page draws itself: `agent::draw`)
        Page::Agent => Doc::default(),
        // @bodyshell:end
        // @bodyshell:if gallery
        Page::Components => components::doc(app, t, width),
        // @bodyshell:end
        Page::Appearance => appearance::doc(app, t, width),
        Page::About => about::doc(app, t, width),
    }
}

/// The controls of a page, in Tab order.
pub fn controls(page: Page) -> &'static [Control] {
    match page {
        Page::Home | Page::About => &[],
        // @bodyshell:if agents
        Page::Agent => &[],
        // @bodyshell:end
        // @bodyshell:if gallery
        Page::Components => components::CONTROLS,
        // @bodyshell:end
        Page::Appearance => appearance::CONTROLS,
    }
}

/// Gives a key to the control that has the focus; returns whether it used it.
pub fn on_key(app: &mut App, key: &KeyEvent) -> bool {
    match app.page {
        Page::Home | Page::About => false,
        // @bodyshell:if agents
        Page::Agent => agent::on_key(app, key),
        // @bodyshell:end
        // @bodyshell:if gallery
        Page::Components => components::on_key(app, key),
        // @bodyshell:end
        Page::Appearance => appearance::on_key(app, key),
    }
}

/// A click on a control, on one of its targets or elsewhere in its item. The control already has the focus.
pub fn on_click(app: &mut App, control: usize, target: Option<usize>) {
    match app.page {
        Page::Home | Page::About => {}
        // @bodyshell:if agents
        Page::Agent => {}
        // @bodyshell:end
        // @bodyshell:if gallery
        Page::Components => components::on_click(app, control, target),
        // @bodyshell:end
        Page::Appearance => appearance::on_click(app, control, target),
    }
}
