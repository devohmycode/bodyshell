//! The Agent page (module `agents`): a person talks with an AI agent and follows what it does. The conversation takes
//! the room on top and scrolls; the composer is pinned to the bottom, with the status line under it. The page keeps
//! the conversation as plain data (`agent::events`) and gets its events from a [`Source`]: the demo, or a real agent
//! given to [`AgentPage::with_source`].
//!
//! Keys: in the composer, Enter sends, Ctrl+J (or Alt+Enter) adds a line, ↑ brings back the last message, Esc stops
//! the answer, Tab goes to the conversation. In the conversation, ↑ ↓ move between the blocks that fold, Enter folds
//! or unfolds, PgUp PgDn scroll, End follows the latest line, Tab goes back. An approval takes the focus when it
//! comes: ← → and Enter, or y, a, n, answer it; Esc stops the answer.

use std::collections::HashSet;
use std::time::{Duration, Instant};

use ratatui::buffer::Buffer;
use ratatui::crossterm::event::{KeyCode, KeyEvent, KeyModifiers};
use ratatui::layout::{Position, Rect};
use ratatui::text::Line;
use ratatui::widgets::Widget;

use crate::agent::approval::CHOICES;
use crate::agent::composer::Composer;
use crate::agent::conversation::{self, View};
use crate::agent::demo::{self, Demo};
use crate::agent::events::{Activity, Answer, Conversation, Event, Who};
use crate::agent::{Ctx, Source, status_line};
use crate::app::{App, Focus, Page};
use crate::components::{is_down, is_press, is_up};
use crate::i18n::tr;
use crate::theme::Theme;

/// The part of the page that has the focus.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Part {
    Composer,
    Conversation,
    Approval,
}

/// A row of the conversation as last drawn, for the mouse: the block it heads and the approval's choices on it.
type RowHit = (Option<usize>, Vec<(u16, u16, usize)>);

/// Where the page was last drawn, for the mouse.
#[derive(Clone, Debug, Default)]
struct Hits {
    conversation: Rect,
    scroll: usize,
    rows: Vec<RowHit>,
    composer: Rect,
}

pub struct AgentPage {
    pub conversation: Conversation,
    pub composer: Composer,
    pub view: View,
    pub part: Part,
    /// The block that folds which has the focus in the conversation, by its number.
    pub selected: usize,
    /// Brings the focused block into view at the next draw.
    reveal: bool,
    /// The approval's focused choice.
    pub choice: usize,
    /// The tools that Always allow lets run without asking, until the app closes (not saved).
    pub always: HashSet<String>,
    source: Box<dyn Source>,
    /// The start of the page's clock.
    epoch: Instant,
    hits: Hits,
}

impl AgentPage {
    /// The page, its events coming from the demo.
    // @bodyshell-example agent-demo
    pub fn new(now: Instant) -> Self {
        Self::with_source(Box::new(Demo::default()), demo::MODEL, demo::LIMIT, now)
    }
    // @bodyshell-example-end

    /// The page, its events coming from `source`: give it a real agent here. `model` and `limit` are the model's
    /// name and its context's size, for the status line.
    pub fn with_source(source: Box<dyn Source>, model: &str, limit: u64, now: Instant) -> Self {
        Self {
            conversation: Conversation::new(model, limit),
            composer: Composer::default(),
            view: View::default(),
            part: Part::Composer,
            selected: 0,
            reveal: false,
            choice: 0,
            always: HashSet::new(),
            source,
            epoch: now,
            hits: Hits::default(),
        }
    }

    /// The page's clock: the time since the page was made.
    pub fn clock(&self, now: Instant) -> Duration {
        now.saturating_duration_since(self.epoch)
    }

    /// Whether something moves on the page (an answer arrives, a time runs).
    pub fn moving(&self) -> bool {
        self.source.busy() && self.conversation.pending().is_none()
    }
}

/// The time goes by: the events that arrived are applied.
pub fn tick(app: &mut App, now: Instant) {
    let at = app.agent.clock(now);
    // an answered approval lets the next events come at once: take them in the same tick
    for _ in 0..100 {
        let events = app.agent.source.poll(at);
        if events.is_empty() {
            break;
        }
        for (when, event) in events {
            receive(app, event, when);
        }
    }
}

