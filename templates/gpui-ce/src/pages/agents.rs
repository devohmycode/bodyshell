//! What the "AI agents" pages show and change, kept on the shell: the draft and its mentions, the transcript's folds
//! and answers, the orchestration's clock, the browser's steps, the comparison's choice, the plugins. Nothing here is
//! kept between runs: it is a demonstration, to be replaced by your app's own state. (The artifacts are kept on the
//! disk: see `crate::artifacts`.)
//!
//! A ticker (`Shell::new` starts it) moves what runs by itself (the orchestration, the browser driven by its agent,
//! the replies to what is sent, the HTML preview) and redraws only while one of those pages is shown and something
//! moved.

use std::collections::HashMap;
use std::time::{Duration, Instant};

use gpui_kit::component::input::{InputEvent, InputState, TextareaState};
use gpui_kit::*;

use crate::ai::chat::{Leave, Review};
use crate::ai::composer::{self, Mention};
use crate::app::{Page, Shell};
use crate::i18n::{tr, tr_key};
use crate::live::{self, Agent as _};

pub struct AiDemo {
    // ---- conversation
    pub draft: Entity<TextareaState>,
    /// The mention being typed, while its list is shown.
    pub mention: Option<Mention>,
    /// The row lit in that list.
    pub mention_lit: usize,
    /// A token whose list Escape put away (by where it starts), until the caret leaves it.
    pub mention_closed: Option<usize>,
    pub picker_open: bool,
    pub model: usize,
    pub effort: usize,
    /// The access mode: 0 asks before acting, 1 plans first, 2 acts on its own.
    pub access: usize,
    pub thought_open: bool,
    pub activity_open: bool,
    pub output_open: bool,
    pub deck_open: bool,
    pub review: Review,
    pub leave: Leave,
    pub liked: Option<bool>,
    pub attachments: Vec<&'static str>,
    /// What was sent in this run, and when (the reply comes a few seconds later).
    pub sent: Vec<(String, Instant)>,
    /// The live agent's turns, by the message of `sent` they answer (a message with none gets the demonstration
    /// reply).
    pub turns: HashMap<usize, live::Turn>,
    /// Claude Code, when it is installed: it answers what is sent while a Claude model is chosen.
    pub claude: Option<live::claude::ClaudeCode>,
    /// The agent's session, carried from turn to turn so that it remembers the conversation.
    pub session: Option<String>,
    /// The turn under way, by its message.
    pub run: Option<(usize, live::Run)>,
    /// The conversation's scroll: it follows what comes in while it is at the bottom.
    pub chat_scroll: ScrollHandle,
    /// Which message sent ↑ and ↓ have brought back into the draft.
    pub history_at: Option<usize>,
    // ---- orchestration
    pub run_from: Instant,
    pub paused_at: Option<Instant>,
    // ---- comparison and benchmarks
    pub bench_view: usize,
    pub preferred: Option<usize>,
    // ---- browser
    pub step: usize,
    pub playing: bool,
    /// The person took the controls back.
    pub human: bool,
    pub step_at: Instant,
    /// The answer to the payment the agent asked leave for.
    pub pay: Leave,
    pub annotate: bool,
    // ---- providers
    pub workload: u8,
    pub cache_share: u8,
    // ---- plugins
    pub plugin_tab: usize,
    pub plugins_on: Vec<bool>,
    pub plugins_allowed: Vec<bool>,
    pub consent: Option<usize>,
    pub plugin_search: Entity<InputState>,
}

/// The length of the orchestration's run, in seconds.
pub const RUN_SECONDS: f32 = 48.0;

