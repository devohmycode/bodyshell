//! The command palette: Ctrl+K, or the magnifier of the title bar, opens a field over the page, and what is typed there
//! finds a page or a tab of Appearance to go to, or an action to run. Each answers to its name, in English and in French
//! whatever the language of the interface, to words that mean the same and to its group, without the accents or the case.
//! When nothing does, one wrong letter in a word is forgiven.
//!
//! The field keeps the keyboard's focus: the keys that move the choice reach the window (`app.rs`), which gives them to
//! [`key`]. To name something new, a line in [`everything`]; for a page, its other words in [`words_of`].

use gpui_kit::assets::IconName as L;
use gpui_kit::component::input::{InputEvent, InputState};
use gpui_kit::component::scroll::Scrollbar;
use gpui_kit::component::{Icon, h_flex, v_flex};
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::*;

use crate::app::{Page, Shell, act};
use crate::controls;
use crate::custom::keys::Action;
use crate::custom::layout::Title;
// @bodyshell:if agents
use crate::custom::plugins::{self, PluginCommand};
// @bodyshell:end
use crate::custom::{self, Layer};
use crate::i18n::{french, tr, tr_key, tr_with};
use crate::pages::appearance::Tab;
use crate::pages::shortcuts;
use crate::theme::{self, Palette};

/// How many of the pages shown before come first while nothing is typed.
const RECENT: usize = 5;
/// The most lines shown.
const MOST: usize = 60;

/// Words that say nothing of what is looked for, as [`plain`] writes them: "open the settings" looks for the settings.
const ASIDE: &[&str] = &[
    "le", "la", "les", "l", "un", "une", "des", "de", "du", "d", "au", "aux", "vers", "dans", "sur", "mon", "ma", "mes", "the", "a", "an", "of",
    "for", "to", "in", "on", "my", "aller", "va", "go", "ouvrir", "ouvre", "open", "afficher", "affiche", "montrer", "voir", "show", "see",
    "changer", "change", "choisir", "choose", "lancer", "run", "page",
];

/// Where a line leads.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Target {
    Page(Page),
    /// A tab of the Appearance page.
    Look(Tab),
    /// An action, of those a shortcut runs.
    Run(Action),
}

/// A name as it is shown, and as the search reads it: in English and in French, whatever the interface speaks.
#[derive(Clone, Debug)]
struct Name {
    shown: String,
    read: Vec<String>,
}

impl Name {
    fn new(shown: &str, en: &str, fr: &str) -> Self {
        let mut read = vec![plain(shown), plain(en), plain(fr)];
        read.dedup();
        Self { shown: shown.to_string(), read }
    }

    /// A text of the interface.
    fn of(en: &'static str) -> Self {
        Self::new(tr(en), en, french(en).unwrap_or(en))
    }

    /// A name someone gave: the same in both languages.
    fn given(name: &str) -> Self {
        Self::new(name, name, name)
    }
}

/// A line of the palette.
#[derive(Clone, Debug)]
pub struct Line {
    target: Target,
    icon: L,
    name: Name,
    /// What it holds, or what it comes from.
    detail: Option<Name>,
    /// Its group in the pane, or what it is: the badge at its end.
    group: Name,
    /// Other words for it, in both languages, as [`plain`] writes them. They are searched, never shown.
    words: &'static [&'static str],
}

impl Line {
    fn new(target: Target, icon: L, name: Name, group: Name, words: &'static [&'static str]) -> Self {
        Self { target, icon, name, detail: None, group, words }
    }

    fn detail(mut self, detail: Name) -> Self {
        self.detail = Some(detail);
        self
    }
}