/// An event arrives: the conversation takes it; an approval takes the focus, unless Always allow answers it.
fn receive(app: &mut App, event: Event, at: Duration) {
    let page = &mut app.agent;
    let asks = match &event {
        Event::Approval { id, tool, .. } => Some((id.clone(), tool.clone())),
        _ => None,
    };
    page.conversation.apply(event, at);
    page.view.arrived();
    if let Some((id, tool)) = asks {
        if page.always.contains(&tool) {
            answer(app, &id, Answer::Always, at);
        } else {
            page.part = Part::Approval;
            page.choice = 0;
            if app.page == Page::Agent {
                app.focus = Focus::Content;
            }
        }
    }
    let page = &mut app.agent;
    if page.part == Part::Approval && page.conversation.pending().is_none() {
        page.part = Part::Composer;
    }
}

/// The answer to the approval of the call `id`: it goes to the source, and the focus back to the composer.
fn answer(app: &mut App, id: &str, choice: Answer, at: Duration) {
    let page = &mut app.agent;
    if choice == Answer::Always
        && let Some(call) = page.conversation.pending().filter(|c| c.id == id)
    {
        page.always.insert(call.name.clone());
    }
    page.conversation.answer(id, choice, at);
    page.source.answer(id, choice, at);
    page.part = Part::Composer;
}

/// Esc: the answer in progress stops.
pub(crate) fn stop(app: &mut App) {
    let at = app.agent.clock(app.now);
    let page = &mut app.agent;
    page.source.stop();
    page.conversation.apply(Event::Stopped, at);
    page.part = Part::Composer;
}

pub(crate) fn demo_action(app: &mut App, resume: bool) -> bool {
    let at = app.agent.clock(app.now);
    if !app.agent.source.demo_action(at, resume) {
        return false;
    }
    if resume {
        app.agent.conversation.activity = Activity::Thinking;
        app.agent.view.end();
    } else {
        receive(app, Event::Error(tr("Test runner offline").into()), at);
    }
    app.agent.part = Part::Composer;
    true
}

/// Enter: the message goes, and the view follows the latest line again.
// @bodyshell-example agent-model
fn send(app: &mut App) {
    let at = app.agent.clock(app.now);
    let page = &mut app.agent;
    if page.composer.text.trim().is_empty() {
        return;
    }
    let text = page.composer.take();
    page.conversation.apply(Event::Message { who: Who::You, text: text.clone() }, at);
    page.source.send(&text, at);
    page.view.end();
}
// @bodyshell-example-end

/// The page's keys; returns whether it used the key (the shell takes the others: Esc back to the pane, q, ?, 1 … 9).
pub fn on_key(app: &mut App, key: &KeyEvent) -> bool {
    if matches!(key.code, KeyCode::PageUp | KeyCode::PageDown) {
        app.agent.view.page(key.code == KeyCode::PageDown);
        return true;
    }
    match app.agent.part {
        Part::Approval if app.agent.conversation.pending().is_some() => approval_key(app, key),
        Part::Conversation => conversation_key(app, key),
        _ => composer_key(app, key),
    }
}

fn composer_key(app: &mut App, key: &KeyEvent) -> bool {
    let page = &mut app.agent;
    let busy = !page.conversation.activity.takes_text();
    let ctrl = key.modifiers.contains(KeyModifiers::CONTROL);
    let alt = key.modifiers.contains(KeyModifiers::ALT);
    match key.code {
        KeyCode::Tab | KeyCode::BackTab => page.part = Part::Conversation,
        KeyCode::Esc if busy => stop(app),
        KeyCode::Esc => return false,
        // while the agent answers, the composer takes no text (it says why); ? still opens the help
        KeyCode::Char('?') if busy => return false,
        _ if busy => {
            let typing = matches!(
                key.code,
                KeyCode::Char(_) | KeyCode::Enter | KeyCode::Backspace | KeyCode::Delete | KeyCode::Left | KeyCode::Right | KeyCode::Home | KeyCode::End
            );
            return typing && !ctrl;
        }
        KeyCode::Enter if alt => page.composer.new_line(),
        KeyCode::Char('j') if ctrl => page.composer.new_line(),
        KeyCode::Enter => send(app),
        KeyCode::Up if page.composer.is_empty() => page.composer.recall(),
        _ => return page.composer.handle(key),
    }
    true
}

fn conversation_key(app: &mut App, key: &KeyEvent) -> bool {
    let page = &mut app.agent;
    let last = page.conversation.folds().saturating_sub(1);
    match key.code {
        KeyCode::Tab | KeyCode::BackTab => page.part = if page.conversation.pending().is_some() { Part::Approval } else { Part::Composer },
        _ if is_up(key) => page.selected = page.selected.saturating_sub(1),
        _ if is_down(key) => page.selected = (page.selected + 1).min(last),
        _ if is_press(key) => page.conversation.toggle(page.selected),
        KeyCode::End => page.view.end(),
        _ => return false,
    }
    page.reveal = key.code != KeyCode::End;
    true
}