impl AiDemo {
    pub fn new(window: &mut Window, cx: &mut Context<Shell>) -> (Self, Vec<Subscription>) {
        let draft = cx.new(|cx| TextareaState::new(window, cx).auto_grow(1, 6).placeholder(tr("Ask anything… @ a file, / a command, $ a skill")));
        let plugin_search = cx.new(|cx| InputState::new(window, cx).placeholder(tr("Search a plugin, a server, a command")));
        let subs = vec![
            cx.subscribe_in(&draft, window, |this: &mut Shell, _, event: &InputEvent, _, cx| {
                if matches!(event, InputEvent::Change) {
                    this.ai.follow_draft(cx);
                    cx.notify();
                }
            }),
            cx.subscribe_in(&plugin_search, window, |_: &mut Shell, _, event: &InputEvent, _, cx| {
                if matches!(event, InputEvent::Change) {
                    cx.notify();
                }
            }),
            // the composer's keys (Enter, Escape, ↑ ↓, Tab), taken before the draft's own bindings would turn them
            // into a new line or a caret move
            {
                let shell = cx.entity().downgrade();
                cx.intercept_keystrokes(move |event, window, cx| {
                    let k = &event.keystroke;
                    let m = &k.modifiers;
                    if m.control || m.alt || m.platform || m.function {
                        return;
                    }
                    let (key, shift) = (k.key.clone(), m.shift);
                    let taken = shell
                        .update(cx, |this, cx| {
                            if this.page != Page::Chat || this.replay.visible || !this.ai.draft.read(cx).focus_handle(cx).is_focused(window) {
                                return false;
                            }
                            let taken = this.ai.key(&key, shift, window, cx);
                            if taken {
                                cx.notify();
                            }
                            taken
                        })
                        .unwrap_or(false);
                    if taken {
                        cx.stop_propagation();
                    }
                })
            },
        ];
        let now = Instant::now();
        let demo = Self {
            draft,
            mention: None,
            mention_lit: 0,
            mention_closed: None,
            picker_open: false,
            model: 0,
            effort: 2,
            access: 0,
            thought_open: false,
            activity_open: true,
            output_open: false,
            deck_open: false,
            review: Review::Pending,
            leave: Leave::Asked,
            liked: None,
            attachments: vec!["capture-paiement.png"],
            sent: Vec::new(),
            turns: HashMap::new(),
            claude: live::claude::ClaudeCode::find(),
            session: None,
            run: None,
            chat_scroll: ScrollHandle::new(),
            history_at: None,
            run_from: now,
            paused_at: None,
            bench_view: 2,
            preferred: None,
            step: 0,
            playing: true,
            human: false,
            step_at: now,
            pay: Leave::Asked,
            annotate: false,
            workload: 20,
            cache_share: 40,
            plugin_tab: 0,
            plugins_on: vec![true, true, true, false, true, false],
            plugins_allowed: vec![true, true, true, true, true, false],
            consent: None,
            plugin_search,
        };
        (demo, subs)
    }

    /// Starts the ticker: four times a second it moves what runs by itself, and redraws when that changed something
    /// on the page shown.
    pub fn start_ticker(target: AnyWindowHandle, cx: &mut Context<Shell>) {
        cx.spawn(async move |this, cx| {
            loop {
                cx.background_executor().timer(Duration::from_millis(250)).await;
                let alive = cx.update_window(target, |_, window, cx| {
                    this.update(cx, |shell, cx| {
                        let moved = shell.ai.tick(shell.page);
                        // (the artifacts: what the HTML page sent, its reload once typing has paused, the notice)
                        let noted = shell.artifacts.tick(window, cx);
                        // (the plugins: their pages' messages, the MCP server's requests, the consents waiting)
                        let plugged = shell.tick_plugins(window, cx);
                        if moved || noted || plugged {
                            cx.notify();
                        }
                    })
                });
                if !matches!(alive, Ok(Ok(()))) {
                    break;
                }
            }
        })
        .detach();
    }

    /// Moves what runs by itself; whether the page shown should be drawn again.
    fn tick(&mut self, page: Page) -> bool {
        let now = Instant::now();
        // the browser's agent takes a step every 1.8 s while its page is shown, and stops at the payment, which needs
        // your leave
        let mut browser_moved = false;
        if page == Page::Browser && self.playing && !self.human && self.step < BROWSER_LAST && now.duration_since(self.step_at) >= Duration::from_millis(1800) {
            self.step += 1;
            self.step_at = now;
            browser_moved = true;
            if self.step == BROWSER_LAST {
                self.playing = false;
            }
        }
        match page {
            Page::Chat => self.run.is_some() || self.sent.iter().any(|(_, at)| now.duration_since(*at) < Duration::from_secs(5)),
            Page::Orchestration => self.paused_at.is_none() && self.run_seconds() < RUN_SECONDS + 0.5,
            Page::Browser => browser_moved,
            _ => false,
        }
    }

    /// How far the orchestration has run, in seconds (it holds while paused).
    pub fn run_seconds(&self) -> f32 {
        let until = self.paused_at.unwrap_or_else(Instant::now);
        until.duration_since(self.run_from).as_secs_f32().min(RUN_SECONDS)
    }

    pub fn toggle_pause(&mut self) {
        match self.paused_at.take() {
            Some(at) => self.run_from += Instant::now().duration_since(at),
            None => self.paused_at = Some(Instant::now()),
        }
    }

    pub fn restart_run(&mut self) {
        self.run_from = Instant::now();
        self.paused_at = None;
    }

    pub fn restart_browser(&mut self) {
        self.step = 0;
        self.playing = true;
        self.human = false;
        self.pay = Leave::Asked;
        self.step_at = Instant::now();
    }

    // ---- the draft

