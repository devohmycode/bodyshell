//! AI agents > Plugins: what the agents can do beyond their own tools. The app's own plugins (real: written by an
//! agent through the app's MCP server, see `crate::plugins::page`), agent plugins (each says what it may touch, and is
//! turned on only once you allowed it), MCP servers (connected, to sign in to, or stopped) and every command the
//! composer offers after `/` and `$`, with where it comes from.
//!
//! The agent plugins and servers are demonstrations: list your own, and keep the consent step before one starts.

use gpui_kit::assets::IconName as L;
use gpui_kit::component::{Icon, h_flex, v_flex};
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::*;

use crate::ai::composer::{COMMANDS, SKILLS};
use crate::ai::look::{self, Hue};
use crate::app::{Shell, act};
use crate::controls::{self, ButtonKind};
use crate::theme::{self, Palette};
use crate::i18n::{tr, tr_key, tr_with};

/// What a plugin may touch.
#[derive(Clone, Copy, PartialEq)]
enum Reach {
    Read,
    Write,
    Run,
    Network(&'static str),
    Browser,
}

impl Reach {
    fn label(self) -> String {
        match self {
            Reach::Read => tr("Read files").into(),
            Reach::Write => tr("Change files").into(),
            Reach::Run => tr("Run commands").into(),
            Reach::Network(host) => tr_with("Network: {host}", &[("host", &tr(host))]),
            Reach::Browser => tr("Drive the browser").into(),
        }
    }

    fn icon(self) -> L {
        match self {
            Reach::Read => L::Eye,
            Reach::Write => L::Pencil,
            Reach::Run => L::SquareTerminal,
            Reach::Network(_) => L::Globe,
            Reach::Browser => L::MousePointer2,
        }
    }

    /// Whether it can change something (it is marked in amber).
    fn writes(self) -> bool {
        !matches!(self, Reach::Read)
    }
}

pub struct Plugin {
    name: &'static str,
    author: &'static str,
    version: &'static str,
    text: &'static str,
    icon: L,
    hue: Hue,
    reach: &'static [Reach],
    gives: &'static str,
}

pub const PLUGINS: [Plugin; 6] = [
    Plugin { name: tr_key("Code review"), author: "Bodyshell", version: "1.4.0", text: tr_key("Reads a branch and comments on what may break."), icon: L::ScanSearch, hue: Hue::Violet, reach: &[Reach::Read], gives: "/review" },
    Plugin { name: tr_key("Tests"), author: "Bodyshell", version: "1.2.1", text: tr_key("Runs the tests, reads the failures and offers a fix."), icon: L::FlaskConical, hue: Hue::Emerald, reach: &[Reach::Read, Reach::Run], gives: "/test" },
    Plugin { name: "GitHub", author: "GitHub", version: "3.0.2", text: tr_key("The repository's pull requests, reviews and issues."), icon: L::GitPullRequest, hue: Hue::Gray, reach: &[Reach::Read, Reach::Network("api.github.com")], gives: "/pr" },
    Plugin { name: tr_key("Browser"), author: "Bodyshell", version: "0.9.0", text: tr_key("Opens pages and acts in them, asking before it pays."), icon: L::Globe, hue: Hue::Sky, reach: &[Reach::Browser, Reach::Network(tr_key("all sites"))], gives: "/browse" },
    Plugin { name: tr_key("Release notes"), author: tr_key("Community"), version: "2.1.0", text: tr_key("Writes the release notes from the commits."), icon: L::Newspaper, hue: Hue::Amber, reach: &[Reach::Read, Reach::Write], gives: "$release-notes" },
    Plugin { name: tr_key("Database"), author: tr_key("Community"), version: "0.4.3", text: tr_key("Queries PostgreSQL and offers migrations."), icon: L::Database, hue: Hue::Blue, reach: &[Reach::Network("localhost:5432"), Reach::Run, Reach::Write], gives: "/sql" },
];

/// An MCP server: its name, how it is reached, its state, and the tools it gives.
struct Server {
    name: &'static str,
    transport: &'static str,
    state: ServerState,
    tools: &'static [&'static str],
}