fn approval_key(app: &mut App, key: &KeyEvent) -> bool {
    let at = app.agent.clock(app.now);
    let Some(id) = app.agent.conversation.pending().map(|c| c.id.clone()) else { return false };
    let page = &mut app.agent;
    let choice = match key.code {
        KeyCode::Left | KeyCode::Char('h') => {
            page.choice = page.choice.saturating_sub(1);
            return true;
        }
        KeyCode::Right | KeyCode::Char('l') => {
            page.choice = (page.choice + 1).min(CHOICES.len() - 1);
            return true;
        }
        KeyCode::Tab | KeyCode::BackTab => {
            page.part = Part::Conversation;
            return true;
        }
        KeyCode::Esc => {
            stop(app);
            return true;
        }
        _ if is_press(key) => CHOICES[page.choice],
        KeyCode::Char('y') => Answer::Once,
        KeyCode::Char('a') => Answer::Always,
        KeyCode::Char('n') => Answer::Deny,
        _ => return false,
    };
    answer(app, &id, choice, at);
    true
}

/// A click: on a block that folds, on a choice of the approval, or on the composer.
pub fn click(app: &mut App, at: Position) {
    let time = app.agent.clock(app.now);
    let page = &mut app.agent;
    if page.hits.composer.contains(at) {
        page.part = Part::Composer;
        return;
    }
    let area = page.hits.conversation;
    if !area.contains(at) {
        return;
    }
    let row = page.hits.scroll + (at.y - area.y) as usize;
    let Some((fold, choices)) = page.hits.rows.get(row).cloned() else { return };
    let x = at.x - area.x;
    if let Some(&(_, _, i)) = choices.iter().find(|(start, end, _)| (*start..*end).contains(&x)) {
        if let Some(id) = page.conversation.pending().map(|c| c.id.clone()) {
            answer(app, &id, CHOICES[i], time);
        }
    } else if let Some(n) = fold {
        page.part = Part::Conversation;
        page.selected = n;
        page.conversation.toggle(n);
    }
}

/// Draws the page in the content area: the conversation, a rule, the composer and the status line.
pub fn draw(app: &mut App, area: Rect, buf: &mut Buffer, t: &Theme) {
    let focused = app.focus == Focus::Content;
    let now = app.agent.clock(app.now);
    let page = &mut app.agent;
    if page.part == Part::Approval && page.conversation.pending().is_none() {
        page.part = Part::Composer;
    }
    page.selected = page.selected.min(page.conversation.folds().saturating_sub(1));
    let field = page.composer.height(area.width).min(area.height.saturating_sub(3).max(1));
    let conversation = Rect { height: area.height.saturating_sub(field + 2), ..area };
    // @bodyshell-example conversation, message, plan, reasoning, streaming, tool-call, approval, diff, code-block
    let ctx = Ctx {
        t,
        width: area.width,
        now,
        selected: (focused && page.part == Part::Conversation).then_some(page.selected),
        choice: (focused && page.part == Part::Approval).then_some(page.choice),
    };
    let rows = conversation::rows(&page.conversation, &ctx);
    let reveal =
        std::mem::take(&mut page.reveal).then(|| rows.iter().enumerate().filter(|(_, r)| r.fold.is_some()).nth(page.selected).map(|(i, _)| i)).flatten();
    page.view.render(conversation, buf, &rows, t, reveal);
    // @bodyshell-example-end
    let rule = conversation.bottom();
    Line::styled(t.sym.rule.repeat(area.width as usize), t.border(false)).render(Rect::new(area.x, rule, area.width, 1), buf);
    let composer = Rect::new(area.x, rule + 1, area.width, field);
    // @bodyshell-example composer
    let notice = match page.conversation.activity {
        Activity::WaitingApproval => Some(format!("{}{}", tr("Waiting for your answer"), t.sym.ellipsis)),
        activity if !activity.takes_text() => Some(String::new()),
        _ => None,
    };
    let placeholder = tr("Write a message; the demo plays a sample exchange");
    page.composer.render(composer, buf, t, focused && page.part == Part::Composer, notice.as_deref(), placeholder);
    // @bodyshell-example-end
    // @bodyshell-example status-line
    status_line::line(&page.conversation, t).render(Rect::new(area.x, rule + 1 + field, area.width, 1), buf);
    // @bodyshell-example-end
    page.hits = Hits { conversation, scroll: page.view.scroll, rows: rows.into_iter().map(|r| (r.fold, r.choices)).collect(), composer };
}