/// Other words for a page.
fn words_of(page: Page) -> &'static [&'static str] {
    match page {
        Page::Home => &["dashboard", "tableau de bord", "start page", "page de demarrage", "welcome", "bienvenue", "getting started", "pour commencer"],
        // @bodyshell:if gallery
        Page::Components => &["controls", "controles", "gallery", "galerie", "buttons", "boutons", "fields", "champs", "menus", "dialogs", "dialogues", "tables", "tableaux", "tree", "arbre"],
        Page::Glass => &["panels", "panneaux", "blurred", "floute"],
        // @bodyshell:end
        // @bodyshell:if agents
        Page::Chat => &[
            "chat", "discussion", "session", "messages", "prompt", "composer", "tools", "outils", "approvals", "accords", "recording", "enregistrement", "replay", "rejouer",
        ],
        Page::Orchestration => &["sub-agents", "sous-agents", "team", "equipe", "graph", "graphe", "timeline", "chronologie", "delegate", "deleguer"],
        Page::Compare => &["compare", "comparer", "side by side", "cote a cote", "benchmarks", "bancs d'essai", "score", "cost", "cout"],
        Page::Browser => &["web", "internet", "site", "address", "adresse", "url"],
        Page::Artifacts => &[
            "documents", "pages", "slides", "presentation", "diapositives", "spreadsheets", "tableur", "feuille de calcul", "design", "whiteboard", "tableau blanc",
            "data", "donnees", "html", "gallery", "galerie",
        ],
        Page::Providers => &["models", "modeles", "quotas", "limits", "limites", "usage", "consommation", "prices", "prix", "tarifs", "cost", "cout"],
        Page::Plugins => &["skills", "competences", "mcp", "servers", "serveurs", "extensions", "add-ons", "commands", "commandes", "hooks", "tools", "outils"],
        // @bodyshell:end
        Page::Appearance => &["settings", "parametres", "reglages", "preferences", "options"],
        Page::About => &["version", "licences", "licenses", "credits", "settings folder", "dossier des reglages"],
        // @bodyshell:if agents
        Page::Plugin(_) => &["plugin", "extension"],
        // @bodyshell:end
    }
}

/// The tabs of the Appearance page, with what they hold and other words for it.
const LOOKS: [(Tab, L, &str, &[&str]); 5] = [
    (Tab::Theme, L::Palette, tr_key("Light or dark, colours, shapes"), &[
        "dark", "light", "black", "oled", "sombre", "clair", "noir", "accentuation", "colour", "color", "couleur", "look", "habillage", "shapes", "formes", "corners", "coins",
        "arrondis", "row height", "hauteur des lignes", "pane width", "largeur du volet",
    ]),
    (Tab::Window, L::AppWindow, tr_key("Material, transparency, animations"), &["mica", "acrylic", "acrylique", "material", "materiau", "transparency", "transparence", "glass", "verre", "blur", "flou", "frost", "givre", "tint", "teinte", "animations"]),
    (Tab::Text, L::Type, tr_key("Font and text size"), &["font", "police", "text size", "taille du texte", "zoom", "characters", "caracteres", "letters", "lettres", "titles", "titres"]),
    (Tab::Shortcuts, L::Keyboard, tr_key("The keys of each action"), &["keyboard", "clavier", "keys", "touches", "hotkeys", "keybindings", "raccourcis clavier", "keyboard shortcuts"]),
    (Tab::General, L::SlidersHorizontal, tr_key("Language, notifications, customizations"), &[
        "language", "langue", "english", "anglais", "french", "francais", "notifications", "toasts", "customizations", "personnalisations", "history", "historique", "safe mode",
        "mode sans echec", "restore", "restaurer", "reset", "reinitialiser",
    ]),
];

/// Other words for an action of the app.
fn words_for(action: Action) -> &'static [&'static str] {
    match action {
        Action::TogglePane => &["sidebar", "barre laterale", "side panel", "panneau lateral", "menu", "collapse", "hide", "masquer", "reduire"],
        Action::ToggleTheme => &["dark mode", "light mode", "mode sombre", "mode clair", "night", "nuit", "jour"],
        Action::Undo => &["revert", "defaire", "history", "historique"],
        Action::Reload => &["reload", "refresh", "recharger", "actualiser"],
        _ => &[],
    }
}

/// A text in lower case, without its accents: what is typed and what is searched are compared so. Pure.
pub fn plain(text: &str) -> String {
    let mut out = String::with_capacity(text.len());
    for c in text.chars().flat_map(char::to_lowercase) {
        match c {
            'à' | 'á' | 'â' | 'ã' | 'ä' | 'å' => out.push('a'),
            'ç' => out.push('c'),
            'è' | 'é' | 'ê' | 'ë' => out.push('e'),
            'ì' | 'í' | 'î' | 'ï' => out.push('i'),
            'ñ' => out.push('n'),
            'ò' | 'ó' | 'ô' | 'õ' | 'ö' => out.push('o'),
            'ù' | 'ú' | 'û' | 'ü' => out.push('u'),
            'ý' | 'ÿ' => out.push('y'),
            'œ' => out.push_str("oe"),
            'æ' => out.push_str("ae"),
            '’' => out.push('\''),
            // (an accent typed as a character of its own)
            '\u{0300}'..='\u{036F}' => {}
            c => out.push(c),
        }
    }
    out
}