#[derive(Clone, Copy, PartialEq)]
enum ServerState {
    Connected,
    SignIn,
    Stopped(&'static str),
}

const SERVERS: [Server; 4] = [
    Server { name: "filesystem", transport: "stdio · npx @modelcontextprotocol/server-filesystem", state: ServerState::Connected, tools: &["read_file", "write_file", "list_directory", "search_files", "move_file"] },
    Server { name: "github", transport: "http · api.githubcopilot.com/mcp", state: ServerState::Connected, tools: &["create_pull_request", "list_issues", "get_file_contents", "add_comment"] },
    Server { name: "linear", transport: "http · mcp.linear.app", state: ServerState::SignIn, tools: &[] },
    Server { name: "postgres", transport: "stdio · ./tools/pg-mcp", state: ServerState::Stopped(tr_key("The server stopped (code 1): DATABASE_URL is missing.")), tools: &[] },
];

pub fn render(shell: &mut Shell, p: &Palette, cx: &mut Context<Shell>) -> Vec<AnyElement> {
    let tab = shell.ai.plugin_tab;
    let query = shell.ai.plugin_search.read(cx).value().trim().to_lowercase();
    let shell_ref = cx.entity().downgrade();
    let tabs = controls::tabs("plugin-tab", p, &[tr("App plugins"), tr("Agent plugins"), tr("MCP servers"), tr("Commands")], tab, move |i, _, cx| {
        let _ = shell_ref.update(cx, |this, cx| {
            this.ai.plugin_tab = i;
            cx.notify();
        });
    });
    let bar = h_flex().gap_3().items_center().child(tabs).child(div().flex_1().child(controls::text_field(p, &shell.ai.plugin_search)));
    let hit = |words: &[&str]| query.is_empty() || words.iter().any(|w| w.to_lowercase().contains(&query));
    let mut out = vec![
        controls::page_header(p, tr("Plugins"), tr("What your agents can do beyond their own tools: plugins, MCP servers, commands. Each says what it may touch, and you decide.")),
        bar.into_any_element(),
    ];
    match tab {
        0 => out.extend(crate::plugins::page::tab(shell, p, &query, cx)),
        1 => {
            let rows: Vec<AnyElement> = PLUGINS.iter().enumerate().filter(|(_, pl)| hit(&[tr(pl.name), tr(pl.text), tr(pl.author), pl.gives])).map(|(i, pl)| plugin_row(shell, p, i, pl, cx)).collect();
            let on = shell.ai.plugins_on.iter().filter(|o| **o).count();
            out.push(controls::section(p, &tr_with("{on} on, of {count}", &[("on", &on), ("count", &PLUGINS.len())])));
            out.push(if rows.is_empty() { nothing(p) } else { v_flex().gap_2().children(rows).into_any_element() });
        }
        2 => {
            let rows: Vec<AnyElement> = SERVERS.iter().enumerate().filter(|(_, s)| hit(&[s.name, s.transport]) || s.tools.iter().any(|t| hit(&[t]))).map(|(i, s)| server_row(p, i, s)).collect();
            out.push(controls::section(p, tr("The project's servers (.mcp.json)")));
            out.push(if rows.is_empty() { nothing(p) } else { v_flex().gap_2().children(rows).into_any_element() });
        }
        _ => {
            let rows: Vec<AnyElement> = COMMANDS
                .iter()
                .chain(SKILLS.iter())
                .filter(|c| hit(&[c.label, tr(c.detail), tr(c.source)]))
                .enumerate()
                .map(|(i, c)| {
                    h_flex()
                        .px_4()
                        .py_2()
                        .gap_3()
                        .items_center()
                        .when(i > 0, |d| d.border_t_1().border_color(p.divider))
                        .child(Icon::new(c.icon).size(px(15.)).text_color(p.text_secondary))
                        .child(div().w(px(150.)).flex_shrink_0().font_family(look::mono()).text_sm().child(c.label))
                        .child(div().flex_1().min_w_0().text_sm().text_color(p.text_secondary).child(tr(c.detail)))
                        .child(controls::chip(p, tr(c.source)))
                        .into_any_element()
                })
                .collect();
            out.push(controls::section(p, tr("After / a command, after $ a skill")));
            out.push(if rows.is_empty() { nothing(p) } else { controls::shell(p).py_1().children(rows).into_any_element() });
        }
    }
    out
}

fn nothing(p: &Palette) -> AnyElement {
    div().p_4().text_sm().text_color(p.text_secondary).child(tr("Nothing matches this search.")).into_any_element()
}

/// What a plugin may touch, as small chips: amber for what changes something.
fn reach_chips(p: &Palette, reach: &[Reach]) -> Div {
    let amber = look::tone(p, Hue::Amber);
    h_flex().gap_1().flex_wrap().children(reach.iter().map(|r| {
        let (bg, ink) = if r.writes() { (amber.wash, amber.ink) } else { (p.secondary_bg, p.text_secondary) };
        look::h_flex_row().h(px(20.)).px(px(6.)).gap_1().rounded(px(6.)).bg(bg).text_xs().text_color(ink).child(Icon::new(r.icon()).size(px(11.)).text_color(ink)).child(r.label())
    }))
}

fn plugin_row(shell: &Shell, p: &Palette, i: usize, pl: &Plugin, cx: &mut Context<Shell>) -> AnyElement {
    let on = shell.ai.plugins_on[i];
    let allowed = shell.ai.plugins_allowed[i];
    let tone = look::tone(p, pl.hue);
    let control: AnyElement = if allowed {
        controls::switch(("plugin-on", i), p, on, act(cx, move |this, _| this.ai.plugins_on[i] = !this.ai.plugins_on[i]))
    } else {
        controls::button_of(("plugin-check", i), p, ButtonKind::Standard, Some(L::ShieldCheck), tr("Review and turn on"), act(cx, move |this, _| this.ai.consent = Some(i)))
    };
    controls::shell(p)
        .p_4()
        .child(
            h_flex()
                .gap_3()
                .items_start()
                .child(div().size(px(36.)).flex_shrink_0().rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing()).bg(tone.wash).border_1().border_color(tone.edge).flex().items_center().justify_center().child(Icon::new(pl.icon).size(px(17.)).text_color(tone.ink)))
                .child(
                    v_flex()
                        .flex_1()
                        .min_w_0()
                        .gap_1()
                        .child(
                            h_flex()
                                .gap_2()
                                .items_center()
                                .child(div().text_sm().font_weight(FontWeight::SEMIBOLD).child(tr(pl.name)))
                                .child(look::meta(p, format!("{} · {}", tr(pl.author), pl.version)))
                                .child(div().font_family(look::mono()).text_xs().text_color(p.text_tertiary).child(pl.gives)),
                        )
                        .child(div().text_sm().text_color(p.text_secondary).child(tr(pl.text)))
                        .child(div().pt_1().child(reach_chips(p, pl.reach)))
                        .when(!allowed, |d| d.child(div().pt_1().text_xs().text_color(look::ink(p, Hue::Amber)).child(tr("Installed, not yet allowed: it starts only once you agree.")))),
                )
                .child(div().pt_1().child(control)),
        )
        .into_any_element()
}