/// The keys that work in the part that has the focus, for the shell's status bar.
pub fn hints(app: &App, t: &Theme) -> Vec<(String, &'static str, u8)> {
    let page = &app.agent;
    let enter = || tr("Enter").to_string();
    let esc = || tr("Esc").to_string();
    let scroll = || (tr("PgUp PgDn").to_string(), tr("scroll"), 5);
    let mut h = match page.part {
        Part::Approval if page.conversation.pending().is_some() => {
            return vec![
                (t.sym.left_right.to_string(), tr("choose"), 7),
                (enter(), tr("answer"), 8),
                ("y".into(), tr("once"), 6),
                ("a".into(), tr("always"), 6),
                ("n".into(), tr("deny"), 6),
                ("?".into(), tr("help"), 5),
            ];
        }
        Part::Conversation => {
            let fold = if page.conversation.fold_open(page.selected) { tr("fold") } else { tr("unfold") };
            vec![
                (t.sym.up_down.to_string(), tr("move"), 7),
                (enter(), fold, 7),
                scroll(),
                (tr("End").to_string(), tr("follow"), 5),
                ("Tab".into(), tr("composer"), 6),
            ]
        }
        _ if !page.conversation.activity.takes_text() => {
            return vec![
                (esc(), tr("stop"), 8),
                ("Tab".into(), tr("conversation"), 6),
                scroll(),
                ("Ctrl+B".into(), tr("pane"), 3),
                ("?".into(), tr("help"), 7),
            ];
        }
        _ => vec![(enter(), tr("send"), 8), ("Ctrl+J".into(), tr("new line"), 5), ("Tab".into(), tr("conversation"), 6)],
    };
    if app.pane_shown() {
        h.push((esc(), tr("back"), 4));
    }
    h.push(("Ctrl+B".into(), tr("pane"), 3));
    if page.part == Part::Conversation {
        h.push(("?".into(), tr("help"), 8));
        h.push(("q".into(), tr("quit"), 9));
    } else {
        h.push(("Ctrl+C".into(), tr("quit"), 9));
    }
    h
}

#[cfg(test)]
mod tests {
    use ratatui::crossterm::event::{MouseButton, MouseEvent, MouseEventKind};

    use super::*;
    use crate::agent::events::{Block, State};
    use crate::app::tests::{draw as screen, page_key, press};
    use crate::components::testing::key;
    use crate::i18n::Lang;
    use crate::settings::{LangPref, Settings};
    use crate::terminal::Env;

    /// The app on the Agent page, in English.
    fn on_agent(language: LangPref) -> App {
        let mut a = App::new(Settings { language, ..Settings::default() }, None, Env::plain());
        press(&mut a, &[page_key(Page::Agent)]);
        a
    }

    #[test]
    fn actions_keep_the_draft_and_replay_the_demo() {
        for language in [LangPref::En, LangPref::Fr] {
            for (w, h) in [(80, 24), (120, 40)] {
                let mut a = on_agent(language);
                let open = KeyEvent::new(KeyCode::Char('p'), KeyModifiers::CONTROL);
                type_text(&mut a, "draft");
                a.on_key(open);
                type_text(&mut a, "zzzz");
                assert!(crate::app::tests::draw(&mut a, w, h).join(" ").contains(tr("No matches")));
                press(&mut a, &[KeyCode::Esc]);
                assert_eq!(a.agent.composer.text, "draft");
                a.on_key(open);
                press(&mut a, &[KeyCode::Enter]);
                a.on_key(open);
                type_text(&mut a, tr("Simulate failure"));
                press(&mut a, &[KeyCode::Enter]);
                assert_eq!(a.agent.conversation.activity, Activity::Error);
                type_text(&mut a, "next");
                a.on_key(open);
                type_text(&mut a, tr("Resume run"));
                press(&mut a, &[KeyCode::Enter]);
                run_until(&mut a, asking);
                assert_eq!(a.agent.composer.text, "next");
            }
        }
    }

    fn type_text(a: &mut App, text: &str) {
        for c in text.chars() {
            a.on_key(key(KeyCode::Char(c)));
        }
    }

    fn send_message(a: &mut App, text: &str) {
        type_text(a, text);
        press(a, &[KeyCode::Enter]);
    }