fn words_in(text: &str) -> impl Iterator<Item = &str> {
    text.split(|c: char| !c.is_alphanumeric()).filter(|word| !word.is_empty())
}

/// Whether a word of `text` starts with `term`. Pure.
fn starts_word(text: &str, term: &str) -> bool {
    text.starts_with(term) || words_in(text).any(|word| word.starts_with(term))
}

/// Whether two words are the same but for one letter: wrong, missing, or too many, or two that changed places. Pure.
fn one_apart(a: &[char], b: &[char]) -> bool {
    let start = a.iter().zip(b).take_while(|(a, b)| a == b).count();
    let (a, b) = (&a[start..], &b[start..]);
    let end = a.iter().rev().zip(b.iter().rev()).take_while(|(a, b)| a == b).count();
    match (&a[..a.len() - end], &b[..b.len() - end]) {
        ([a, b], [c, d]) => a == d && b == c,
        (a, b) => a.len() <= 1 && b.len() <= 1,
    }
}

/// Whether a word of `text` starts with `term` but for one letter; a word of three letters or fewer forgives none. Pure.
fn nearly_starts(text: &str, term: &str) -> bool {
    let term: Vec<char> = term.chars().collect();
    term.len() > 3
        && words_in(text).any(|word| {
            let word: Vec<char> = word.chars().take(term.len() + 1).collect();
            (term.len() - 1..=word.len()).any(|len| one_apart(&word[..len], &term))
        })
}

/// How well `term` names a line, the best being 0; nothing when it does not. With `slip`, one letter may be wrong. Pure.
fn rank(line: &Line, term: &str, slip: bool) -> Option<u32> {
    let detail = line.detail.as_ref().map_or(&[][..], |detail| &detail.read);
    let named = |found: fn(&str, &str) -> bool| line.name.read.iter().any(|name| found(name, term));
    let told = |found: fn(&str, &str) -> bool| line.words.iter().any(|word| found(word, term)) || detail.iter().any(|text| found(text, term));
    if named(|name, term| name.starts_with(term)) {
        Some(0)
    } else if named(starts_word) {
        Some(1)
    } else if line.words.contains(&term) {
        Some(2)
    } else if told(starts_word) {
        Some(3)
    } else if named(|name, term| name.contains(term)) {
        Some(4)
    } else if line.group.read.iter().any(|group| starts_word(group, term)) {
        Some(5)
    } else if slip && (named(nearly_starts) || told(nearly_starts)) {
        Some(6)
    } else {
        None
    }
}

