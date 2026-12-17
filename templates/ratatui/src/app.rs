//! The shell every terminal template of create-bodyshell follows (`docs/tui-shell.md` of devohmycode/bodyshell): a header, a
//! navigation pane that folds, the content area, a status bar with the keys that work where the focus is; the help,
//! the dialogs and the notifications over them; and what moves it all: keys, mouse, time and the terminal's size.

use std::path::PathBuf;
use std::time::{Duration, Instant};

use ratatui::Frame;
use ratatui::buffer::Buffer;
use ratatui::crossterm::event::{KeyCode, KeyEvent, KeyModifiers, MouseButton, MouseEvent, MouseEventKind};
use ratatui::layout::{Alignment, Constraint, Layout, Margin, Position, Rect};
use ratatui::style::Modifier;
use ratatui::text::{Line, Span};
use ratatui::widgets::{Block, Clear, Padding, Paragraph, Scrollbar, ScrollbarOrientation, ScrollbarState, StatefulWidget, Widget};

use crate::APP_NAME;
use crate::components::dialog::{Answer, Dialog};
use crate::components::toast::{Kind, Toast};
use crate::components::{is_down, is_up};
use crate::i18n::{self, Lang, tr, tr_with};
use crate::pages::{self, Control};
use crate::settings::{self, LangPref, Settings, SymbolsPref, ThemePref};
use crate::terminal::Env;
use crate::text::{pad, truncate, width, wrap};
use crate::theme::{ColorDepth, Theme};

/// Below this size the app shows only a message, and comes back as soon as there is room.
pub const MIN_WIDTH: u16 = 60;
pub const MIN_HEIGHT: u16 = 20;
/// Below this width the navigation pane folds by itself.
pub const FOLD_BELOW: u16 = 70;

/// The pages of the navigation pane, in its order (1 … 9 open them). To add one: a variant here, its title below, its
/// place in [`Page::ALL`], and its module in `src/pages/`.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Page {
    Home,
    // @bodyshell:if agents
    Agent,
    // @bodyshell:end
    // @bodyshell:if gallery
    Components,
    // @bodyshell:end
    Appearance,
    About,
}

impl Page {
    pub const ALL: &[Page] = &[
        Page::Home,
        // @bodyshell:if agents
        Page::Agent,
        // @bodyshell:end
        // @bodyshell:if gallery
        Page::Components,
        // @bodyshell:end
        Page::Appearance,
        Page::About,
    ];

    pub fn title(self) -> &'static str {
        match self {
            Page::Home => tr("Home"),
            // @bodyshell:if agents
            Page::Agent => tr("Agent"),
            // @bodyshell:end
            // @bodyshell:if gallery
            Page::Components => tr("Components"),
            // @bodyshell:end
            Page::Appearance => tr("Appearance"),
            Page::About => tr("About"),
        }
    }

    fn index(self) -> usize {
        Page::ALL.iter().position(|p| *p == self).unwrap_or(0)
    }
}

/// Where the keys go.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Focus {
    Pane,
    Content,
}

/// What a confirmation dialog does once answered.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Action {
    RestoreDefaults,
    // @bodyshell:if gallery
    DeleteDraft,
    // @bodyshell:end
}

/// An item of the page as last drawn, for the mouse.
#[derive(Clone, Debug, Default)]
struct HitItem {
    y: u16,
    height: u16,
    control: Option<usize>,
    targets: Vec<(Rect, usize)>,
}

/// Where things were last drawn, for the mouse.
#[derive(Clone, Debug, Default)]
struct Hits {
    pane: Vec<(Rect, usize)>,
    content: Rect,
    scroll: u16,
    items: Vec<HitItem>,
    dialog: [Rect; 2],
}

pub struct App {
    pub settings: Settings,
    /// Where the settings are saved; none in the tests that do not save.
    pub settings_path: Option<PathBuf>,
    pub env: Env,
    pub page: Page,
    pub focus: Focus,
    /// The row of the pane under the pointer.
    pub cursor: usize,
    /// The control of the page that has the focus while the focus is in the content.
    pub control: usize,
    /// The first row of the page in view.
    pub scroll: u16,
    /// Brings the focused control into view at the next draw.
    follow: bool,
    /// Below [`FOLD_BELOW`] columns, whether Ctrl+B unfolded the pane for now.
    narrow_pane: bool,
    /// The terminal's size at the last draw.
    size: (u16, u16),
    pub help: bool,
    actions: Option<ActionList>,
    pub dialog: Option<(Dialog, Action)>,
    pub toast: Option<Toast>,
    /// The time of the last tick: toasts, the spinner and the progress bar go by it.
    pub now: Instant,
    pub quit: bool,
    pub appearance: pages::appearance::State,
    // @bodyshell:if gallery
    pub gallery: pages::components::Gallery,
    // @bodyshell:end
    // @bodyshell:if agents
    pub agent: pages::agent::AgentPage,
    // @bodyshell:end
    hits: Hits,
}

impl App {
    pub fn new(settings: Settings, settings_path: Option<PathBuf>, env: Env) -> Self {
        let now = Instant::now();
        let app = Self {
            settings,
            settings_path,
            env,
            page: Page::Home,
            focus: Focus::Pane,
            cursor: 0,
            control: 0,
            scroll: 0,
            follow: false,
            narrow_pane: false,
            size: (80, 24),
            help: false,
            actions: None,
            dialog: None,
            toast: None,
            now,
            quit: false,
            appearance: Default::default(),
            // @bodyshell:if gallery
            gallery: pages::components::Gallery::new(),
            // @bodyshell:end
            // @bodyshell:if agents
            agent: pages::agent::AgentPage::new(now),
            // @bodyshell:end
            hits: Hits::default(),
        };
        i18n::set(app.lang());
        app
    }

    /// The language of the interface: the setting's, or the system's.
    pub fn lang(&self) -> Lang {
        match self.settings.language {
            LangPref::System => self.env.lang,
            LangPref::En => Lang::En,
            LangPref::Fr => Lang::Fr,
        }
    }

    /// Whether the dark theme is on: the setting's, or the terminal's background.
    pub fn dark(&self) -> bool {
        match self.settings.theme {
            ThemePref::System => self.env.dark,
            ThemePref::Dark => true,
            ThemePref::Light => false,
        }
    }

    /// Whether symbols are drawn in ASCII: the setting, `BODYSHELL_ASCII`, or a terminal without UTF-8.
    pub fn ascii(&self) -> bool {
        self.settings.symbols == SymbolsPref::Ascii || self.env.ascii_forced
    }

    pub fn theme(&self) -> Theme {
        Theme::new(self.dark(), self.env.depth, self.ascii())
    }