    /// Lets the clock run a tenth of a second at a time until `done`.
    fn run_until(a: &mut App, done: impl Fn(&App) -> bool) {
        for _ in 0..3000 {
            if done(a) {
                return;
            }
            let now = a.now + Duration::from_millis(100);
            a.on_tick(now);
        }
        panic!("it never came");
    }

    fn asking(a: &App) -> bool {
        a.agent.conversation.pending().is_some()
    }

    fn ready(a: &App) -> bool {
        a.agent.conversation.activity == Activity::Ready
    }

    /// The columns of a row from `from` on.
    fn columns(row: &str, from: usize) -> String {
        row.chars().skip(from).collect()
    }

    /// The content area of the drawing at 80 × 24 in docs/tui-agent.md (columns 20 to 79, rows 1 to 22). The
    /// approval says `+1 -1`, as the diff it asks for does (the drawing says `+2 -2`).
    const AT_80: [&str; 22] = [
        "┌──────────────────────────────────────────────────────────┐",
        "│ You                                                      │",
        "│   Rename the settings module and update its tests.       │",
        "│                                                          │",
        "│ Assistant                                                │",
        "│   ▸ Thought for 4 s                                      │",
        "│   I'll rename the module, then run the tests.            │",
        "│   Plan 1/3                                               │",
        "│     ✓ Read the module                                    │",
        "│     ● Rename it                                          │",
        "│     ○ Run the tests                                      │",
        "│   ✓ read_file  src/settings.rs                     0.2 s │",
        "│   ┌ Allow edit_file? ───────────────────── low risk ─┐   │",
        "│   │ src/settings.rs  +1 -1                           │   │",
        "│   │ [ Allow once ]  [ Always allow ]  [ Deny ]       │   │",
        "│   └──────────────────────────────────────────────────┘   │",
        "│                                                          │",
        "│                                                          │",
        "│ ──────────────────────────────────────────────────────── │",
        "│ > Waiting for your answer…                               │",
        "│   demo-model · 12.4k / 200k (6%) · waiting for approval  │",
        "└──────────────────────────────────────────────────────────┘",
    ];

    /// The content area of the drawing at 120 × 40 in docs/tui-agent.md (columns 26 to 119, rows 1 to 38).
    const AT_120: [&str; 38] = [
        "┌────────────────────────────────────────────────────────────────────────────────────────────┐",
        "│ You                                                                                        │",
        "│   Rename the settings module and update its tests.                                         │",
        "│                                                                                            │",
        "│ Assistant                                                                                  │",
        "│   ▾ Thought for 4 s                                                                        │",
        "│     The field is read in two places, and one test names it.                                │",
        "│   I'll rename the module, then run the tests.                                              │",
        "│   Plan 3/3                                                                                 │",
        "│     ✓ Read the module                                                                      │",
        "│     ✓ Rename it                                                                            │",
        "│     ✓ Run the tests                                                                        │",
        "│   ✓ read_file  src/settings.rs                                                       0.2 s │",
        "│   ✓ edit_file  src/settings.rs  +1 -1                                 allowed once · 0.1 s │",
        "│       src/settings.rs                                                                      │",
        "│       12   pub struct Settings {                                                           │",
        "│       13 -     pub theme: String,                                                          │",
        "│       13 +     pub theme: Theme,                                                           │",
        "│       14       pub language: String,                                                       │",
        "│   ✓ run_tests  cargo test                                                            3.4 s │",
        "│   Done: `Settings.theme` is now a `Theme`, and the 12 tests pass.                          │",
        "│                                                                                            │",
        "│ You                                                                                        │",
        "│   Show me the new type.                                                                    │",
        "│                                                                                            │",
        "│ Assistant                                                                                  │",
        "│   It is an enum with the three choices of the Appearance page:                             │",
        "│     rust                                                                                   │",
        "│     1  pub enum Theme {                                                                    │",
        "│     2      System,                                                                         │",
        "│     3      Dark,                                                                           │",
        "│     4      Light▍                                                                          │",
        "│                                                                                            │",
        "│                                                                                            │",
        "│ ────────────────────────────────────────────────────────────────────────────────────────── │",
        "│ >                                                                                          │",
        "│   demo-model · 18.2k / 200k (9%) · writing…                                                │",
        "└────────────────────────────────────────────────────────────────────────────────────────────┘",
    ];

    #[test]
    fn the_page_comes_second_and_opens_with_the_composer_focused() {
        assert_eq!(Page::ALL[1], Page::Agent);
        let a = on_agent(LangPref::En);
        assert_eq!((a.page, a.focus, a.agent.part), (Page::Agent, Focus::Content, Part::Composer));
    }