    /// Reads the mention the caret is in, after an edit.
    fn follow_draft(&mut self, cx: &mut Context<Shell>) {
        let (text, cursor) = {
            let d = self.draft.read(cx);
            (d.value().to_string(), d.cursor())
        };
        let found = composer::token_at(&text, cursor);
        match (&found, self.mention_closed) {
            (Some(m), Some(start)) if m.start == start => self.mention = None,
            _ => {
                if found.as_ref().map(|m| m.start) != self.mention.as_ref().map(|m| m.start) {
                    self.mention_lit = 0;
                }
                self.mention_closed = None;
                self.mention = found;
            }
        }
        self.picker_open = false;
    }

    /// What the mention list shows now.
    pub fn mention_rows(&self) -> Vec<&'static composer::Item> {
        match &self.mention {
            Some(m) => composer::matches(composer::items_for(m.trigger), &m.query),
            None => Vec::new(),
        }
    }

    /// Takes a row of the mention list into the draft.
    pub fn pick_mention(&mut self, row: usize, window: &mut Window, cx: &mut Context<Shell>) {
        let Some(m) = self.mention.clone() else { return };
        let Some(item) = self.mention_rows().get(row).copied() else { return };
        let (text, cursor) = {
            let d = self.draft.read(cx);
            (d.value().to_string(), d.cursor())
        };
        let (new_text, caret) = composer::pick_into(&text, &m, cursor, item.insert);
        self.draft.update(cx, |d, cx| {
            d.set_value(new_text, window, cx);
            d.set_selected_range(caret..caret, cx);
            d.focus(window, cx);
        });
        self.mention = None;
    }

    /// A key pressed in the draft; whether the composer took it. The mention list takes ↑ ↓ Enter Tab and Escape while
    /// it is shown; Escape stops the turn under way or closes the model picker; Enter sends (Shift+Enter goes to the
    /// next line); ↑ and ↓ go through the messages sent, while the draft is empty or holds one of them unchanged.
    pub fn key(&mut self, key: &str, shift: bool, window: &mut Window, cx: &mut Context<Shell>) -> bool {
        let rows = self.mention_rows().len();
        if self.mention.is_some() && rows > 0 {
            match key {
                "up" => self.mention_lit = (self.mention_lit + rows - 1) % rows,
                "down" => self.mention_lit = (self.mention_lit + 1) % rows,
                "enter" | "tab" => self.pick_mention(self.mention_lit.min(rows - 1), window, cx),
                "escape" => {
                    self.mention_closed = self.mention.as_ref().map(|m| m.start);
                    self.mention = None;
                }
                _ => return false,
            }
            return true;
        }
        match key {
            "escape" if self.run.is_some() => self.stop(),
            "escape" if self.picker_open => self.picker_open = false,
            "enter" if !shift => self.send(window, cx),
            "up" | "down" if !shift => return self.recall(key == "up", window, cx),
            _ => return false,
        }
        true
    }

    /// Brings back the message sent before (`up`) or after the one in the draft; whether it did.
    fn recall(&mut self, up: bool, window: &mut Window, cx: &mut Context<Shell>) -> bool {
        let draft = self.draft.read(cx).value().to_string();
        let count = self.sent.len();
        let shown = self.history_at.filter(|&i| i < count && self.sent[i].0 == draft);
        let next = match (up, shown) {
            (true, None) if draft.trim().is_empty() && count > 0 => Some(count - 1),
            (true, Some(i)) => Some(i.saturating_sub(1)),
            (false, Some(i)) if i + 1 < count => Some(i + 1),
            (false, Some(_)) => None,
            // a draft of your own: the keys move its caret
            _ => return false,
        };
        let text = next.map_or_else(String::new, |i| self.sent[i].0.clone());
        self.history_at = next;
        let end = text.len();
        self.draft.update(cx, |d, cx| {
            d.set_value(text, window, cx);
            d.set_selected_range(end..end, cx);
        });
        self.mention = None;
        true
    }

    /// Sends the draft: it joins the conversation, and a reply follows: the live agent's when one answers, else the
    /// demonstration's. Nothing is sent while a turn is under way.
    pub fn send(&mut self, window: &mut Window, cx: &mut Context<Shell>) {
        let text = self.draft.read(cx).value().trim().to_string();
        if text.is_empty() || self.run.is_some() {
            return;
        }
        if text == "/clear" {
            self.sent.clear();
            self.turns.clear();
            self.session = None;
        } else {
            self.sent.push((text.clone(), Instant::now()));
            self.chat_scroll.scroll_to_bottom();
            if self.live() {
                self.start_turn(self.sent.len() - 1, text, cx);
            }
        }
        self.draft.update(cx, |d, cx| d.set_value("", window, cx));
        self.mention = None;
        self.history_at = None;
        self.attachments.clear();
    }

    /// Whether a live agent answers: Claude Code is installed and a Claude model is chosen.
    pub fn live(&self) -> bool {
        self.claude.is_some() && self.claude_model().is_some()
    }

    /// Claude Code's name for the model chosen, when it is one of Claude's.
    fn claude_model(&self) -> Option<&'static str> {
        let m = &crate::ai::provider::MODELS[self.model.min(crate::ai::provider::MODELS.len() - 1)];
        match (m.provider, m.name) {
            ("claude", "Claude Opus") => Some("opus"),
            ("claude", "Claude Sonnet") => Some("sonnet"),
            ("claude", "Claude Haiku") => Some("haiku"),
            _ => None,
        }
    }

    /// The folder the live agent works in: the one the app was started from.
    pub fn folder() -> std::path::PathBuf {
        std::env::current_dir().unwrap_or_else(|_| dirs::home_dir().unwrap_or_default())
    }

    /// Starts the live agent's turn for message `index`, and a task that takes its events into the page as they come.
    fn start_turn(&mut self, index: usize, prompt: String, cx: &mut Context<Shell>) {
        let Some(claude) = &self.claude else { return };
        let request = live::RunRequest {
            prompt,
            model: self.claude_model().map(str::to_string),
            effort: Some(["low", "medium", "high", "max"][self.effort.min(3)].to_string()),
            access: match self.access {
                0 => live::Access::Ask,
                1 => live::Access::Plan,
                _ => live::Access::Act,
            },
            cwd: Self::folder(),
            resume: self.session.clone(),
        };
        self.run = Some((index, claude.run(request)));
        self.turns.insert(index, live::Turn::new());
        cx.spawn(async move |this, cx| {
            loop {
                cx.background_executor().timer(Duration::from_millis(60)).await;
                let going = this.update(cx, |shell, cx| {
                    let going = shell.ai.pump();
                    cx.notify();
                    going
                });
                if !matches!(going, Ok(true)) {
                    break;
                }
            }
        })
        .detach();
    }

    /// Takes the events that have arrived into the turn under way; whether it still runs.
    fn pump(&mut self) -> bool {
        let Some((index, run)) = &self.run else { return false };
        let index = *index;
        let (events, closed) = run.drain();
        // the conversation follows what comes in while it is at its bottom (scrolled up, it stays where it is)
        let (offset, max) = (self.chat_scroll.offset().y, self.chat_scroll.max_offset().y);
        if !events.is_empty() && -offset >= max - px(48.) {
            self.chat_scroll.scroll_to_bottom();
        }
        let turn = self.turns.entry(index).or_default();
        for event in events {
            if let live::AgentEvent::Started { session, .. } = &event {
                self.session = Some(session.clone());
            }
            turn.apply(event);
        }
        if closed && turn.running() {
            turn.apply(live::AgentEvent::Failed(String::new()));
        }
        if turn.running() {
            return true;
        }
        self.run = None;
        false
    }

    /// Stops the turn under way.
    pub fn stop(&mut self) {
        if let Some((_, run)) = &self.run {
            run.stop.stop();
        }
    }

}