    /// Changes the settings, applies them at once and saves them when they changed.
    pub fn change(&mut self, f: impl FnOnce(&mut Settings)) {
        let before = self.settings.clone();
        f(&mut self.settings);
        if self.settings == before {
            return;
        }
        i18n::set(self.lang());
        if let Some(path) = &self.settings_path
            && let Err(e) = settings::save_to(path, &self.settings)
        {
            self.notify(tr_with("The settings could not be saved: {error}", &[("error", &e)]), Kind::Danger);
        }
    }

    /// Shows a notification, which goes away by itself.
    // @bodyshell-example toast
    pub fn notify(&mut self, text: impl Into<String>, kind: Kind) {
        self.toast = Some(Toast::new(text, kind, self.now));
    }
    // @bodyshell-example-end

    /// Opens a confirmation dialog; `action` says what its answer does.
    pub fn confirm(&mut self, dialog: Dialog, action: Action) {
        self.dialog = Some((dialog, action));
    }

    fn answer(&mut self, action: Action, answer: Answer) {
        match action {
            Action::RestoreDefaults => {
                if answer == Answer::Confirm {
                    self.change(|s| *s = s.restored());
                    if !self.toast.as_ref().is_some_and(|t| t.kind == Kind::Danger) {
                        self.notify(tr("Defaults restored"), Kind::Success);
                    }
                }
            }
            // @bodyshell:if gallery
            Action::DeleteDraft => pages::components::answered(self, answer == Answer::Confirm),
            // @bodyshell:end
        }
    }

    /// Opens a page.
    pub fn open(&mut self, page: Page) {
        if page != self.page {
            self.page = page;
            self.scroll = 0;
            self.control = 0;
            self.appearance.select.open = false;
        }
        self.cursor = page.index();
        self.follow = true;
        // @bodyshell:if agents
        // the composer has the focus when the Agent page opens
        if page == Page::Agent {
            self.focus = Focus::Content;
        }
        // @bodyshell:end
    }