    #[test]
    fn the_page_at_80_by_24_waiting_for_an_approval_follows_the_drawing() {
        let mut a = on_agent(LangPref::En);
        send_message(&mut a, "Rename the settings module and update its tests.");
        run_until(&mut a, asking);
        let s = screen(&mut a, 80, 24);
        assert!(s[0].contains("›  Agent") && s[0].ends_with("dark · English "), "{}", s[0]);
        let content: Vec<String> = s[1..23].iter().map(|r| columns(r, 20)).collect();
        assert_eq!(content, AT_80, "{content:#?}");
        assert_eq!(s[23].trim_end(), " ←→ choose  Enter answer  y once  a always  n deny  ? help");
        assert_eq!((a.focus, a.agent.part), (Focus::Content, Part::Approval), "the approval takes the focus");
    }

    #[test]
    fn the_page_at_120_by_40_while_the_second_answer_arrives_follows_the_drawing() {
        let mut a = on_agent(LangPref::En);
        send_message(&mut a, "Rename the settings module and update its tests.");
        run_until(&mut a, asking);
        press(&mut a, &[KeyCode::Char('y')]);
        run_until(&mut a, ready);
        // unfold the reasoning and the edit
        press(&mut a, &[KeyCode::Tab, KeyCode::Enter, KeyCode::Down, KeyCode::Down, KeyCode::Enter, KeyCode::Tab]);
        send_message(&mut a, "Show me the new type.");
        let streaming_light = |a: &App| {
            a.agent
                .conversation
                .turns
                .last()
                .and_then(|t| t.blocks.last())
                .is_some_and(|b| matches!(b, Block::Text { text, streaming: true } if text.ends_with("    Light")))
        };
        run_until(&mut a, streaming_light);
        let s = screen(&mut a, 120, 40);
        assert!(s[0].contains("›  Agent") && s[0].ends_with("dark · English "), "{}", s[0]);
        let content: Vec<String> = s[1..39].iter().map(|r| columns(r, 26)).collect();
        assert_eq!(content, AT_120, "{content:#?}");
        assert_eq!(s[39].trim_end(), " Esc stop  Tab conversation  PgUp PgDn scroll  Ctrl+B pane  ? help");
    }

    #[test]
    fn the_page_at_60_by_20_keeps_the_composer_at_the_bottom() {
        let mut a = on_agent(LangPref::En);
        send_message(&mut a, "Rename the settings module and update its tests.");
        run_until(&mut a, asking);
        let s = screen(&mut a, 60, 20);
        assert!(s[15].starts_with("│ ──────") && s[15].ends_with("─ │"), "{s:#?}");
        assert!(s[16].starts_with("│ > Waiting for your answer…"));
        assert!(s[17].starts_with("│   demo-model · 12.4k / 200k (6%) · waiting for approval"));
        assert!(s[13].contains("[ Allow once ]") && s[14].contains("└──"), "the approval, at the bottom of the conversation, is in view");
        assert!(s.iter().all(|r| r.chars().count() == 60));
    }

    #[test]
    fn a_path_by_keyboard_sends_plays_asks_and_ends() {
        let mut a = on_agent(LangPref::En);
        send_message(&mut a, "Rename the settings module and update its tests.");
        assert_eq!(a.agent.composer.text, "", "the message went");
        assert_eq!(a.agent.conversation.activity, Activity::Thinking);
        // the composer takes no text while the agent answers
        type_text(&mut a, "x");
        assert_eq!(a.agent.composer.text, "");
        assert!(a.wait() < Duration::from_millis(100), "the page wakes up often while the answer comes");
        run_until(&mut a, asking);
        assert_eq!(a.agent.part, Part::Approval);
        press(&mut a, &[KeyCode::Char('y')]);
        assert_eq!(a.agent.part, Part::Composer, "the focus goes back to the composer");
        run_until(&mut a, ready);
        let s = screen(&mut a, 100, 40).join("\n");
        assert!(s.contains("edit_file  src/settings.rs  +1 -1") && s.contains("allowed once · 0.1 s"), "{s}");
        assert!(s.contains("Done: `Settings.theme` is now a `Theme`, and the 12 tests pass."));
        assert!(s.contains("· ready"));
        type_text(&mut a, "q?1");
        assert_eq!(a.agent.composer.text, "q?1", "q, ? and the digits are text in the composer");
        assert!(!a.quit && !a.help && a.page == Page::Agent);
    }