/// All that the palette leads to with this user `layer`, by kind: the pages of the pane, the tabs of Appearance, then the
/// app's actions. Pure.
fn everything(layer: &Layer) -> Vec<Line> {
    let layout = &layer.layout;
    let mut lines = Vec::new();
    let application = Title::BuiltIn(tr_key("Application"));
    let groups = layout.groups.iter().map(|group| (&group.title, &group.pages)).chain([(&application, &layout.footer)]);
    for (title, pages) in groups {
        let group = match title {
            Title::BuiltIn(en) => Name::of(en),
            Title::Own { en, fr } => Name::new(&title.text(), en, fr),
        };
        for &page in pages {
            let name = Name::of(page.title_en());
            // @bodyshell:if agents
            // (a plugin's words come from its own locales)
            let name = match page {
                Page::Plugin(key) => Name::new(page.title(), page.title_en(), plugins::panel(key).map_or(key, |panel| panel.title_fr)),
                _ => name,
            };
            // @bodyshell:end
            lines.push(Line::new(Target::Page(page), page.icon(), name, group.clone(), words_of(page)));
        }
    }
    if layout.shows(Page::Appearance) {
        let group = Name::of(Page::Appearance.title_en());
        let line = |(tab, icon, holds, words): &(Tab, L, &'static str, &'static [&'static str])| Line::new(Target::Look(*tab), icon.clone(), Name::of(tab.title_en()), group.clone(), words).detail(Name::of(holds));
        lines.extend(LOOKS.iter().map(line));
    }
    let action = Name::of(tr_key("Action"));
    // (without the palette itself, which is open)
    for own in Action::OWN.into_iter().filter(|own| *own != Action::Palette) {
        let name = shortcuts::title_en(own).map_or_else(|| Name::given(&own.name()), Name::of);
        lines.push(Line::new(Target::Run(own), shortcuts::icon(&[own]), name, action.clone(), words_for(own)));
    }
    lines
}

// @bodyshell:if agents
/// The commands of the plugins that run, each with the name of its plugin. Pure.
fn of_the_plugins(layer: &Layer, commands: &[PluginCommand]) -> Vec<Line> {
    let line = |command: &PluginCommand| {
        let plugin = layer.plugins.iter().find(|plugin| plugin.id() == command.plugin).map_or_else(|| command.plugin.clone(), |plugin| plugin.name());
        let (run, group) = (Action::Plugin(command.key), Name::of(tr_key("Action")));
        let name = Name::new(&shortcuts::title(run), &command.title_en, &command.title_fr);
        Line::new(Target::Run(run), L::Puzzle, name, group, &["plugin", "extension"]).detail(Name::given(&plugin))
    };
    commands.iter().map(line).collect()
}
// @bodyshell:end

/// The lines that `query` finds, the best first: each of its words has to be found. Without a word, all of them, the
/// pages of `recent` first. Pure.
fn search(query: &str, mut lines: Vec<Line>, recent: &[Page]) -> Vec<Line> {
    let query = plain(query);
    let mut terms: Vec<&str> = query.split(|c: char| c.is_whitespace() || c == '\'').filter(|term| !term.is_empty()).collect();
    let phrase = terms.join(" ");
    if terms.iter().any(|term| !ASIDE.contains(term)) {
        terms.retain(|term| !ASIDE.contains(term));
    }
    if terms.is_empty() {
        let mut found: Vec<Line> = Vec::new();
        for page in recent.iter().take(RECENT) {
            if let Some(at) = lines.iter().position(|line| line.target == Target::Page(*page)) {
                found.push(Line { group: Name::of(tr_key("Recent page")), ..lines.remove(at) });
            }
        }
        found.append(&mut lines);
        found.truncate(MOST);
        return found;
    }
    // (words that make one name, such as "side by side", count as that name)
    let of = |line: &Line, slip: bool| terms.iter().map(|term| rank(line, term, slip)).sum::<Option<u32>>().into_iter().chain(rank(line, &phrase, false)).min();
    // (a slip of the finger is forgiven when nothing answers to what was typed)
    let slip = lines.iter().all(|line| of(line, false).is_none());
    let mut found: Vec<(u32, Line)> = lines.into_iter().filter_map(|line| Some((of(&line, slip)?, line))).collect();
    // (those as good as each other stay in their order)
    found.sort_by_key(|(rank, _)| *rank);
    found.into_iter().take(MOST).map(|(_, line)| line).collect()
}

/// The palette, as the window keeps it.
pub struct CommandPalette {
    open: bool,
    /// It has just opened: what was typed the time before goes at the next draw.
    fresh: bool,
    pub input: Entity<InputState>,
    /// The line chosen.
    at: usize,
    scroll: ScrollHandle,
    /// The pages shown before the one on show, the last one first.
    recent: Vec<Page>,
}

impl CommandPalette {
    pub fn new(window: &mut Window, cx: &mut Context<Shell>) -> (Self, Subscription) {
        let input = cx.new(|cx| InputState::new(window, cx).placeholder(hint()));
        let typed = cx.subscribe_in(&input, window, |shell: &mut Shell, _, event: &InputEvent, window, cx| match event {
            InputEvent::Change => {
                shell.commands.from_the_top();
                cx.notify();
            }
            InputEvent::PressEnter { .. } => {
                let (lines, at) = (found(shell, cx), shell.commands.at);
                if let Some(line) = lines.into_iter().nth(at).filter(|_| shell.commands.open) {
                    reach(shell, line.target, window, cx);
                }
            }
            _ => {}
        });
        (Self { open: false, fresh: false, input, at: 0, scroll: ScrollHandle::new(), recent: Vec::new() }, typed)
    }

    pub fn is_open(&self) -> bool {
        self.open
    }

    /// Opens the palette, or closes it.
    pub fn toggle(&mut self) {
        self.open = !self.open;
        self.fresh = self.open;
        self.from_the_top();
    }

    /// Closes it. False when it was not open.
    pub fn close(&mut self) -> bool {
        std::mem::take(&mut self.open)
    }

    /// Notes that the page `to` comes in the place of `from`.
    pub fn left(&mut self, from: Page, to: Page) {
        self.recent.retain(|page| *page != from && *page != to);
        self.recent.insert(0, from);
    }

    fn from_the_top(&mut self) {
        self.at = 0;
        self.scroll.set_offset(point(px(0.), px(0.)));
    }
}

/// What the field says while it is empty.
pub fn hint() -> &'static str {
    tr("Find a page or an action…")
}

/// The lines on show.
fn found(shell: &Shell, cx: &App) -> Vec<Line> {
    let layer = custom::current();
    let lines = everything(&layer);
    // @bodyshell:if agents
    let lines = [lines, of_the_plugins(&layer, &plugins::commands())].concat();
    // @bodyshell:end
    search(&shell.commands.input.read(cx).value(), lines, &shell.commands.recent)
}

/// Goes where a line leads, or runs what it does.
fn reach(shell: &mut Shell, target: Target, window: &mut Window, cx: &mut Context<Shell>) {
    shell.commands.close();
    match target {
        Target::Page(page) => shell.go(page, cx),
        Target::Look(tab) => shell.show_look(tab, cx),
        Target::Run(action) => {
            let dark = Palette::for_window(window, cx).dark;
            shell.run_actions(&[action], dark, cx);
        }
    }
    cx.notify();
}

/// Takes a key pressed while the palette is open: Up and Down move the choice, and go round. False when the key is not
/// for the palette.
pub fn key(shell: &mut Shell, k: &Keystroke, cx: &mut Context<Shell>) -> bool {
    // (the menu of its field, once open, has the keys)
    if !shell.commands.open || k.modifiers.modified() || !matches!(k.key.as_str(), "up" | "down") || controls::ui(cx).context {
        return false;
    }
    let count = found(shell, cx).len();
    let palette = &mut shell.commands;
    if count > 0 {
        palette.at = (palette.at.min(count - 1) + if k.key == "down" { 1 } else { count - 1 }) % count;
        palette.scroll.scroll_to_item(palette.at);
        cx.notify();
    }
    true
}

/// The shortcut that does what a line does, as the person reads it.
fn shortcut(target: Target, layer: &Layer) -> Option<String> {
    let of = |action: Action| layer.keys.keys_of(&[action]).first().map(shortcuts::label);
    match target {
        Target::Run(action) => of(action),
        // (a page has its own, or that of its entry in the pane)
        Target::Page(page) => of(Action::Page(page)).or_else(|| {
            let entry = layer.layout.pages().iter().position(|other| *other == page)? + 1;
            of(Action::Entry(u8::try_from(entry).ok()?))
        }),
        Target::Look(_) => None,
    }
}

/// A line on screen, the one chosen on the selection's wash.
fn row(p: &Palette, at: usize, of: usize, line: Line, chosen: bool, layer: &Layer, cx: &Context<Shell>) -> AnyElement {
    let hover = p.hover;
    let mark = Icon::new(line.icon).size(px(15.)).text_color(if chosen { p.accent } else { p.text_secondary });
    let quiet = |text: String| div().text_xs().text_color(p.text_secondary).child(text);
    let target = line.target;
    h_flex()
        .id(("palette-line", at))
        .role(Role::ListBoxOption)
        .aria_label(line.name.shown.clone())
        .aria_selected(chosen)
        .aria_position_in_set(at + 1)
        .aria_size_of_set(of)
        .w_full()
        .flex_shrink_0()
        .min_h(px(34.))
        .px_3()
        .gap_2()
        .items_center()
        .rounded(theme::radius_sm())
        .rounded_smoothing(theme::smoothing())
        .cursor_pointer()
        .map(|d| if chosen { d.bg(p.selection) } else { d.hover(move |s| s.bg(hover)) })
        .on_click(cx.listener(move |shell, _, window, cx| reach(shell, target, window, cx)))
        .child(div().w(px(16.)).flex().flex_shrink_0().justify_center().child(mark))
        .child(div().min_w_0().truncate().text_sm().font_weight(FontWeight::MEDIUM).child(line.name.shown))
        .child(div().flex_1().min_w(px(12.)).truncate().children(line.detail.map(|detail| quiet(detail.shown).truncate())))
        .children(shortcut(target, layer).map(|keys| quiet(keys).flex_shrink_0()))
        .child(div().flex_shrink_0().child(controls::chip(p, line.group.shown)))
        .into_any_element()
}

/// The palette over the window, while it is open. A dialog that opens meanwhile takes its place.
pub fn overlay(shell: &mut Shell, p: &Palette, window: &mut Window, cx: &mut Context<Shell>) -> Option<AnyElement> {
    if controls::dialog_drawn() {
        shell.commands.close();
    }
    if !shell.commands.open {
        return None;
    }
    if std::mem::take(&mut shell.commands.fresh) {
        shell.commands.input.update(cx, |input, cx| input.set_value("", window, cx));
    }
    let (layer, lines) = (custom::current(), found(shell, cx));
    let (count, at) = (lines.len(), shell.commands.at.min(lines.len().saturating_sub(1)));
    let told = match lines.get(at) {
        Some(line) => tr_with("{name}, {n} of {total}", &[("name", &line.name.shown), ("n", &(at + 1)), ("total", &count)]),
        None => tr("Nothing matches this search.").to_string(),
    };
    let body = if lines.is_empty() {
        div().py_6().text_center().text_sm().text_color(p.text_secondary).child(told.clone()).into_any_element()
    } else {
        let rows = lines.into_iter().enumerate().map(|(i, line)| row(p, i, count, line, i == at, &layer, cx));
        // (in a short window, the foot of the card stays in view)
        let room = (window.viewport_size().height - px(240.)).clamp(px(112.), px(420.));
        // (as wide as the field, and the scrollbar in the margin of the card)
        div()
            .relative()
            .mr(px(-12.))
            .child(
                v_flex()
                    .id("palette-lines")
                    .role(Role::ListBox)
                    .aria_label(tr("Command palette"))
                    .w_full()
                    .max_h(room)
                    .pr_3()
                    .gap(px(2.))
                    .overflow_y_scroll()
                    .track_scroll(&shell.commands.scroll)
                    .children(rows),
            )
            .child(Scrollbar::vertical(&shell.commands.scroll).id("palette-scrollbar"))
            .into_any_element()
    };
    // (the focus stays in the field: what is chosen is said as it changes)
    let say = div().id("palette-told").absolute().role(Role::Status).aria_live(accesskit::Live::Polite).aria_label(told);
    let keys = div().px_3().text_xs().text_color(p.text_secondary).child(tr("↑/↓ to choose · Enter to open or run · Esc to close"));
    let body = v_flex().relative().gap_2().child(body).child(keys).child(say).into_any_element();
    let close = act(cx, |shell, _| {
        shell.commands.close();
    });
    let input = shell.commands.input.clone();
    Some(controls::dialog_field(p, tr("Command palette"), &input, body, 600., close, cx))
}

#[cfg(test)]
mod tests {
    use super::{ASIDE, LOOKS, Line, Target, everything, nearly_starts, plain, search};
    use crate::app::Page;
    use crate::custom::keys::Action;
    use crate::custom::{Layer, layout};
    use crate::i18n::french;
    use crate::pages::appearance::Tab;

    fn all() -> Vec<Line> {
        everything(&Layer::default())
    }

    fn found(query: &str) -> Vec<Target> {
        search(query, all(), &[]).into_iter().map(|line| line.target).collect()
    }

    fn first(query: &str) -> Option<Target> {
        found(query).into_iter().next()
    }

    #[test]
    fn everything_answers_to_its_name_in_both_languages() {
        for page in Page::ALL {
            for name in [page.title_en(), french(page.title_en()).unwrap()] {
                assert_eq!(first(name), Some(Target::Page(*page)), "{name}");
            }
        }
        for (tab, ..) in LOOKS {
            for name in [tab.title_en(), french(tab.title_en()).unwrap()] {
                assert!(found(name).contains(&Target::Look(tab)), "{name}");
            }
        }
    }

    #[test]
    fn usual_words_lead_to_the_right_line() {
        let (page, look, run) = (Target::Page, Target::Look, Target::Run);
        for (query, target) in [
            ("tableau de bord", page(Page::Home)),
            ("dashboard", page(Page::Home)),
            // @bodyshell:if gallery
            ("boutons", page(Page::Components)),
            ("verre", page(Page::Glass)),
            // @bodyshell:end
            // @bodyshell:if agents
            ("discussion", page(Page::Chat)),
            ("sous-agents", page(Page::Orchestration)),
            ("équipe", page(Page::Orchestration)),
            ("côte à côte", page(Page::Compare)),
            ("internet", page(Page::Browser)),
            ("tableur", page(Page::Artifacts)),
            ("slides", page(Page::Artifacts)),
            ("quotas", page(Page::Providers)),
            ("MCP", page(Page::Plugins)),
            // @bodyshell:end
            ("paramètres", page(Page::Appearance)),
            ("settings", page(Page::Appearance)),
            ("version", page(Page::About)),
            ("langue", look(Tab::General)),
            ("language", look(Tab::General)),
            ("notifications", look(Tab::General)),
            ("police", look(Tab::Text)),
            ("taille du texte", look(Tab::Text)),
            ("mica", look(Tab::Window)),
            ("flou", look(Tab::Window)),
            ("couleur d’accentuation", look(Tab::Theme)),
            ("raccourcis clavier", look(Tab::Shortcuts)),
            ("dark mode", run(Action::ToggleTheme)),
            ("mode sombre", run(Action::ToggleTheme)),
            ("barre latérale", run(Action::TogglePane)),
            ("replier", run(Action::TogglePane)),
        ] {
            assert_eq!(first(query), Some(target), "{query}");
        }
    }

    #[test]
    fn words_that_say_nothing_are_left_aside() {
        assert_eq!(first("ouvrir l’apparence"), Some(Target::Page(Page::Appearance)));
        assert_eq!(first("go to the home page"), Some(Target::Page(Page::Home)));
        assert_eq!(first("changer la langue"), Some(Target::Look(Tab::General)));
        // (alone, such a word is one that is being typed)
        assert_eq!(first("a"), Some(Target::Page(Page::Home)), "Accueil");
    }

    #[test]
    fn accents_and_case_do_not_matter() {
        assert_eq!(plain("Démarrage"), "demarrage");
        assert_eq!(plain("De\u{0301}marrage"), "demarrage");
        assert_eq!(plain("ŒUVRE à l’Été"), "oeuvre a l'ete");
        // (they are compared with what is typed once it is plain)
        for word in all().iter().flat_map(|line| line.words).chain(ASIDE) {
            assert_eq!(plain(word), *word);
        }
    }

    #[test]
    fn one_wrong_letter_is_forgiven_when_nothing_answers() {
        for typed in ["aparence", "apparrence", "apparance", "apparnece"] {
            assert_eq!(first(typed), Some(Target::Page(Page::Appearance)), "{typed}");
        }
        assert_eq!(first("racourcis"), Some(Target::Look(Tab::Shortcuts)));
        assert_eq!(first("changer la lnague"), Some(Target::Look(Tab::General)));
        assert!(nearly_starts("paramètres d'affichage", "affihc"), "the start of a word");
        assert!(!nearly_starts("fil", "fli") && !nearly_starts("project", "prxyect"));
        assert!(found("zzzz").is_empty());
        // (what answers to the letter typed leaves the others out)
        assert!(!found("dark").contains(&Target::Page(Page::About)));
    }

    #[test]
    fn hidden_pages_are_left_out_and_recent_ones_come_first() {
        let layer = Layer { layout: layout::parse(r#"{ "hidden": ["about"] }"#).0, ..Default::default() };
        assert!(search("credits", everything(&layer), &[]).is_empty());
        assert!(!search("", everything(&layer), &[]).iter().any(|line| line.target == Target::Page(Page::About)));
        let shown = search("  ", all(), &[Page::About, Page::Appearance]);
        assert_eq!((shown[0].target, shown[1].target, shown[2].target), (Target::Page(Page::About), Target::Page(Page::Appearance), Target::Page(Page::Home)));
        assert_eq!(shown.len(), all().len(), "and each once");
    }

    // @bodyshell:if agents
    #[test]
    fn the_commands_of_the_plugins_are_found_too() {
        let start = super::PluginCommand { key: "plugin:pomodoro/start", plugin: "pomodoro".into(), command: "start".into(), title_en: "Start a session".into(), title_fr: "Démarrer une séance".into(), run: None, chord: None };
        let lines = [all(), super::of_the_plugins(&Layer::default(), &[start])].concat();
        for query in ["seance", "pomodoro"] {
            let found: Vec<Target> = search(query, lines.clone(), &[]).into_iter().map(|line| line.target).collect();
            assert_eq!(found, [Target::Run(Action::Plugin("plugin:pomodoro/start"))], "{query}");
        }
    }
    // @bodyshell:end
}