    /// The controls of the page on screen, in Tab order.
    pub fn controls(&self) -> &'static [Control] {
        pages::controls(self.page)
    }

    /// Whether the control `control` of the page has the focus.
    pub fn focused(&self, control: usize) -> bool {
        self.focus == Focus::Content && self.control == control
    }

    /// Whether the navigation pane is on screen.
    pub fn pane_shown(&self) -> bool {
        if self.size.0 < FOLD_BELOW { self.narrow_pane } else { self.settings.pane }
    }

    fn toggle_pane(&mut self) {
        if self.size.0 < FOLD_BELOW {
            self.narrow_pane = !self.narrow_pane;
        } else {
            let pane = !self.settings.pane;
            self.change(|s| s.pane = pane);
        }
        if !self.pane_shown() && self.focus == Focus::Pane {
            self.focus = Focus::Content;
        }
    }

    /// Tab and Shift+Tab: from the pane to the page's controls, one after the other, and back.
    fn move_focus(&mut self, forward: bool) {
        let n = self.controls().len();
        let pane = self.pane_shown();
        match (self.focus, forward) {
            (Focus::Pane, true) => (self.focus, self.control) = (Focus::Content, 0),
            (Focus::Pane, false) => (self.focus, self.control) = (Focus::Content, n.saturating_sub(1)),
            (Focus::Content, true) if self.control + 1 < n => self.control += 1,
            (Focus::Content, false) if self.control > 0 => self.control -= 1,
            (Focus::Content, _) if pane => self.focus = Focus::Pane,
            (Focus::Content, true) => self.control = 0,
            (Focus::Content, false) => self.control = n.saturating_sub(1),
        }
        self.follow = true;
    }

    /// How long the event loop may wait for a key: less while something moves on screen.
    pub fn wait(&self) -> Duration {
        let moving = false;
        // @bodyshell:if gallery
        let moving = moving || self.gallery.moving();
        // @bodyshell:end
        // @bodyshell:if agents
        let moving = moving || self.agent.moving();
        // @bodyshell:end
        if moving { Duration::from_millis(50) } else { Duration::from_millis(250) }
    }

    /// The time goes by: toasts go away, the spinner turns, the progress bar fills.
    pub fn on_tick(&mut self, now: Instant) {
        self.now = now;
        if self.toast.as_ref().is_some_and(|t| t.expired(now)) {
            self.toast = None;
        }
        // @bodyshell:if gallery
        self.gallery.tick(now);
        // @bodyshell:end
        // @bodyshell:if agents
        pages::agent::tick(self, now);
        // @bodyshell:end
    }

    pub fn on_key(&mut self, key: KeyEvent) {
        let ctrl = key.modifiers.contains(KeyModifiers::CONTROL);
        if ctrl && key.code == KeyCode::Char('c') {
            self.quit = true;
            return;
        }
        if self.help {
            match key.code {
                KeyCode::Esc | KeyCode::Enter | KeyCode::Char('?') => self.help = false,
                KeyCode::Char('q') => self.quit = true,
                _ => {}
            }
            return;
        }
        if let Some((dialog, action)) = &mut self.dialog {
            if let Some(answer) = dialog.handle(&key) {
                let action = *action;
                self.dialog = None;
                self.answer(action, answer);
            } else if key.code == KeyCode::Char('q') {
                self.quit = true;
            }
            return;
        }
        if let Some(mut actions) = self.actions.take() {
            if actions.input(self, key) {
                self.actions = Some(actions);
            }
            return;
        }
        if ctrl && key.code == KeyCode::Char('p') {
            self.actions = Some(ActionList::new(self));
            return;
        }
        if ctrl && key.code == KeyCode::Char('b') {
            self.toggle_pane();
            return;
        }
        if self.focus == Focus::Content && pages::on_key(self, &key) {
            self.follow = true;
            return;
        }
        match key.code {
            KeyCode::Tab => self.move_focus(true),
            KeyCode::BackTab => self.move_focus(false),
            KeyCode::Esc if self.pane_shown() => self.focus = Focus::Pane,
            KeyCode::Char('?') => self.help = true,
            KeyCode::Char('q') => self.quit = true,
            KeyCode::Char(c @ '1'..='9') => {
                if let Some(page) = Page::ALL.get(c as usize - '1' as usize) {
                    self.open(*page);
                }
            }
            KeyCode::PageUp => self.scroll = self.scroll.saturating_sub(self.hits.content.height.max(2) - 1),
            KeyCode::PageDown => self.scroll = self.scroll.saturating_add(self.hits.content.height.max(2) - 1),
            _ => match self.focus {
                Focus::Pane => self.pane_key(&key),
                Focus::Content => self.content_key(&key),
            },
        }
    }

    fn pane_key(&mut self, key: &KeyEvent) {
        let last = Page::ALL.len() - 1;
        match key.code {
            _ if is_up(key) => self.cursor = self.cursor.saturating_sub(1),
            _ if is_down(key) => self.cursor = (self.cursor + 1).min(last),
            KeyCode::Home => self.cursor = 0,
            KeyCode::End => self.cursor = last,
            KeyCode::Enter | KeyCode::Char(' ') => self.open(Page::ALL[self.cursor.min(last)]),
            _ => {}
        }
    }

    /// ↑ ↓ in the content: between the controls, or through the page when it has none.
    fn content_key(&mut self, key: &KeyEvent) {
        let n = self.controls().len();
        match key.code {
            _ if is_up(key) && n > 0 => self.control = self.control.saturating_sub(1),
            _ if is_down(key) && n > 0 => self.control = (self.control + 1).min(n - 1),
            _ if is_up(key) => self.scroll = self.scroll.saturating_sub(1),
            _ if is_down(key) => self.scroll = self.scroll.saturating_add(1),
            KeyCode::Home => self.scroll = 0,
            KeyCode::End => self.scroll = u16::MAX,
            _ => return,
        }
        self.follow = n > 0;
    }

    /// Mouse: a click opens a page or presses a control, the wheel scrolls the content.
    pub fn on_mouse(&mut self, m: MouseEvent) {
        if self.actions.is_some() {
            return;
        }
        let at = Position::new(m.column, m.row);
        match m.kind {
            MouseEventKind::Down(MouseButton::Left) => self.click(at),
            MouseEventKind::ScrollUp | MouseEventKind::ScrollDown if self.hits.content.contains(at) => self.wheel(m.kind == MouseEventKind::ScrollDown),
            _ => {}
        }
    }

    /// The wheel scrolls the content, three rows at a time.
    fn wheel(&mut self, down: bool) {
        // @bodyshell:if agents
        if self.page == Page::Agent {
            self.agent.view.scroll_by(if down { 3 } else { -3 });
            return;
        }
        // @bodyshell:end
        self.scroll = if down { self.scroll.saturating_add(3) } else { self.scroll.saturating_sub(3) };
    }

    fn click(&mut self, at: Position) {
        if self.help {
            self.help = false;
            return;
        }
        if let Some((dialog, action)) = &self.dialog {
            if let Some(button) = self.hits.dialog.iter().position(|r| r.contains(at)) {
                let (answer, action) = (dialog.answer(button), *action);
                self.dialog = None;
                self.answer(action, answer);
            }
            return;
        }
        if let Some(&(_, i)) = self.hits.pane.iter().find(|(r, _)| r.contains(at)) {
            self.focus = Focus::Pane;
            self.open(Page::ALL[i]);
            return;
        }
        let c = self.hits.content;
        if !c.contains(at) {
            return;
        }
        self.focus = Focus::Content;
        // @bodyshell:if agents
        if self.page == Page::Agent {
            pages::agent::click(self, at);
            return;
        }
        // @bodyshell:end
        let (dx, y) = (at.x - c.x, at.y - c.y + self.hits.scroll);
        let hit = self.hits.items.iter().find(|i| (i.y..i.y + i.height).contains(&y)).and_then(|i| {
            let inside = Position::new(dx, y - i.y);
            i.control.map(|c| (c, i.targets.iter().find(|(r, _)| r.contains(inside)).map(|(_, n)| *n)))
        });
        if let Some((control, target)) = hit {
            if control != self.control {
                self.appearance.select.open = false;
            }
            self.control = control;
            pages::on_click(self, control, target);
        }
    }

    /// Draws the whole screen.
    pub fn render(&mut self, frame: &mut Frame) {
        let area = frame.area();
        self.size = (area.width, area.height);
        i18n::set(self.lang());
        let t = self.theme();
        let buf = frame.buffer_mut();
        Block::new().style(t.base()).render(area, buf);
        self.hits = Hits::default();
        if area.width < MIN_WIDTH || area.height < MIN_HEIGHT {
            draw_too_small(area, buf, &t);
            return;
        }
        if !self.pane_shown() && self.focus == Focus::Pane {
            self.focus = Focus::Content;
        }
        let [header, body, status] = Layout::vertical([Constraint::Length(1), Constraint::Fill(1), Constraint::Length(1)]).areas(area);
        self.draw_header(header, buf, &t);
        let content = if self.pane_shown() {
            let [pane, content] = Layout::horizontal([Constraint::Length(pane_width(area.width)), Constraint::Fill(1)]).areas(body);
            self.draw_pane(pane, buf, &t);
            content
        } else {
            body
        };
        self.draw_content(content, buf, &t);
        self.draw_status(status, buf, &t);
        if let Some(toast) = &self.toast {
            toast.render(self.hits.content, buf, &t);
        }
        if let Some((dialog, _)) = &self.dialog {
            self.hits.dialog = dialog.render(area, buf, &t);
        }
        if self.help {
            draw_help(area, buf, &t);
        } else if let Some(list) = &self.actions {
            list.draw(area, buf, &t);
        }
    }

    fn draw_header(&self, area: Rect, buf: &mut Buffer, t: &Theme) {
        let mark: String = APP_NAME.chars().next().map(|c| c.to_uppercase().collect()).unwrap_or_default();
        let left = Line::from(vec![
            Span::raw(" "),
            Span::styled(mark, t.accent().add_modifier(Modifier::BOLD)),
            Span::raw(" "),
            Span::styled(APP_NAME, t.bold()),
            Span::styled(format!("  {}  ", t.sym.chevron), t.muted()),
            Span::styled(self.page.title(), t.text()),
        ]);
        let mut state = vec![if self.dark() { tr("dark") } else { tr("light") }, self.lang().name()];
        if self.page == Page::Appearance {
            state.push(depth_name(self.env.depth));
        }
        let right = format!("{} ", state.join(&format!(" {} ", t.sym.dot)));
        let room = left.width() + width(&right) + 2 <= area.width as usize;
        left.render(area, buf);
        if room {
            Line::styled(right, t.muted()).right_aligned().render(area, buf);
        }
    }

    fn draw_pane(&mut self, area: Rect, buf: &mut Buffer, t: &Theme) {
        let focused = self.focus == Focus::Pane;
        let title = Line::from(vec![Span::styled(t.sym.border.horizontal_top, t.border(focused)), Span::styled(format!(" {} ", tr("Pages")), t.bold())]);
        let block = Block::bordered().border_set(t.sym.border).border_style(t.border(focused)).title(title).padding(Padding::top(1));
        let inner = block.inner(area);
        block.render(area, buf);
        for (i, page) in Page::ALL.iter().enumerate() {
            let y = inner.y + i as u16;
            if y >= inner.bottom() {
                break;
            }
            let current = *page == self.page;
            let mark = if current { t.sym.pointer } else { " " };
            let text = pad(&truncate(&format!(" {mark} {}", page.title()), inner.width as usize, t.sym.ellipsis), inner.width as usize);
            let style = if focused && i == self.cursor {
                t.selected(true)
            } else if current {
                t.accent().add_modifier(Modifier::BOLD)
            } else {
                t.text()
            };
            let row = Rect::new(inner.x, y, inner.width, 1);
            Line::styled(text, style).render(row, buf);
            self.hits.pane.push((row, i));
        }
    }

    /// The page, drawn whole off screen; the rows in view are copied into the content area.
    fn draw_content(&mut self, area: Rect, buf: &mut Buffer, t: &Theme) {
        let focused = self.focus == Focus::Content;
        // @bodyshell:if agents
        // the Agent page lays itself out: the conversation scrolls above the composer, pinned to the bottom
        if self.page == Page::Agent {
            let block = Block::bordered().border_set(t.sym.border).border_style(t.border(focused)).padding(Padding::horizontal(1));
            let inner = block.inner(area);
            block.render(area, buf);
            pages::agent::draw(self, inner, buf, t);
            self.hits.content = inner;
            return;
        }
        // @bodyshell:end
        let block = Block::bordered().border_set(t.sym.border).border_style(t.border(focused)).padding(Padding::new(1, 1, 1, 0));
        let inner = block.inner(area);
        block.render(area, buf);
        let (page, items) = self.lay_out(inner.width, t);
        let total = page.area.height;
        let max = total.saturating_sub(inner.height);
        if self.follow
            && focused
            && let Some(i) = items.iter().find(|i| i.control == Some(self.control))
        {
            if i.y < self.scroll {
                self.scroll = i.y;
            } else if i.y + i.height > self.scroll + inner.height {
                self.scroll = (i.y + i.height - inner.height).min(i.y);
            }
        }
        self.follow = false;
        self.scroll = self.scroll.min(max);
        for row in 0..inner.height.min(total - self.scroll) {
            for col in 0..inner.width {
                buf[(inner.x + col, inner.y + row)] = page[(col, self.scroll + row)].clone();
            }
        }
        if max > 0 {
            let mut state = ScrollbarState::new(max as usize).position(self.scroll as usize).viewport_content_length(inner.height as usize);
            let bar = Scrollbar::new(ScrollbarOrientation::VerticalRight)
                .begin_symbol(None)
                .end_symbol(None)
                .track_symbol(Some(t.sym.border.vertical_right))
                .thumb_symbol(t.sym.thumb)
                .track_style(t.border(focused))
                .thumb_style(t.border(focused));
            StatefulWidget::render(bar, area.inner(Margin { vertical: 1, horizontal: 0 }), buf, &mut state);
        }
        self.hits.content = inner;
        self.hits.scroll = self.scroll;
        self.hits.items = items;
    }

    fn lay_out(&self, width: u16, t: &Theme) -> (Buffer, Vec<HitItem>) {
        let doc = pages::doc(self, t, width);
        let mut page = Buffer::empty(Rect::new(0, 0, width, doc.height().max(1)));
        page.set_style(page.area, t.base());
        let mut items = Vec::new();
        let mut y = 0;
        for item in doc.items {
            if item.height > 0 {
                (item.draw)(Rect::new(0, y, width, item.height), &mut page);
            }
            items.push(HitItem { y, height: item.height, control: item.control, targets: item.targets });
            y += item.height;
        }
        (page, items)
    }

    fn draw_status(&self, area: Rect, buf: &mut Buffer, t: &Theme) {
        let mut hints = self.hints(t);
        let needed = |h: &[(String, &str, u8)]| 1 + h.iter().map(|(k, a, _)| width(k) + 1 + width(a)).sum::<usize>() + 2 * h.len().saturating_sub(1);
        // the least useful keys leave first when the bar is too narrow
        while needed(&hints) > area.width as usize && !hints.is_empty() {
            let (least, _) = hints.iter().enumerate().min_by_key(|(i, h)| (h.2, usize::MAX - i)).expect("not empty");
            hints.remove(least);
        }
        let mut spans = vec![Span::raw(" ")];
        for (i, (k, a, _)) in hints.into_iter().enumerate() {
            if i > 0 {
                spans.push(Span::raw("  "));
            }
            spans.push(Span::styled(k, t.text()));
            spans.push(Span::raw(" "));
            spans.push(Span::styled(a, t.muted()));
        }
        Line::from(spans).render(area, buf);
    }

    /// The keys that work where the focus is, each with what it does and how much it matters (the bar keeps the
    /// ones that matter most when it is narrow).
    fn hints(&self, t: &Theme) -> Vec<(String, &'static str, u8)> {
        let ud = || t.sym.up_down.to_string();
        let lr = || t.sym.left_right.to_string();
        let enter = || tr("Enter").to_string();
        let esc = || tr("Esc").to_string();
        if self.help {
            return vec![(esc(), tr("close"), 9)];
        }
        if self.dialog.is_some() {
            return vec![(lr(), tr("choose"), 7), (enter(), tr("confirm"), 8), (esc(), tr("cancel"), 9)];
        }
        // @bodyshell:if agents
        if self.page == Page::Agent && self.focus == Focus::Content {
            return pages::agent::hints(self, t);
        }
        // @bodyshell:end
        let control = if self.focus == Focus::Content { self.controls().get(self.control).copied() } else { None };
        let mut h = match (self.focus, control) {
            (Focus::Pane, _) => vec![(ud(), tr("move"), 7), (enter(), tr("open"), 7)],
            (Focus::Content, None) => vec![(ud(), tr("scroll"), 7)],
            (Focus::Content, Some(kind)) => match kind {
                Control::Choice => vec![(ud(), tr("move"), 6), (lr(), tr("change"), 7), (enter(), tr("choose"), 6)],
                Control::Select if self.appearance.select.open => {
                    return vec![(ud(), tr("move"), 7), (enter(), tr("choose"), 8), (esc(), tr("close"), 9)];
                }
                Control::Select => vec![(ud(), tr("move"), 6), (lr(), tr("change"), 7), (enter(), tr("open"), 6)],
                Control::Button => vec![(ud(), tr("move"), 6), (enter(), tr("press"), 7)],
                Control::List => vec![(ud(), tr("move"), 7), (enter(), tr("pick"), 6)],
                Control::Table => vec![(ud(), tr("move"), 7)],
                Control::Field => {
                    return vec![(enter(), tr("send"), 7), ("Tab".into(), tr("focus"), 6), (esc(), tr("back"), 5), ("Ctrl+C".into(), tr("quit"), 9)];
                }
                Control::Check => vec![(ud(), tr("move"), 6), (tr("Space").into(), tr("tick"), 7)],
                Control::Tabs => vec![(lr(), tr("switch"), 7), (ud(), tr("move"), 6)],
                Control::Progress => vec![(lr(), tr("change"), 7), (enter(), tr("fill"), 6), (ud(), tr("move"), 5)],
                Control::Toggle => vec![(enter(), tr("start or stop"), 7), (ud(), tr("move"), 6)],
            },
        };
        h.push(("Tab".into(), tr("focus"), 5));
        if self.focus == Focus::Content && self.pane_shown() {
            h.push((esc(), tr("back"), 4));
        }
        h.push(("Ctrl+B".into(), tr("pane"), 3));
        h.push(("?".into(), tr("help"), 8));
        h.push(("q".into(), tr("quit"), 9));
        h
    }
}

