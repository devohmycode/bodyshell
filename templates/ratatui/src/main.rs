//! Bodyshell: a terminal app on Ratatui. This file takes the terminal, runs the event loop and gives the terminal back.
//! The shell is in `app.rs`, the pages in `pages/`, the components in `components/`.

// @bodyshell:if !agents && component:agent-model
// (the agent components added one by one: no page draws them yet)
#[allow(dead_code)]
// @bodyshell:end
// @bodyshell:if agents || component:agent-model
mod agent;
// @bodyshell:end
mod app;
mod components;
mod i18n;
mod pages;
mod settings;
mod symbols;
mod terminal;
mod text;
mod theme;

use std::io;
use std::time::{Duration, Instant};

use ratatui::DefaultTerminal;
use ratatui::crossterm::event::{self, Event, KeyEventKind};

use crate::app::App;

/// The app's name, as the header and the About page show it (its first letter is the header's mark). Rename it with
/// the app.
pub const APP_NAME: &str = "Bodyshell";

fn main() -> io::Result<()> {
    let env = terminal::Env::detect();
    let path = settings::file();
    let settings = path.as_deref().map(settings::load_from).unwrap_or_default();
    let mut app = App::new(settings, path, env);
    terminal::install_panic_hook();
    let mut term = terminal::enter()?;
    let result = run(&mut term, &mut app);
    let left = terminal::leave();
    result.and(left)
}

/// Draws, waits for an event or the next tick, and starts again until the app quits.
fn run(term: &mut DefaultTerminal, app: &mut App) -> io::Result<()> {
    while !app.quit {
        term.draw(|frame| app.render(frame))?;
        let ready = event::poll(app.wait())?;
        app.on_tick(Instant::now());
        if !ready {
            continue;
        }
        // every event already there, before the next draw
        loop {
            match event::read()? {
                // Windows reports releases too: a key counts once
                Event::Key(key) if key.kind != KeyEventKind::Release => app.on_key(key),
                Event::Mouse(mouse) => app.on_mouse(mouse),
                // the next draw takes the new size
                Event::Resize(_, _) => {}
                _ => {}
            }
            if app.quit || !event::poll(Duration::ZERO)? {
                break;
            }
        }
    }
    Ok(())
}