fn server_row(p: &Palette, i: usize, s: &Server) -> AnyElement {
    let (dot, state, action): (Hsla, String, Option<AnyElement>) = match s.state {
        ServerState::Connected => (look::hue(p, Hue::Emerald), tr_with("Connected · {count} tools", &[("count", &s.tools.len())]), None),
        ServerState::SignIn => (look::hue(p, Hue::Amber), tr("Sign-in needed").into(), Some(controls::button_of(("mcp-sign", i), p, ButtonKind::Standard, Some(L::KeyRound), tr("Sign in"), |_, _| {}))),
        ServerState::Stopped(why) => (look::hue(p, Hue::Red), tr(why).into(), Some(controls::button_of(("mcp-restart", i), p, ButtonKind::Subtle, Some(L::RotateCcw), tr("Restart"), |_, _| {}))),
    };
    controls::shell(p)
        .p_4()
        .gap_2()
        .child(
            h_flex()
                .gap_3()
                .items_center()
                .child(div().size(px(36.)).flex_shrink_0().rounded(theme::radius_sm()).rounded_smoothing(theme::smoothing()).bg(p.secondary_bg).flex().items_center().justify_center().child(Icon::new(L::Server).size(px(16.)).text_color(p.text_secondary)))
                .child(
                    v_flex()
                        .flex_1()
                        .min_w_0()
                        .child(div().font_family(look::mono()).text_sm().font_weight(FontWeight::SEMIBOLD).child(s.name))
                        .child(div().text_xs().text_color(p.text_tertiary).truncate().child(s.transport)),
                )
                .children(action),
        )
        .child(h_flex().gap_2().items_center().child(div().size(px(7.)).rounded_full().bg(dot)).child(div().text_xs().text_color(p.text_secondary).child(state)))
        .when(!s.tools.is_empty(), |d| {
            d.child(
                h_flex()
                    .gap_1()
                    .flex_wrap()
                    .children(s.tools.iter().map(|t| div().h(px(20.)).px(px(6.)).flex().items_center().rounded(px(6.)).bg(p.secondary_bg).font_family(look::mono()).text_xs().text_color(p.text_secondary).child(*t)))
                    .child(div().pl_1().text_xs().text_color(p.text_tertiary).child(tr("· asks before writing"))),
            )
        })
        .into_any_element()
}

/// The consent before a plugin starts: what it may touch, and your answer. Drawn over the window by the shell.
pub fn consent_dialog(shell: &Shell, p: &Palette, cx: &mut Context<Shell>) -> Option<AnyElement> {
    let i = shell.ai.consent?;
    let pl = &PLUGINS[i];
    let reach: Vec<String> = pl.reach.iter().map(|r| r.label().to_lowercase()).collect();
    let text = tr_with(
        "“{name}” ({author}, {version}) asks to: {reach}. You can turn it off or take these rights back at any time.",
        &[("name", &tr(pl.name)), ("author", &tr(pl.author)), ("version", &pl.version), ("reach", &reach.join(", "))],
    );
    let close = act(cx, |this, _| this.ai.consent = None);
    let allow = act(cx, move |this, _| {
        this.ai.plugins_allowed[i] = true;
        this.ai.plugins_on[i] = true;
        this.ai.consent = None;
    });
    Some(controls::dialog(
        p,
        &tr_with("Allow “{name}”?", &[("name", &tr(pl.name))]),
        &text,
        vec![controls::button("consent-cancel", p, tr("Cancel"), act(cx, |this, _| this.ai.consent = None)), controls::button_of("consent-ok", p, ButtonKind::Primary, Some(L::ShieldCheck), tr("Allow"), allow)],
        close,
    ))
}