/// The pane's width: 20 columns at 80 wide, 26 at 120, and in between in step.
pub fn pane_width(width: u16) -> u16 {
    (20 + width.saturating_sub(80) * 6 / 40).clamp(20, 26)
}

/// The colour depth in a word or two, as the header and the pages show it.
pub fn depth_name(depth: ColorDepth) -> &'static str {
    match depth {
        ColorDepth::TrueColor => "truecolor",
        ColorDepth::Ansi256 => tr("256 colours"),
        ColorDepth::Ansi16 => tr("16 colours"),
        ColorDepth::NoColor => tr("no colour"),
    }
}

fn draw_too_small(area: Rect, buf: &mut Buffer, t: &Theme) {
    let size = format!("{MIN_WIDTH} {} {MIN_HEIGHT}", t.sym.times);
    let lines: Vec<Line> = wrap(&tr_with("The terminal is too small ({size} at least)", &[("size", &size)]), area.width.saturating_sub(2) as usize)
        .into_iter()
        .map(|l| Line::styled(l, t.warning()))
        .collect();
    let h = (lines.len() as u16).min(area.height);
    let place = Rect::new(area.x, area.y + (area.height - h) / 2, area.width, h);
    Paragraph::new(lines).alignment(Alignment::Center).render(place, buf);
}