    #[test]
    fn esc_stops_a_turn() {
        let mut a = on_agent(LangPref::En);
        send_message(&mut a, "Rename it.");
        run_until(&mut a, |a| a.agent.conversation.turns.len() == 2 && a.agent.conversation.turns[1].blocks.len() == 1);
        press(&mut a, &[KeyCode::Esc]);
        assert_eq!(a.agent.conversation.activity, Activity::Stopped);
        assert!(!a.agent.moving());
        assert_eq!(a.focus, Focus::Content, "Esc stopped the answer, it did not leave the page");
        assert!(screen(&mut a, 80, 24).join("\n").contains("· stopped"));
        type_text(&mut a, "x");
        assert_eq!(a.agent.composer.text, "x", "the composer takes text again");
        // with no answer in progress, Esc goes back to the pane
        press(&mut a, &[KeyCode::Esc]);
        assert_eq!(a.focus, Focus::Pane);
        // Esc on an approval stops the answer and cancels the call
        let mut b = on_agent(LangPref::En);
        send_message(&mut b, "Rename it.");
        run_until(&mut b, asking);
        press(&mut b, &[KeyCode::Esc]);
        assert_eq!(b.agent.conversation.activity, Activity::Stopped);
        assert!(!asking(&b));
        assert!(screen(&mut b, 80, 24).join("\n").contains("– edit_file  src/settings.rs"));
    }

    #[test]
    fn deny_cancels_the_call_and_closes_the_turn() {
        let mut a = on_agent(LangPref::En);
        send_message(&mut a, "Rename it.");
        run_until(&mut a, asking);
        press(&mut a, &[KeyCode::Right, KeyCode::Right, KeyCode::Enter]);
        run_until(&mut a, ready);
        let s = screen(&mut a, 80, 24).join("\n");
        assert!(s.contains("– edit_file  src/settings.rs") && s.contains("denied"), "{s}");
        assert!(s.contains("– Rename it") && s.contains("Understood: I left src/settings.rs as it was."));
    }

    #[test]
    fn always_allow_spares_the_second_question_and_allow_once_does_not() {
        for (choice, asks_again) in [('a', false), ('y', true)] {
            let mut a = on_agent(LangPref::En);
            send_message(&mut a, "Rename it.");
            run_until(&mut a, asking);
            press(&mut a, &[KeyCode::Char(choice)]);
            run_until(&mut a, ready);
            send_message(&mut a, "Show me the new type.");
            let mut asked = false;
            for _ in 0..200 {
                asked |= asking(&a);
                if asked || ready(&a) {
                    break;
                }
                let now = a.now + Duration::from_millis(100);
                a.on_tick(now);
            }
            assert_eq!(asked, asks_again, "after {choice:?}");
            if !asks_again {
                assert!(screen(&mut a, 100, 40).join("\n").contains("edit_file  src/theme.rs  +2 -0"));
                let notes: Vec<_> = a
                    .agent
                    .conversation
                    .turns
                    .iter()
                    .flat_map(|t| &t.blocks)
                    .filter_map(|b| match b {
                        Block::Tool(call) if call.name == "edit_file" => Some(call.answer),
                        _ => None,
                    })
                    .collect();
                assert_eq!(notes, [Some(Answer::Always), Some(Answer::Always)]);
                assert!(a.agent.always.contains("edit_file"));
            }
        }
    }

    #[test]
    fn the_conversation_follows_lets_go_and_comes_back() {
        let mut a = on_agent(LangPref::En);
        send_message(&mut a, "Rename it.");
        run_until(&mut a, asking);
        press(&mut a, &[KeyCode::Char('y')]);
        run_until(&mut a, ready);
        let s = screen(&mut a, 60, 20);
        assert!(s[14].contains("tests pass."), "the latest line is in view:\n{s:#?}");
        assert!(a.agent.view.follow);
        // scrolling up lets go
        press(&mut a, &[KeyCode::Tab, KeyCode::PageUp]);
        assert!(!a.agent.view.follow);
        press(&mut a, &[KeyCode::Tab]);
        send_message(&mut a, "Show me the new type.");
        assert!(a.agent.view.follow, "sending follows again");
        press(&mut a, &[KeyCode::PageUp]);
        let now = a.now + Duration::from_secs(1);
        a.on_tick(now);
        let s = screen(&mut a, 60, 20);
        assert!(s[14].contains("↓ new"), "{s:#?}");
        // End, from the conversation, follows again
        press(&mut a, &[KeyCode::Tab, KeyCode::End]);
        assert!(a.agent.view.follow);
        assert!(!screen(&mut a, 60, 20)[14].contains("↓ new"));
    }

