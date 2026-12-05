//! The About page: name, version, runtime, terminal, settings file, licences.

use ratatui::text::Line;
use ratatui::widgets::{Paragraph, Widget};

use super::{Doc, label_width, setting, settings_file, text_width};
use crate::APP_NAME;
use crate::app::{App, depth_name};
use crate::i18n::{tr, tr_with};
use crate::text::wrap;
use crate::theme::Theme;

/// The versions the page names; a test keeps them in step with `Cargo.lock`.
const RATATUI: &str = "0.30";
const CROSSTERM: &str = "0.29";

pub fn doc<'a>(app: &'a App, t: &'a Theme, width: u16) -> Doc<'a> {
    let mut doc = Doc::default();
    doc.title(tr("About"), t);
    doc.blank();
    let terminal = app.env.terminal.clone().unwrap_or_else(|| tr("unknown terminal").to_string());
    let rows = [
        (tr("Name"), APP_NAME.to_string()),
        (tr("Version"), env!("CARGO_PKG_VERSION").to_string()),
        (tr("Runtime"), tr_with("Rust, Ratatui {ratatui} and crossterm {crossterm}", &[("ratatui", &RATATUI), ("crossterm", &CROSSTERM)])),
        (tr("Terminal"), format!("{terminal}, {}", depth_name(app.env.depth))),
        (tr("Settings file"), settings_file(app)),
        (tr("Licences"), tr("MIT (LICENSE). Ratatui and crossterm: MIT (THIRD_PARTY_NOTICES.md).").to_string()),
    ];
    let labels: Vec<&str> = rows.iter().map(|(l, _)| *l).collect();
    let lw = label_width(&labels, width);
    for (label, value) in rows {
        let lines = wrap(&value, width.saturating_sub(lw) as usize);
        let w = lines.iter().map(|l| text_width(l)).max().unwrap_or(0);
        let h = lines.len() as u16;
        let text: Vec<Line> = lines.into_iter().map(|l| Line::styled(l, t.text())).collect();
        setting(&mut doc, t, width, lw, label, false, None, (w, h), None, move |a, b| Paragraph::new(text).render(a, b));
    }
    doc.blank();
    doc.para(tr("Made from the ratatui template of create-bodyshell."), t.muted(), width, 0);
    doc
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::app::Page;
    use crate::app::tests::{app, draw};

    #[test]
    fn the_page_names_the_app_its_version_and_its_settings_file() {
        let mut a = app();
        a.open(Page::About);
        let s = draw(&mut a, 100, 30).join("\n");
        assert!(s.contains(APP_NAME) && s.contains(env!("CARGO_PKG_VERSION")), "{s}");
        assert!(s.contains("Rust, Ratatui 0.30 and crossterm 0.29"));
        assert!(s.contains("THIRD_PARTY_NOTICES.md"));
    }

    #[test]
    fn the_versions_named_are_those_of_cargo_lock() {
        let lock = std::fs::read_to_string(concat!(env!("CARGO_MANIFEST_DIR"), "/Cargo.lock")).unwrap();
        for (name, version) in [("ratatui", RATATUI), ("crossterm", CROSSTERM)] {
            assert!(lock.contains(&format!("name = \"{name}\"\nversion = \"{version}.")), "Cargo.lock holds {name} {version}");
        }
    }
}
