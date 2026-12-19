//! The live agent on the Conversation page: what `AiDemo` does with Claude Code when it answers. The state is on
//! `AiDemo` (`turns`, `claude`, `session`, `run`); this module starts a turn, takes its events into the page as they
//! come, and stops it.

use std::time::Duration;

use gpui_kit::*;

use super::{Agent as _, AgentEvent, RunRequest, Turn};
use crate::app::Shell;
use crate::pages::agents::AiDemo;

impl AiDemo {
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
    pub fn start_turn(&mut self, index: usize, prompt: String, cx: &mut Context<Shell>) {
        let Some(claude) = &self.claude else { return };
        let request = RunRequest {
            prompt,
            model: self.claude_model().map(str::to_string),
            effort: Some(["low", "medium", "high", "max"][self.effort.min(3)].to_string()),
            access: match self.access {
                0 => super::Access::Ask,
                1 => super::Access::Plan,
                _ => super::Access::Act,
            },
            cwd: Self::folder(),
            resume: self.session.clone(),
        };
        self.run = Some((index, claude.run(request)));
        self.turns.insert(index, Turn::new());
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
            if let AgentEvent::Started { session, .. } = &event {
                self.session = Some(session.clone());
            }
            turn.apply(event);
        }
        if closed && turn.running() {
            turn.apply(AgentEvent::Failed(String::new()));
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
