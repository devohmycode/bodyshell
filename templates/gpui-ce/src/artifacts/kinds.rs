//! The kinds of artifact the gallery offers, as Claude's desktop app does (Documents, Slides, Sheets, Design, Data,
//! Whiteboard), and the two the demonstration already had (Markdown and code): their names, icon, colour, and the
//! page a new one starts from.
//!
//! Each HTML kind starts from a page of its own (`starters/*.html`, built into the app) that may load a small script
//! of the app (`runtime/*.js`, see [`runtime`]) by a relative address, so the same page works in the preview, in the
//! one-file export and in the browser.

use gpui_kit::assets::IconName as L;
use serde::{Deserialize, Serialize};

use crate::ai::look::Hue;
use crate::i18n::{localized, tr};

#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Kind {
    Document,
    Slides,
    Sheet,
    Design,
    Data,
    Whiteboard,
    Markdown,
    Code,
}

impl Kind {
    /// The six kinds of the gallery's "Create something new", in its order.
    pub const GALLERY: [Kind; 6] = [Kind::Document, Kind::Slides, Kind::Sheet, Kind::Design, Kind::Data, Kind::Whiteboard];
    /// Every kind, for the gallery's filter.
    pub const ALL: [Kind; 8] = [Kind::Document, Kind::Slides, Kind::Sheet, Kind::Design, Kind::Data, Kind::Whiteboard, Kind::Markdown, Kind::Code];

    /// The tile's name, and the filter's.
    pub fn plural(self) -> &'static str {
        match self {
            Kind::Document => tr("Documents"),
            Kind::Slides => tr("Slides"),
            Kind::Sheet => tr("Spreadsheets"),
            Kind::Design => tr("Design"),
            Kind::Data => tr("Data"),
            Kind::Whiteboard => tr("Whiteboard"),
            Kind::Markdown => tr("Markdown"),
            Kind::Code => tr("Code"),
        }
    }

    /// One of the kind, under its title.
    pub fn one(self) -> &'static str {
        match self {
            Kind::Document => tr("Document"),
            Kind::Slides => tr("Slides"),
            Kind::Sheet => tr("Spreadsheet"),
            Kind::Design => tr("Design"),
            Kind::Data => tr("Dashboard"),
            Kind::Whiteboard => tr("Whiteboard"),
            Kind::Markdown => tr("Markdown document"),
            Kind::Code => tr("Code"),
        }
    }

    /// The title a new one gets (a number follows when it is taken).
    pub fn new_title(self) -> &'static str {
        match self {
            Kind::Document => tr("New document"),
            Kind::Slides => tr("New slides"),
            Kind::Sheet => tr("New spreadsheet"),
            Kind::Design => tr("New mock-up"),
            Kind::Data => tr("New dashboard"),
            Kind::Whiteboard => tr("New whiteboard"),
            Kind::Markdown => tr("New Markdown document"),
            Kind::Code => tr("New code"),
        }
    }

    pub fn icon(self) -> L {
        match self {
            Kind::Document => L::FileText,
            Kind::Slides => L::Presentation,
            Kind::Sheet => L::Sheet,
            Kind::Design => L::Palette,
            Kind::Data => L::ChartColumn,
            Kind::Whiteboard => L::Shapes,
            Kind::Markdown => L::FileText,
            Kind::Code => L::FileCode,
        }
    }

    pub fn hue(self) -> Hue {
        match self {
            Kind::Document => Hue::Blue,
            Kind::Slides => Hue::Orange,
            Kind::Sheet => Hue::Green,
            Kind::Design => Hue::Pink,
            Kind::Data => Hue::Violet,
            Kind::Whiteboard => Hue::Amber,
            Kind::Markdown | Kind::Code => Hue::Gray,
        }
    }

    /// Whether the tile wears a "Beta" badge.
    pub fn beta(self) -> bool {
        matches!(self, Kind::Sheet | Kind::Whiteboard)
    }

    /// The page a new one starts from, in the interface's language, and the files it comes with (under `assets/`).
    pub fn starter(self) -> Option<Starter> {
        let html = match self {
            Kind::Document => localized(DOCUMENT, DOCUMENT_FR),
            Kind::Slides => localized(SLIDES, SLIDES_FR),
            Kind::Design => localized(DESIGN, DESIGN_FR),
            Kind::Data => localized(DATA, DATA_FR),
            Kind::Sheet => localized(SHEET, SHEET_FR),
            Kind::Whiteboard => localized(BOARD, BOARD_FR),
            _ => return None,
        };
        let assets = if self == Kind::Document { DOCUMENT_ASSETS } else { &[] };
        Some(Starter { html, assets })
    }
}