/// The browser's steps: what the agent does, the screen it is on, where it points (a share of the page's width and
/// height), and the address.
pub struct BrowserStep {
    pub what: &'static str,
    pub screen: u8,
    pub at: (f32, f32),
    pub address: &'static str,
}

pub const BROWSER_STEPS: [BrowserStep; 8] = [
    BrowserStep { what: tr_key("Opens maison-lumen.example"), screen: 0, at: (0.50, 0.45), address: tr_key("maison-lumen.example") },
    BrowserStep { what: tr_key("Clicks in the search"), screen: 0, at: (0.50, 0.075), address: tr_key("maison-lumen.example") },
    BrowserStep { what: tr_key("Types “desk lamp”"), screen: 0, at: (0.50, 0.075), address: tr_key("maison-lumen.example") },
    BrowserStep { what: tr_key("Opens “Arc lamp, brass”"), screen: 1, at: (0.50, 0.40), address: tr_key("maison-lumen.example/search?q=desk+lamp") },
    BrowserStep { what: tr_key("Picks the Brass finish"), screen: 2, at: (0.66, 0.47), address: tr_key("maison-lumen.example/arc-lamp") },
    BrowserStep { what: tr_key("Adds to the cart"), screen: 2, at: (0.72, 0.66), address: tr_key("maison-lumen.example/arc-lamp") },
    BrowserStep { what: tr_key("Opens the cart"), screen: 3, at: (0.93, 0.075), address: tr_key("maison-lumen.example/cart") },
    BrowserStep { what: tr_key("Wants to pay €129.00"), screen: 3, at: (0.72, 0.70), address: tr_key("maison-lumen.example/cart") },
];

/// The last step: the payment, which waits for your leave.
pub const BROWSER_LAST: usize = BROWSER_STEPS.len() - 1;