/// A fixed command order and target even when new events arrive in the background.
struct ActionList {
    rows: Vec<Command>,
    query: String,
    index: usize,
    stale: bool,
}

struct Command {
    group: &'static str,
    label: &'static str,
    key: &'static str,
    run: Box<dyn Fn(&mut App) -> bool>,
}

impl ActionList {
    fn new(app: &App) -> Self {
        let mut rows = Vec::new();
        let mut add = |group, label, key, run: Box<dyn Fn(&mut App) -> bool>| rows.push(Command { group, label, key, run });
        let item = tr("This item");
        let page = tr("This page");
        let global = tr("App");
        if app.focus == Focus::Pane {
            let target = Page::ALL[app.cursor];
            add(
                item,
                target.title(),
                "Enter",
                Box::new(move |app| {
                    app.open(target);
                    app.focus = Focus::Content;
                    true
                }),
            );
        }
        // @bodyshell:if agents
        if app.page == Page::Agent && app.focus == Focus::Content {
            use crate::agent::events::Activity;
            use pages::agent::Part;
            let agent = &app.agent;
            let state = agent.conversation.activity;
            let turns = agent.conversation.turns.len();
            let part = agent.part;
            let selected = agent.selected;
            let valid = move |app: &App| {
                let current = &app.agent;
                current.conversation.turns.len() == turns && current.part == part && current.conversation.activity == state && current.selected == selected
            };
            let mut action = |label, key, code| {
                add(item, label, key, Box::new(move |app| valid(app) && pages::agent::on_key(app, &KeyEvent::new(code, KeyModifiers::NONE))));
            };
            match part {
                Part::Approval => {
                    action(tr("Allow once"), "y", KeyCode::Char('y'));
                    action(tr("Always allow"), "a", KeyCode::Char('a'));
                    action(tr("Deny"), "n", KeyCode::Char('n'));
                }
                Part::Conversation => {
                    action(tr("Fold or unfold"), "Enter", KeyCode::Enter);
                    action(tr("Latest message"), "End", KeyCode::End);
                }
                Part::Composer if state.takes_text() => {
                    action(tr("send"), "Enter", KeyCode::Enter);
                    action(tr("Recall message"), "Up", KeyCode::Up);
                    add(
                        item,
                        tr("new line"),
                        "Ctrl+J",
                        Box::new(move |app| valid(app) && pages::agent::on_key(app, &KeyEvent::new(KeyCode::Char('j'), KeyModifiers::CONTROL))),
                    );
                }
                _ => {}
            }
            if !state.takes_text() {
                add(
                    page,
                    tr("stop"),
                    "Esc",
                    Box::new(move |app| {
                        if !valid(app) {
                            return false;
                        }
                        pages::agent::stop(app);
                        true
                    }),
                );
                add(page, tr("Simulate failure"), "", Box::new(move |app| valid(app) && pages::agent::demo_action(app, false)));
            } else if matches!(state, Activity::Stopped | Activity::Error) {
                add(page, tr("Resume run"), "", Box::new(move |app| valid(app) && pages::agent::demo_action(app, true)));
            }
        }
        // @bodyshell:end
        add(
            page,
            tr("focus"),
            "Tab",
            Box::new(|app| {
                app.on_key(KeyEvent::new(KeyCode::Tab, KeyModifiers::NONE));
                true
            }),
        );
        for &target in Page::ALL {
            add(
                global,
                target.title(),
                "",
                Box::new(move |app| {
                    app.open(target);
                    app.focus = Focus::Content;
                    true
                }),
            );
        }
        add(
            global,
            tr("Fold or unfold the navigation pane"),
            "Ctrl+B",
            Box::new(|app| {
                app.toggle_pane();
                true
            }),
        );
        add(
            global,
            tr("Theme"),
            "",
            Box::new(|app| {
                let dark = app.dark();
                app.change(|s| s.theme = if dark { ThemePref::Light } else { ThemePref::Dark });
                true
            }),
        );
        add(
            global,
            tr("Language"),
            "",
            Box::new(|app| {
                let lang = app.lang();
                app.change(|s| s.language = if lang == Lang::En { LangPref::Fr } else { LangPref::En });
                true
            }),
        );
        add(
            global,
            tr("This help"),
            "?",
            Box::new(|app| {
                app.help = true;
                true
            }),
        );
        add(
            global,
            tr("quit"),
            "Ctrl+C",
            Box::new(|app| {
                app.quit = true;
                true
            }),
        );
        Self { rows, query: String::new(), index: 0, stale: false }
    }

    fn hits(&self) -> Vec<&Command> {
        self.rows
            .iter()
            .filter(|row| {
                let text = format!("{} {}", row.label, row.key).to_lowercase();
                self.query.split_whitespace().all(|word| text.contains(&word.to_lowercase()))
            })
            .collect()
    }