/// A new artifact's page and its attachments.
pub struct Starter {
    pub html: &'static str,
    pub assets: &'static [(&'static str, &'static [u8])],
}

// Each page in English (`starters/`) and in French (`starters/fr/`).
const DOCUMENT: &str = include_str!("starters/document.html");
const DOCUMENT_FR: &str = include_str!("starters/fr/document.html");
const DOCUMENT_ASSETS: &[(&str, &[u8])] = &[("cover.svg", COVER.as_bytes())];
const SLIDES: &str = include_str!("starters/slides.html");
const SLIDES_FR: &str = include_str!("starters/fr/slides.html");
const DESIGN: &str = include_str!("starters/design.html");
const DESIGN_FR: &str = include_str!("starters/fr/design.html");
const DATA: &str = include_str!("starters/data.html");
const DATA_FR: &str = include_str!("starters/fr/data.html");
const SHEET: &str = include_str!("starters/sheet.html");
const SHEET_FR: &str = include_str!("starters/fr/sheet.html");
const BOARD: &str = include_str!("starters/board.html");
const BOARD_FR: &str = include_str!("starters/fr/board.html");
/// The document's cover (kept in the code rather than in an `.svg` file, which some shared folders stamp with
/// metadata).
const COVER: &str = r##"<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 480" width="1200" height="480">
<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f6fde"/><stop offset="0.55" stop-color="#8f7cf4"/><stop offset="1" stop-color="#ffb38a"/></linearGradient>
<radialGradient id="sun" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#fff6d8"/><stop offset="1" stop-color="#ffd27a"/></radialGradient>
</defs>
<rect width="1200" height="480" fill="url(#sky)"/>
<circle cx="840" cy="300" r="92" fill="url(#sun)" opacity="0.95"/>
<path d="M0 330 C 180 260 330 270 470 320 S 760 380 900 330 S 1110 270 1200 300 V480 H0Z" fill="#5a4fc4" opacity="0.75"/>
<path d="M0 380 C 220 330 380 350 560 392 S 880 440 1020 400 S 1160 360 1200 372 V480 H0Z" fill="#3b2f8f"/>
<path d="M0 430 C 260 400 470 418 640 444 S 980 470 1200 440 V480 H0Z" fill="#261d63"/>
<g fill="#ffffff" opacity="0.8"><circle cx="160" cy="90" r="2"/><circle cx="310" cy="54" r="1.6"/><circle cx="520" cy="112" r="1.8"/><circle cx="1040" cy="76" r="2"/><circle cx="700" cy="40" r="1.4"/></g>
</svg>"##;

/// The app's own scripts a page may load as `runtime/<name>` (built into the app, never read from the disk): what
/// turns sections into slides, frames a mock-up, draws charts from a block of data, makes a spreadsheet or a whiteboard of one. `None` for any other name. Pure.
pub fn runtime(name: &str) -> Option<&'static str> {
    match name {
        "slides.js" => Some(include_str!("runtime/slides.js")),
        "design.js" => Some(include_str!("runtime/design.js")),
        "charts.js" => Some(include_str!("runtime/charts.js")),
        "sheet.js" => Some(include_str!("runtime/sheet.js")),
        "board.js" => Some(include_str!("runtime/board.js")),
        _ => None,
    }
}