    #[test]
    fn the_conversation_folds_and_unfolds_its_blocks_with_the_keys_and_the_mouse() {
        let mut a = on_agent(LangPref::En);
        send_message(&mut a, "Rename it.");
        run_until(&mut a, asking);
        press(&mut a, &[KeyCode::Char('y')]);
        run_until(&mut a, ready);
        press(&mut a, &[KeyCode::Tab, KeyCode::Down, KeyCode::Down]);
        assert!(screen(&mut a, 100, 40).last().unwrap().contains("Enter unfold"));
        press(&mut a, &[KeyCode::Enter]);
        let s = screen(&mut a, 100, 40).join("\n");
        assert!(s.contains("13 -     pub theme: String,") && s.contains("13 +     pub theme: Theme,"), "{s}");
        // a click on the reasoning unfolds it
        let s = screen(&mut a, 100, 40);
        let row = s.iter().position(|r| r.contains("▸ Thought for 4 s")).unwrap() as u16;
        a.on_mouse(MouseEvent { kind: MouseEventKind::Down(MouseButton::Left), column: 40, row, modifiers: KeyModifiers::NONE });
        assert!(screen(&mut a, 100, 40).join("\n").contains("▾ Thought for 4 s"));
    }

    #[test]
    fn a_click_answers_the_approval() {
        let mut a = on_agent(LangPref::En);
        send_message(&mut a, "Rename it.");
        run_until(&mut a, asking);
        let s = screen(&mut a, 80, 24);
        let row = s.iter().position(|r| r.contains("[ Always allow ]")).unwrap();
        let column = s[row].find("[ Always allow ]").map(|b| s[row][..b].chars().count()).unwrap() as u16;
        a.on_mouse(MouseEvent { kind: MouseEventKind::Down(MouseButton::Left), column: column + 3, row: row as u16, modifiers: KeyModifiers::NONE });
        assert!(a.agent.always.contains("edit_file") && !asking(&a));
    }

    #[test]
    fn ctrl_j_adds_a_line_and_up_brings_back_the_last_message() {
        let mut a = on_agent(LangPref::En);
        type_text(&mut a, "one");
        a.on_key(KeyEvent::new(KeyCode::Char('j'), KeyModifiers::CONTROL));
        a.on_key(KeyEvent::new(KeyCode::Enter, KeyModifiers::ALT));
        type_text(&mut a, "two");
        assert_eq!(a.agent.composer.text, "one\n\ntwo");
        let s = screen(&mut a, 80, 24);
        assert!(s[17].contains("────") && s[18].contains("> one") && s[20].contains("two"), "the composer grows:\n{s:#?}");
        press(&mut a, &[KeyCode::Enter]);
        press(&mut a, &[KeyCode::Esc]);
        assert_eq!(a.agent.conversation.activity, Activity::Stopped);
        press(&mut a, &[KeyCode::Up]);
        assert_eq!(a.agent.composer.text, "one\n\ntwo");
    }

    #[test]
    fn every_label_of_the_page_shows_in_french() {
        let mut a = on_agent(LangPref::Fr);
        send_message(&mut a, "Renomme le module.");
        run_until(&mut a, asking);
        let s = screen(&mut a, 80, 24).join("\n");
        for text in [
            "Vous",
            "Assistant",
            "▸ A réfléchi 4 s",
            "Autoriser edit_file ?",
            "risque faible",
            "[ Autoriser une fois ]",
            "[ Refuser ]",
            "En attente de votre réponse…",
            "12,4k / 200k (6 %)",
            "attend votre accord",
            "Entrée répondre",
        ] {
            assert!(s.contains(text), "{text:?} is on the page:\n{s}");
        }
        press(&mut a, &[KeyCode::Char('y')]);
        run_until(&mut a, ready);
        let s = screen(&mut a, 100, 40).join("\n");
        assert!(s.contains("autorisé une fois · 0,1 s") && s.contains("prêt"), "{s}");
        crate::i18n::set(Lang::En);
    }

    #[test]
    fn a_running_tool_shows_its_state_on_the_status_line() {
        let mut a = on_agent(LangPref::En);
        send_message(&mut a, "Rename it.");
        run_until(&mut a, |a| a.agent.conversation.activity == Activity::RunningTool);
        assert!(screen(&mut a, 80, 24).join("\n").contains("· running a tool…"));
        assert!(matches!(a.agent.conversation.turns[1].blocks.last(), Some(Block::Tool(call)) if call.state == State::Running));
    }
}