    fn input(&mut self, app: &mut App, key: KeyEvent) -> bool {
        self.stale = false;
        let hits = self.hits();
        let n = hits.len();
        match key.code {
            KeyCode::Esc => return false,
            KeyCode::Enter if n > 0 => {
                if (hits[self.index].run)(app) {
                    return false;
                }
                self.stale = true;
            }
            KeyCode::Up if n > 0 => self.index = (self.index + n - 1) % n,
            KeyCode::Down if n > 0 => self.index = (self.index + 1) % n,
            KeyCode::Backspace => {
                self.query.pop();
                self.index = 0;
            }
            KeyCode::Char(c) if !key.modifiers.contains(KeyModifiers::CONTROL) => {
                self.query.push(c);
                self.index = 0;
            }
            _ => {}
        }
        true
    }

    fn draw(&self, screen: Rect, buf: &mut Buffer, t: &Theme) {
        let hits = self.hits();
        let large = screen.width >= 120 && screen.height >= 40;
        let n = if large { 16 } else { 8 };
        let first = (self.index + 1).saturating_sub(n);
        let mut lines = vec![Line::styled(format!("> {} ({})", self.query, hits.len()), t.text())];
        let mut group = "";
        for (i, row) in hits.iter().enumerate().skip(first).take(n) {
            if large && group != row.group {
                group = row.group;
                lines.push(Line::styled(group, t.muted()));
            }
            let active = i == self.index;
            let prefix = if active { "> " } else { "  " };
            lines.push(Line::styled(format!("{}{}  {}", prefix, row.label, row.key), if active { t.accent() } else { t.text() }));
        }
        let status = if self.stale { tr("Target changed") } else { hits.get(self.index).map_or(tr("No matches"), |row| row.group) };
        lines.push(Line::styled(status, t.muted()));
        let w = screen.width.saturating_sub(4).min(76);
        let h = (lines.len() as u16 + 2).min(screen.height);
        let area = Rect::new(screen.x + (screen.width - w) / 2, screen.y + (screen.height - h) / 2, w, h);
        Clear.render(area, buf);
        let block = Block::bordered().border_set(t.sym.border).border_style(t.border(true)).style(t.surface()).title(format!(" {} ", tr("Actions")));
        Paragraph::new(lines).block(block).render(area, buf);
    }
}

/// The help: every key, in a dialog.
fn draw_help(screen: Rect, buf: &mut Buffer, t: &Theme) {
    let rows: [(String, &str); 11] = [
        (format!("{}, k j", t.sym.up_down), tr("Move in a list or between settings")),
        (t.sym.left_right.to_string(), tr("Change the value of a setting")),
        (tr("Enter, Space").to_string(), tr("Open the page, press the button, tick the box")),
        (tr("Tab, Shift+Tab").to_string(), tr("Move the focus: pane, content, then each control")),
        (format!("1 {} 9", t.sym.ellipsis), tr("Open the page with this number")),
        ("Ctrl+B".to_string(), tr("Fold or unfold the navigation pane")),
        (tr("Esc").to_string(), tr("Close the dialog or the help, else back to the pane")),
        ("?".to_string(), tr("This help")),
        ("q, Ctrl+C".to_string(), tr("Quit (q only when no field has the focus)")),
        ("Ctrl+P".to_string(), tr("Actions")),
        (tr("Mouse").to_string(), tr("A click opens a page or presses a control; the wheel scrolls")),
    ];
    let w = screen.width.saturating_sub(4).min(76);
    let key_w = rows.iter().map(|(k, _)| width(k)).max().unwrap_or(0) + 2;
    let text_w = (w as usize).saturating_sub(4 + key_w);
    let mut lines = Vec::new();
    for (key, action) in &rows {
        for (i, part) in wrap(action, text_w).into_iter().enumerate() {
            let key = if i == 0 { pad(key, key_w) } else { " ".repeat(key_w) };
            lines.push(Line::from(vec![Span::styled(key, t.accent()), Span::styled(part, t.text())]));
        }
    }
    if lines.len() + 5 <= screen.height as usize {
        lines.push(Line::raw(""));
    }
    lines.push(Line::styled(tr("Esc closes this help."), t.muted()));
    let h = (lines.len() as u16 + 3).min(screen.height);
    let area = Rect::new(screen.x + (screen.width - w) / 2, screen.y + (screen.height - h) / 2, w, h);
    Clear.render(area, buf);
    let block = Block::bordered()
        .border_set(t.sym.border)
        .border_style(t.border(true))
        .style(t.surface())
        .padding(Padding::new(1, 1, 1, 0))
        .title(Line::styled(format!(" {} ", tr("Keys")), t.bold()));
    Paragraph::new(lines).block(block).render(area, buf);
}

#[cfg(test)]
pub mod tests {
    use ratatui::Terminal;
    use ratatui::backend::TestBackend;
    use ratatui::style::Color;

    use super::*;
    use crate::components::testing::{key, rows};
    use crate::settings::tests::temp_dir;

    pub fn app() -> App {
        App::new(Settings::default(), None, Env::plain())
    }

    /// The screen of `app` in a terminal of `w` × `h`, row by row.
    pub fn draw(app: &mut App, w: u16, h: u16) -> Vec<String> {
        rows(&draw_buffer(app, w, h))
    }

    pub fn draw_buffer(app: &mut App, w: u16, h: u16) -> Buffer {
        let mut term = Terminal::new(TestBackend::new(w, h)).unwrap();
        term.draw(|f| app.render(f)).unwrap();
        term.backend().buffer().clone()
    }

    pub fn press(app: &mut App, codes: &[KeyCode]) {
        for c in codes {
            app.on_key(key(*c));
        }
    }

    fn ctrl(c: char) -> KeyEvent {
        KeyEvent::new(KeyCode::Char(c), KeyModifiers::CONTROL)
    }

    /// The first `n` characters of a row.
    fn head(row: &str, n: usize) -> String {
        row.chars().take(n).collect()
    }

    fn mark() -> String {
        APP_NAME.chars().next().unwrap().to_uppercase().collect()
    }

    /// The number key of a page in the pane.
    pub fn page_key(page: Page) -> KeyCode {
        KeyCode::Char(char::from(b'1' + page.index() as u8))
    }

    #[test]
    fn the_shell_fits_in_80_by_24() {
        let mut a = app();
        let s = draw(&mut a, 80, 24);
        assert_eq!(s.len(), 24);
        assert!(s[0].starts_with(&format!(" {} {APP_NAME}  ›  Home", mark())), "{}", s[0]);
        assert!(s[0].ends_with("dark · English "), "{}", s[0]);
        assert_eq!(head(&s[1], 21), "┌─ Pages ──────────┐┌", "the pane is 20 columns wide");
        assert!(s[1].ends_with('┐') && s[22].starts_with('└') && s[22].ends_with('┘'));
        assert_eq!(head(&s[3], 20), "│ ▸ Home           │");
        for (i, page) in Page::ALL.iter().enumerate() {
            assert!(s[3 + i].contains(page.title()), "the pane lists {page:?}");
        }
        assert!(s[3].contains(&format!("│ Welcome to {APP_NAME}")));
        assert_eq!(s[23].trim_end(), " ↑↓ move  Enter open  Tab focus  Ctrl+B pane  ? help  q quit");
        // the whole Home page is in view: the cards and the first steps, with no scroll bar
        let screen = s.join("\n");
        for text in ["┌ App shell ", "┌ Adjustable theme ", "Getting started", "3. Run cargo test"] {
            assert!(screen.contains(text), "{text:?} is on the 80 × 24 screen:\n{screen}");
        }
        assert!(!s[4].ends_with('█'), "no scroll bar");
    }

    #[test]
    fn the_appearance_page_at_120_by_40_follows_the_drawing() {
        let mut a = App::new(Settings { theme: ThemePref::Dark, language: LangPref::En, ..Settings::default() }, None, Env::plain());
        a.open(Page::Appearance);
        press(&mut a, &[KeyCode::Tab]);
        let s = draw(&mut a, 120, 40);
        assert!(s[0].ends_with("dark · English · truecolor "), "{}", s[0]);
        assert_eq!(head(&s[1], 27), "┌─ Pages ────────────────┐┌", "the pane is 26 columns wide");
        assert!(s[3 + Page::Appearance.index()].contains("│ ▸ Appearance"));
        assert!(s[3].contains("│ Appearance"));
        assert!(s[5].contains("│ Theme                        ( ) System   (•) Dark   ( ) Light"), "{}", s[5]);
        assert!(s[6].contains("Light or dark colours; System follows the terminal's own background."));
        assert!(s[8].contains("│ Language                     [ English              ▾ ]"), "{}", s[8]);
        assert!(s[11].contains("│ Symbols                      (•) Unicode   ( ) ASCII"), "{}", s[11]);
        assert!(s[14].contains("│ Colours                      truecolor (from COLORTERM)"), "{}", s[14]);
        assert!(s[17].contains("───────"));
        assert!(s[18].contains("│ Settings file"));
        assert!(s[19].contains("BODYSHELL_CONFIG_DIR points the app at another folder."));
        assert!(s[21].contains("│ [ Restore the defaults ]"), "{}", s[21]);
        assert_eq!(s[39].trim_end(), " ↑↓ move  ←→ change  Enter choose  Tab focus  Esc back  Ctrl+B pane  ? help  q quit");
    }

    #[test]
    fn a_terminal_too_small_shows_only_a_message_until_there_is_room() {
        let mut a = app();
        let small = draw(&mut a, 59, 20).join("\n");
        assert!(small.contains("The terminal is too small (60 × 20 at least)"), "{small}");
        assert!(!small.contains("Pages"));
        assert!(draw(&mut a, 60, 19).join("\n").contains("too small"));
        let fits = draw(&mut a, 60, 20);
        assert!(fits[0].contains(APP_NAME) && fits[19].contains("q quit"), "back as soon as there is room");
        assert!(!fits.join("\n").contains("too small"));
    }

    #[test]
    fn the_pane_folds_below_70_columns_and_with_ctrl_b() {
        let mut a = app();
        assert!(!draw(&mut a, 69, 24)[1].contains("Pages"), "folded by itself below 70 columns");
        assert!(draw(&mut a, 70, 24)[1].contains("Pages"), "back when the terminal widens again");
        a.on_key(ctrl('b'));
        assert!(!draw(&mut a, 80, 24)[1].contains("Pages"));
        assert!(!a.settings.pane, "the fold is a setting");
        assert!(!draw(&mut a, 120, 24)[1].contains("Pages"), "a pane the user folded stays folded");
        a.on_key(ctrl('b'));
        assert!(draw(&mut a, 120, 24)[1].contains("Pages"));
        // below 70 columns, Ctrl+B shows the pane for now
        draw(&mut a, 65, 24);
        a.on_key(ctrl('b'));
        assert!(draw(&mut a, 65, 24)[1].contains("Pages"));
        assert!(a.settings.pane);
    }

    #[test]
    fn the_keys_open_pages_and_move_the_focus() {
        let mut a = app();
        draw(&mut a, 80, 24);
        let last = Page::ALL.len() - 1;
        press(&mut a, &[KeyCode::Down; 9]);
        assert_eq!(a.cursor, last);
        press(&mut a, &[KeyCode::Enter]);
        assert_eq!(a.page, Page::ALL[last]);
        press(&mut a, &[KeyCode::Char('k'), KeyCode::Char(' ')]);
        assert_eq!(a.page, Page::ALL[last - 1]);
        press(&mut a, &[page_key(Page::Appearance)]);
        assert_eq!(a.page, Page::Appearance);
        // Tab goes through the page's controls and back to the pane
        let n = a.controls().len();
        press(&mut a, &[KeyCode::Tab]);
        assert_eq!((a.focus, a.control), (Focus::Content, 0));
        press(&mut a, &[KeyCode::Down, KeyCode::Char('j')]);
        assert_eq!(a.control, 2);
        press(&mut a, &vec![KeyCode::Tab; n - 2]);
        assert_eq!(a.focus, Focus::Pane);
        press(&mut a, &[KeyCode::BackTab]);
        assert_eq!((a.focus, a.control), (Focus::Content, n - 1));
        press(&mut a, &[KeyCode::Esc]);
        assert_eq!(a.focus, Focus::Pane);
        // q and Ctrl+C quit
        press(&mut a, &[KeyCode::Char('q')]);
        assert!(a.quit);
        let mut b = app();
        b.on_key(ctrl('c'));
        assert!(b.quit);
    }

    #[test]
    fn a_changed_setting_is_found_at_the_next_launch() {
        let dir = temp_dir("launch");
        let path = dir.join("settings.toml");
        let mut a = App::new(settings::load_from(&path), Some(path.clone()), Env::plain());
        a.open(Page::Appearance);
        press(&mut a, &[KeyCode::Tab, KeyCode::Right, KeyCode::Right]);
        assert_eq!(a.settings.theme, ThemePref::Light);
        drop(a);
        let text = std::fs::read_to_string(&path).unwrap();
        assert!(text.contains("theme = \"light\""), "{text}");
        // the next launch
        let mut b = App::new(settings::load_from(&path), Some(path), Env::plain());
        assert!(draw(&mut b, 80, 24)[0].ends_with("light · English "));
        std::fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn the_language_changes_at_once() {
        let mut a = App::new(Settings { language: LangPref::En, ..Settings::default() }, None, Env::plain());
        a.open(Page::Appearance);
        press(&mut a, &[KeyCode::Tab, KeyCode::Down, KeyCode::Right]);
        assert_eq!(a.settings.language, LangPref::Fr);
        let s = draw(&mut a, 80, 24);
        assert!(s[0].contains("Apparence") && s[0].ends_with("sombre · Français · truecolor "), "{}", s[0]);
        assert!(s.join("\n").contains("Thème"));
        // System follows the system's language
        let mut b = App::new(Settings::default(), None, Env { lang: Lang::Fr, ..Env::plain() });
        assert!(draw(&mut b, 80, 24)[0].contains("Accueil"));
        i18n::set(Lang::En);
    }

    #[test]
    fn colours_follow_the_depth_and_no_color_turns_them_off() {
        let mut a = App::new(Settings::default(), None, Env { depth: ColorDepth::NoColor, ..Env::plain() });
        let buf = draw_buffer(&mut a, 80, 24);
        assert!(buf.content().iter().all(|c| c.fg == Color::Reset && c.bg == Color::Reset), "no colour at all");
        assert!(buf[(3, 3)].modifier.contains(Modifier::REVERSED), "the focused row is in reverse video");
        let mut b = App::new(Settings::default(), None, Env { depth: ColorDepth::Ansi256, ..Env::plain() });
        assert_eq!(draw_buffer(&mut b, 80, 24)[(40, 20)].bg, Color::Indexed(234));
        let mut c = App::new(Settings { theme: ThemePref::Light, ..Settings::default() }, None, Env::plain());
        assert_eq!(draw_buffer(&mut c, 80, 24)[(40, 20)].bg, crate::theme::hex(0xF4F5F7));
        let mut d = App::new(Settings::default(), None, Env { depth: ColorDepth::Ansi16, ..Env::plain() });
        let buf = draw_buffer(&mut d, 80, 24);
        assert_eq!((buf[(40, 20)].bg, buf[(0, 1)].fg), (Color::Reset, Color::Cyan), "16 colours: the terminal's background");
    }

    #[test]
    fn ascii_draws_boxes_with_plus_minus_and_bar() {
        let mut a = App::new(Settings { symbols: SymbolsPref::Ascii, ..Settings::default() }, None, Env::plain());
        let s = draw(&mut a, 80, 24);
        assert_eq!(head(&s[1], 21), "+- Pages ----------++");
        assert_eq!(head(&s[3], 20), "| > Home           |");
        assert!(s[0].contains(&format!("{APP_NAME}  >  Home")) && s[0].ends_with("dark - English "));
        assert!(s[23].starts_with(" Up/Down move  Enter open"));
        assert!(s.iter().all(|r| r.is_ascii()), "{s:#?}");
        // forced by the environment, whatever the setting
        let mut b = App::new(Settings::default(), None, Env { ascii_forced: true, ..Env::plain() });
        assert!(draw(&mut b, 80, 24)[1].starts_with("+- Pages"));
    }

    #[test]
    fn the_help_opens_with_a_question_mark_and_esc_closes_it() {
        let mut a = app();
        press(&mut a, &[KeyCode::Char('?')]);
        let s = draw(&mut a, 80, 24).join("\n");
        assert!(s.contains(" Keys ") && s.contains("Fold or unfold the navigation pane") && s.contains("Esc closes this help."), "{s}");
        press(&mut a, &[KeyCode::Esc]);
        assert!(!draw(&mut a, 80, 24).join("\n").contains(" Keys "));
        // it fits the smallest terminal
        press(&mut a, &[KeyCode::Char('?')]);
        let small = draw(&mut a, 60, 20).join("\n");
        assert!(small.contains("Esc closes this help."), "{small}");
    }

    #[test]
    fn restoring_the_defaults_asks_first_and_says_it_is_done() {
        let mut a = App::new(Settings { theme: ThemePref::Light, symbols: SymbolsPref::Ascii, language: LangPref::En, pane: true }, None, Env::plain());
        a.open(Page::Appearance);
        press(&mut a, &[KeyCode::BackTab, KeyCode::Enter]);
        assert!(draw(&mut a, 80, 24).join("\n").contains("Restore the defaults?"));
        press(&mut a, &[KeyCode::Enter]);
        assert_eq!(a.settings, Settings { language: LangPref::En, ..Settings::default() });
        let now = a.now;
        assert!(draw(&mut a, 80, 24).join("\n").contains("Defaults restored"));
        a.on_tick(now + Toast::LIFE);
        assert!(!draw(&mut a, 80, 24).join("\n").contains("Defaults restored"), "the toast goes away by itself");
        // Esc cancels
        press(&mut a, &[KeyCode::Enter, KeyCode::Esc]);
        assert!(a.dialog.is_none());
    }

    #[test]
    fn the_mouse_opens_pages_presses_controls_and_scrolls() {
        let mut a = app();
        draw(&mut a, 80, 24);
        let about = Page::About.index() as u16;
        a.on_mouse(MouseEvent { kind: MouseEventKind::Down(MouseButton::Left), column: 4, row: 3 + about, modifiers: KeyModifiers::NONE });
        assert_eq!(a.page, Page::About);
        a.open(Page::Appearance);
        let s = draw(&mut a, 120, 40);
        let col = s[5].find("( ) Light").map(|b| s[5][..b].chars().count()).unwrap() as u16;
        a.on_mouse(MouseEvent { kind: MouseEventKind::Down(MouseButton::Left), column: col + 2, row: 5, modifiers: KeyModifiers::NONE });
        assert_eq!(a.settings.theme, ThemePref::Light);
        assert_eq!((a.focus, a.control), (Focus::Content, 0));
        // the wheel scrolls a page longer than the area
        draw(&mut a, 80, 20);
        a.on_mouse(MouseEvent { kind: MouseEventKind::ScrollDown, column: 40, row: 10, modifiers: KeyModifiers::NONE });
        draw(&mut a, 80, 20);
        assert!(a.scroll > 0);
    }

    #[test]
    fn a_page_longer_than_the_area_scrolls_to_the_focused_control() {
        let mut a = app();
        a.open(Page::Appearance);
        press(&mut a, &[KeyCode::BackTab]);
        let s = draw(&mut a, 70, 20);
        assert!(s.join("\n").contains("[ Restore the defaults ]"), "{s:#?}");
        assert!(a.scroll > 0);
        assert!(s[2..19].iter().any(|r| r.ends_with('█')), "a scroll bar says there is more");
    }
}
