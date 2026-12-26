//! AI agents > Conversation: a session with a coding agent, as Zeron lays it out (the transcript at reading width,
//! the composer docked at the foot and floating over it, both on glass) with what Zed's agent panel adds (the files
//! changed, to accept or reject; feedback under a reply).
//!
//! The composer reads mentions as they are typed: `@` a file or a folder, `/` a command, `$` a skill; ↑ ↓ move in the
//! list, Enter or Tab take a row, Escape puts it away. Enter sends, Shift+Enter goes to the next line; ↑ and ↓ bring
//! back the messages sent. These keys are taken before the draft's own (`AiDemo::key`). The conversation follows what
//! comes in while it is scrolled to its bottom.
//!
//! Sent messages get a demonstration reply: plug your agent in `AiDemo::send` (`src/pages/agents.rs`).
// @bodyshell:if live-agent
//!
//! With the live agent (`crate::live`), what is sent goes to Claude Code when it is installed and a Claude model is
//! chosen: its thinking, the tools it uses and its reply come in as it writes them, in the folder the app was started
//! from; Escape or the stop button ends the turn.
// @bodyshell:end

use gpui_kit::assets::IconName as L;
use gpui_kit::component::input::Textarea;
use gpui_kit::component::tooltip::Tooltip;
use gpui_kit::component::{Icon, h_flex, v_flex};
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::*;

use crate::ai::chat::{self, Delegated, Review, ToolRow};
use crate::ai::composer;
use crate::ai::look::{self, Status};
use crate::ai::markdown;
use crate::ai::provider;
use crate::ai::usage;
use crate::app::{Page, Shell, act};
use crate::controls::{self, ButtonKind, ContextMenuExt as _, MenuItem};
// @bodyshell:if live-agent
use crate::live::{self, TurnState};
// @bodyshell:end
use crate::replay::{Command, State};
use crate::theme::{self, Glass, Palette};
use crate::i18n::{self, tr, tr_key, tr_with};

const ASK: &str = tr_key("Move the payments module to API v2 and add integration tests. Run /review at the end.");

const THOUGHT: &str = tr_key("The current client calls API v1 in three places. I'll start by reading the client and the webhooks, then run the tests to see what breaks before touching the code. The integration tests can go to a sub-agent in parallel.");

const REPLY: &str = tr_key("The migration is done and the tests pass.\n\n- `PaymentsClient` now calls API **v2** (amounts in cents, key as a *bearer*).\n- The webhooks check the `v2` signature and refuse the old ones.\n- A sub-agent is writing the integration tests; the code review will follow.\n\nThe branch still has to be pushed: I'm waiting for your go.");

const OUTPUT: [&str; 12] = [
    "   Compiling payments v0.4.0 (/bodyshell/payments)",
    "    Finished `test` profile [unoptimized] target(s) in 4.21s",
    "     Running unittests src/lib.rs",
    "running 14 tests",
    "test client::charges_in_cents ... ok",
    "test client::refuses_v1_keys ... FAILED",
    "test webhook::verifies_v2_signature ... ok",
    "test webhook::rejects_replay ... ok",
    "failures:",
    "    client::refuses_v1_keys: expected 401, got 200",
    "test result: FAILED. 13 passed; 1 failed",
    "error: test failed, to rerun pass `-p payments --lib`",
];

const TODOS: [(&str, bool); 7] = [
    (tr_key("Read the client and the webhooks"), true),
    (tr_key("Run the existing tests"), true),
    (tr_key("Move the client to API v2"), true),
    (tr_key("Write the integration tests"), false),
    (tr_key("Update the webhooks"), false),
    (tr_key("Review the changes (/review)"), false),
    (tr_key("Push the branch"), false),
];

const ACCESS: [(&str, L); 3] = [(tr_key("Ask"), L::Hand), (tr_key("Plan"), L::ListTodo), (tr_key("Act alone"), L::Zap)];

/// The height under the transcript kept for the composer's footer (its chips and the context ring).
const FOOT: f32 = 44.;
/// The room over the first message for the header, and under the last one for the composer, which float over them.
const HEAD: f32 = 68.;
const DOCK: f32 = 200.;

/// Keep the recording separate from the independent benchmark and orchestration demos.
pub(super) fn recording_summary(shell: &Shell, p: &Palette, cx: &Context<Shell>, page: Page) -> Option<AnyElement> {
    let replay = &shell.replay;
    if replay.runs.is_empty() { return None; }
    let mut heading = h_flex().flex_wrap().gap_2().items_center()
        .child(div().text_sm().font_weight(FontWeight::SEMIBOLD).child(tr("Recorded session")))
        .child(div().flex_1());
    let layout = &crate::custom::current().layout;
    if layout.groups.iter().any(|g| g.pages.contains(&Page::Chat)) || layout.footer.contains(&Page::Chat) {
        heading = heading.child(controls::button("return-to-recording", p, tr("View conversation"), act(cx, |this, cx| {
            this.replay.dispatch(this.replay.revision, Command::Open);
            this.go(Page::Chat, cx);
        })));
    }
    let mut panel = controls::panel(p).child(heading);
    for run in &replay.runs {
        let path = format!("{} / {}", run.branch, run.id);
        let mut row = h_flex().gap_2().flex_wrap().items_center()
            .child(div().text_sm().font_weight(FontWeight::MEDIUM).child(path));
        if page == Page::Orchestration {
            if let Some(from) = &run.from {
                row = row.child(look::meta(p, tr_with("Resumed from {run}", &[("run", from)])));
            }
            for call in &run.calls {
                row = row.child(look::meta(p, format!("{} {} · {}", call.name, call.target, call.outcome())));
            }
        } else {
            let passed = run.calls.iter().filter(|c| c.state == State::Done).count();
            row = row.child(look::meta(p, tr_with("Successful calls: {count} / {total}", &[("count", &passed), ("total", &run.calls.len())])));
            if run.calls.iter().any(|c| c.decision.as_deref() == Some("deny")) {
                row = row.child(look::meta(p, tr("Edit denied")));
            }
            if let Some((completed, total)) = run.progress {
                row = row.child(look::meta(p, tr_with("Progress: {done} / {total}", &[("done", &completed), ("total", &total)])));
            }
        }
        panel = panel.child(row.child(div().flex_1()).child(look::meta(p, run.status())));
    }
    Some(panel.into_any_element())
}

fn replay_view(shell: &Shell, p: &Palette, cx: &Context<Shell>) -> AnyElement {
    let replay = &shell.replay;
    let revision = replay.revision;
    let action = |command| act(cx, move |this, _| this.replay.dispatch(revision, command));
    let mut toolbar = h_flex().flex_wrap().gap_2().items_center()
        .child(controls::button("close-recording", p, tr("Back to chat"), action(Command::Close)))
        .child(controls::button("restart-recording", p, tr("Restart"), action(Command::Restart)));
    let layout = &crate::custom::current().layout;
    for page in [Page::Orchestration, Page::Compare] {
        if layout.groups.iter().any(|g| g.pages.contains(&page)) || layout.footer.contains(&page) {
            toolbar = toolbar.child(controls::button(page.id(), p, page.title(), act(cx, move |this, cx| this.go(page, cx))));
        }
    }

    let mut body = v_flex().w_full().max_w(px(chat::MEASURE)).gap_3()
        .child(toolbar)
        .child(div().text_base().font_weight(FontWeight::SEMIBOLD).child(tr("Recorded session")))
        .child(div().text_sm().text_color(p.text_secondary).child(tr("Offline simulation. No files are changed and no permissions are saved.")));

    if replay.invalid {
        body = body.child(div().text_sm().child(tr("The recording is incomplete or invalid.")));
    } else if let Some(run) = replay.runs.last() {
        if let Some(call) = run.calls.iter().find(|call| call.state == State::Waiting) {
            let handle = cx.entity().downgrade();
            let risk = match call.risk.as_deref() {
                Some("low") => tr("Low risk"),
                Some("medium") => tr("Medium risk"),
                _ => tr("High risk"),
            };
            body = body.child(look::meta(p, format!("{} · {} · {}", run.branch, run.id, risk)))
                .children(call.proposal().map(|(before, after)| {
                    div().text_sm().font_family(look::mono()).child(format!("- {before}\n+ {after}"))
                }))
                .child(chat::approval(p, provider::find("claudecode"), &format!("{} {}", call.name, call.target),
                    tr("Approve this simulated edit?"), chat::Leave::Asked, provider::colored(cx), move |leave, window, cx| {
                        let answer = match leave {
                            chat::Leave::Denied => "deny",
                            chat::Leave::Once => "once",
                            chat::Leave::Always => "always",
                            chat::Leave::Asked => return,
                        };
                        let _ = handle.update(cx, |this, cx| {
                            if this.replay.revision != revision || this.page != Page::Chat { return; }
                            this.replay.dispatch(revision, Command::Answer(answer));
                            window.focus(&this.replay_focus, cx);
                            cx.notify();
                        });
                    }));
        } else if let Some(label) = replay.next() {
            body = body.child(controls::button_of("next-recording", p, ButtonKind::Primary, Some(L::Play), label, action(Command::Next)));
        }
    }

    for run in &replay.runs {
        let mut panel = controls::panel(p)
            .child(h_flex().gap_2().flex_wrap()
                .child(div().text_sm().font_weight(FontWeight::SEMIBOLD).child(format!("{} / {}", run.branch, run.id)))
                .child(div().flex_1()).child(look::meta(p, run.status())));
        if let Some(from) = &run.from {
            panel = panel.child(look::meta(p, tr_with("Resumed from {run}", &[("run", from)])));
        }
        if let Some((completed, total)) = run.progress {
            panel = panel.child(look::meta(p, tr_with("Progress: {done} / {total}", &[("done", &completed), ("total", &total)])));
        }
        for call in &run.calls {
            let mut row = v_flex().gap_1()
                .child(h_flex().flex_wrap().gap_2()
                    .child(div().text_sm().child(format!("{}  {}", call.name, call.target)))
                    .child(div().flex_1()).child(look::meta(p, call.outcome())));
            if let Some(decision) = &call.decision {
                row = row.child(look::meta(p, match decision.as_str() {
                    "deny" => tr("Edit denied"),
                    "expired" => tr("Approval expired"),
                    "always" => tr("Approved for this simulation"),
                    _ => tr("Edit approved"),
                }));
            }
            if let Some(result) = &call.result {
                row = row.child(look::meta(p, result.clone()));
            }
            panel = panel.child(row);
        }
        if let Some(error) = &run.error {
            panel = panel.child(div().text_sm().child(error.clone()));
        }
        if !run.text.is_empty() {
            panel = panel.child(div().text_sm().child(run.text.clone()));
        }
        body = body.child(panel);
    }
    let ring = controls::focus_ring(p);
    let session = div().id("recorded-session").track_focus(&shell.replay_focus)
        .border_1().border_color(transparent_black()).focus_visible(move |s| s.border_color(ring))
        .size_full().overflow_y_scroll().text_color(p.text)
        .child(div().flex().justify_center().p_4().child(body));
    controls::scroll_area(session).into_any_element()
}

pub fn render(shell: &mut Shell, p: &Palette, window: &mut Window, cx: &mut Context<Shell>) -> AnyElement {
    if shell.replay.visible { return replay_view(shell, p, cx); }
    let colored = provider::colored(cx);
    let transcript = transcript(shell, p, colored, cx);
    let dock = composer_dock(shell, p, colored, window, cx);
    div()
        .relative()
        .size_full()
        .child(
            // the transcript stops above the composer's footer and fades out at both ends, under the header and
            // under the composer that float over it
            controls::scroll_area_of(&shell.ai.chat_scroll, div().id("chat-scroll").absolute().top_0().left_0().right_0().bottom(px(FOOT)).overflow_y_scroll().overflow_fade_y(px(20.)).child(
                div()
                    .w_full()
                    .flex()
                    .justify_center()
                    .px_6()
                    .pt(px(HEAD))
                    .pb(px(DOCK))
                    .child(v_flex().w_full().max_w(px(chat::MEASURE)).gap_4().children(transcript)),
            ))
            .under(px(HEAD), px(DOCK)),
        )
        .child(header(shell, p, colored, cx))
        .child(dock)
        .into_any_element()
}

/// The session's header, glass over the transcript that scrolls under it: the agent, the session's name, its state,
/// its branch, its sub-agents.
fn header(shell: &Shell, p: &Palette, colored: bool, cx: &mut Context<Shell>) -> AnyElement {
    let pr = provider::find("claudecode");
    let working = shell.ai.sent.iter().any(|(_, at)| at.elapsed().as_secs() < 4);
    // @bodyshell:if live-agent
    let working = working || shell.ai.run.is_some();
    // @bodyshell:end
    theme::glass(h_flex(), p, Glass::Island)
        .absolute()
        .top(px(8.))
        .left(px(8.))
        .right(px(8.))
        .h(px(44.))
        .px_3()
        .gap_3()
        .items_center()
        .rounded(theme::radius()).rounded_smoothing(theme::smoothing())
        .text_color(p.text)
        .child(provider::tile(p, pr, 26., colored))
        .child(v_flex().min_w_0().child(div().text_sm().font_weight(FontWeight::MEDIUM).child(tr("Migrate the payments module"))).child(look::meta(p, tr("bodyshell · migration-api · 12 min ago"))))
        .child(div().flex_1())
        // @bodyshell-example agent-look
        .child(look::status_pill("session-state", p, if working { Status::Working } else { Status::Approval }))
        // @bodyshell-example-end
        .child(provider::chip(p, provider::find("codex"), Some(tr("2 sub-agents")), colored))
        .child(controls::bar_button("open-recording", p, L::Play, tr("Replay offline session"), act(cx, |this, _| {
            this.replay.dispatch(this.replay.revision, Command::Open);
        })))
        .child(crate::controls::bar_button("to-artifacts", p, L::PanelRightOpen, tr("Open the artifacts"), act(cx, |this, cx| this.go(Page::Artifacts, cx))))
        .into_any_element()
}

fn transcript(shell: &Shell, p: &Palette, colored: bool, cx: &mut Context<Shell>) -> Vec<AnyElement> {
    let ai = &shell.ai;
    let pr = provider::find("claudecode");
    let rows = [
        ToolRow { icon: L::FileText, verb: tr("Read").into(), target: "src/payments/client.rs".into(), status: Status::Done, note: tr("214 lines").into() },
        ToolRow { icon: L::Search, verb: tr("Searched").into(), target: tr("\"charge(\" in src/").into(), status: Status::Done, note: tr("12 results").into() },
        ToolRow { icon: L::Terminal, verb: tr("Ran").into(), target: "cargo test -p payments".into(), status: Status::Failed, note: tr("1 test fails").into() },
        ToolRow { icon: L::SquarePen, verb: tr("Edited").into(), target: "src/payments/client.rs".into(), status: Status::Done, note: "+38 −12".into() },
        ToolRow { icon: L::SquarePen, verb: tr("Edited").into(), target: "src/payments/webhook.rs".into(), status: Status::Done, note: "+16 −0".into() },
        ToolRow { icon: L::Terminal, verb: tr("Ran").into(), target: "cargo test -p payments".into(), status: Status::Done, note: tr("14 passed · 4.2 s").into() },
    ];
    let output = chat::output(p, "cargo test -p payments", &OUTPUT, ai.output_open, Some(101), Box::new(act(cx, |this, _| this.ai.output_open = !this.ai.output_open)));
    let delegated = [
        Delegated { provider: "codex", title: tr("Write the integration tests"), status: Status::Working, note: tr("tests/payments.rs · 3 of 8") },
        Delegated { provider: "gemini", title: tr("Read the API v2 docs"), status: Status::Done, note: tr("“Amounts are in cents; v1 keys are refused.”") },
    ];
    let mut out = vec![
        copyable("ask", chat::user_bubble(p, tr(ASK), &["src/payments/", "docs/api.md"]), tr(ASK)),
        chat::thought(p, ai.thought_open, 8, tr(THOUGHT), Box::new(act(cx, |this, _| this.ai.thought_open = !this.ai.thought_open))),
        chat::activity(p, ai.activity_open, tr("Read 2 files · ran 2 commands · edited 2 files"), &rows, Some((2, output)), Box::new(act(cx, |this, _| this.ai.activity_open = !this.ai.activity_open))),
        // @bodyshell-example markdown
        copyable("answer", markdown::render(p, tr(REPLY)).into_any_element(), tr(REPLY)),
        // @bodyshell-example-end
        chat::delegation(p, &delegated, colored, |_, _, _| {}),
        chat::changes(
            p,
            &[("src/payments/client.rs", 38, 12), ("src/payments/webhook.rs", 16, 0)],
            &ai.changed,
            ai.review,
            {
                let shell = cx.entity().downgrade();
                move |row, _, cx| {
                    let _ = shell.update(cx, |this, cx| {
                        this.ai.changed.pick(row);
                        cx.notify();
                    });
                }
            },
            Box::new(act(cx, |this, _| this.ai.review = Review::Accepted)),
            Box::new(act(cx, |this, _| this.ai.review = Review::Rejected)),
        ),
        // @bodyshell-example conversation
        chat::approval(p, pr, "git push origin migration-api", tr("Pushing the branch publishes it to the shared repository: the agent asks first."), ai.leave, colored, {
            let shell = cx.entity().downgrade();
            move |leave, _, cx| {
                let _ = shell.update(cx, |this, cx| {
                    this.ai.leave = leave;
                    cx.notify();
                });
            }
        }),
        // @bodyshell-example-end
        chat::artifact_card(p, tr("Migration plan"), tr("Document"), 3, act(cx, |this, cx| this.go(Page::Artifacts, cx))),
        chat::reply_actions(p, ai.liked, {
            let shell = cx.entity().downgrade();
            move |up, _, cx| {
                let _ = shell.update(cx, |this, cx| {
                    this.ai.liked = if this.ai.liked == Some(up) { None } else { Some(up) };
                    cx.notify();
                });
            }
        }),
    ];
    for (i, (text, at)) in ai.sent.iter().enumerate() {
        let mentions: Vec<&str> = text.split_whitespace().filter_map(|w| w.strip_prefix('@')).collect();
        let words: String = text.split_whitespace().filter(|w| !w.starts_with('@')).collect::<Vec<_>>().join(" ");
        out.push(copyable(("sent", i), chat::user_bubble(p, if words.is_empty() { text } else { &words }, &mentions), text));
        // @bodyshell:if live-agent
        if let Some(turn) = ai.turns.get(&i) {
            out.extend(live_turn(i, turn, p, cx));
            continue;
        }
        // @bodyshell:end
        let secs = at.elapsed().as_secs();
        if secs < 4 {
            out.push(chat::working(p, secs));
        } else {
            let reply = format!(
                "{}{}",
                if mentions.is_empty() { tr("Got it.").to_string() } else { tr_with("Got it, with {count} file(s) in context.", &[("count", &mentions.len())]) },
                tr(" **Demonstration reply**: plug your agent into `AiDemo::send` (`src/pages/agents.rs`) for it to answer here.")
            );
            out.push(copyable(("reply", i), markdown::render(p, &reply).into_any_element(), &reply));
        }
    }
    out
}

// @bodyshell:if live-agent
/// The live agent's turn for message `i`: its thinking, the tools it used, its reply, and how the turn stands.
fn live_turn(i: usize, turn: &live::Turn, p: &Palette, cx: &mut Context<Shell>) -> Vec<AnyElement> {
    let mut out = Vec::new();
    let seconds = turn.took.unwrap_or_else(|| turn.started.elapsed()).as_secs();
    if !turn.reasoning.is_empty() {
        let toggle = act(cx, move |this, _| {
            if let Some(t) = this.ai.turns.get_mut(&i) {
                t.thought_open = !t.thought_open;
            }
        });
        let thought = chat::thought(p, turn.thought_open, seconds as u32, &turn.reasoning, Box::new(toggle));
        out.push(div().id(("live-thought", i)).child(thought).into_any_element());
    }
    if !turn.tools.is_empty() {
        let rows: Vec<chat::ToolRow> = turn
            .tools
            .iter()
            .map(|t| chat::ToolRow {
                icon: tool_icon(&t.name),
                verb: tool_verb(&t.name),
                target: t.target.clone().into(),
                status: match t.failed {
                    None => Status::Working,
                    Some(true) => Status::Failed,
                    Some(false) => Status::Done,
                },
                note: t.note.clone().into(),
            })
            .collect();
        let toggle = act(cx, move |this, _| {
            if let Some(t) = this.ai.turns.get_mut(&i) {
                t.activity_open = !t.activity_open;
            }
        });
        let summary = tr_with("Tools used: {count}", &[("count", &rows.len())]);
        let activity = chat::activity(p, turn.activity_open, &summary, &rows, None, Box::new(toggle));
        out.push(div().id(("live-activity", i)).child(activity).into_any_element());
    }
    if !turn.text.is_empty() {
        out.push(copyable(("live-reply", i), markdown::render(p, &turn.text).into_any_element(), &turn.text));
    }
    match &turn.state {
        TurnState::Running => out.push(div().id(("live-working", i)).child(chat::working(p, seconds)).into_any_element()),
        TurnState::Done => out.push(look::meta(p, tr_with("Answered in {seconds} s", &[("seconds", &seconds)])).into_any_element()),
        TurnState::Interrupted => out.push(look::meta(p, tr("Stopped.")).into_any_element()),
        TurnState::Failed(why) => {
            let text = if why.is_empty() { tr("The agent stopped before it answered.").to_string() } else { tr_with("The agent stopped: {reason}", &[("reason", why)]) };
            out.push(div().text_sm().text_color(look::hue(p, look::Hue::Red)).child(text).into_any_element());
        }
    }
    out
}

/// The icon of a tool of Claude Code's.
fn tool_icon(name: &str) -> L {
    match name {
        "Bash" | "PowerShell" => L::Terminal,
        "Read" => L::FileText,
        "Edit" | "Write" | "MultiEdit" | "NotebookEdit" => L::SquarePen,
        "Grep" | "Glob" => L::Search,
        "WebFetch" | "WebSearch" => L::Globe,
        "Task" | "Agent" => L::Bot,
        _ => L::Wrench,
    }
}

/// What a tool of Claude Code's did, in words; another tool shows its own name.
fn tool_verb(name: &str) -> SharedString {
    match name {
        "Bash" | "PowerShell" => tr("Ran").into(),
        "Read" => tr("Read").into(),
        "Edit" | "Write" | "MultiEdit" | "NotebookEdit" => tr("Edited").into(),
        "Grep" | "Glob" => tr("Searched").into(),
        "WebFetch" | "WebSearch" => tr("Browsed").into(),
        "Task" | "Agent" => tr("Delegated").into(),
        _ => name.to_string().into(),
    }
}
// @bodyshell:end

/// A message of the conversation, whose right click offers to copy its text.
fn copyable(id: impl Into<ElementId>, message: AnyElement, text: &str) -> AnyElement {
    let text = text.to_string();
    div()
        .id(id)
        .child(message)
        .context_menu(move |_, _| {
            let text = text.clone();
            vec![MenuItem::new(tr("Copy the message"), move |_, cx| cx.write_to_clipboard(ClipboardItem::new_string(text.clone()))).icon(L::Copy)]
        })
        .into_any_element()
}

// ---------------------------------------------------------------- composer

fn composer_dock(shell: &mut Shell, p: &Palette, colored: bool, _window: &mut Window, cx: &mut Context<Shell>) -> AnyElement {
    let ai = &shell.ai;
    // the deck: the plan, folded to its header
    let done = TODOS.iter().filter(|t| t.1).count();
    let current = TODOS.iter().find(|t| !t.1).map_or("", |t| tr(t.0));
    let deck_open = ai.deck_open;
    let deck = v_flex()
        .w_full()
        .child(
            h_flex()
                .id("deck-head")
                .h(px(36.))
                .px_4()
                .gap_2()
                .items_center()
                .cursor_pointer()
                .text_xs()
                .on_click(cx.listener(|this, _, _, cx| {
                    this.ai.deck_open = !this.ai.deck_open;
                    cx.notify();
                }))
                .child(Icon::new(L::ListTodo).size(px(14.)).text_color(p.text_secondary))
                .child(div().font_weight(FontWeight::MEDIUM).child(tr_with("To do {done}/{total}", &[("done", &done), ("total", &TODOS.len())])))
                .child(div().text_color(p.text_secondary).child(format!("· {current}")))
                .child(div().flex_1())
                .child(Icon::new(if deck_open { L::ChevronDown } else { L::ChevronUp }).size(px(14.)).text_color(p.text_tertiary)),
        )
        .when(deck_open, |d| {
            d.child(v_flex().px_4().pb_2().gap(px(2.)).children(TODOS.iter().enumerate().map(|(i, (what, done))| {
                let is_current = !done && TODOS.iter().position(|t| !t.1) == Some(i);
                h_flex()
                    .h(px(24.))
                    .gap_2()
                    .items_center()
                    .text_xs()
                    .child(if *done {
                        Icon::new(L::CircleCheck).size(px(13.)).text_color(look::hue(p, look::Hue::Emerald)).into_any_element()
                    } else if is_current {
                        crate::controls::spinner(("todo-spin", i), p, 13., Status::Working.label())
                    } else {
                        Icon::new(L::Circle).size(px(13.)).text_color(p.text_tertiary).into_any_element()
                    })
                    .child(div().when(*done, |d| d.text_color(p.text_secondary).line_through()).child(tr(what)))
            })))
        });

    // the pill: what is attached, the draft, then + at the left and the model and Send at the right
    let attachments = h_flex().gap_1().flex_wrap().children(ai.attachments.iter().enumerate().map(|(i, name)| {
        h_flex()
            .h(px(24.))
            .pl_2()
            .pr_1()
            .gap_1()
            .items_center()
            .rounded(px(6.))
            .bg(p.secondary_bg)
            .text_xs()
            .child(Icon::new(L::Image).size(px(12.)).text_color(p.text_secondary))
            .child(*name)
            .child(
                div()
                    .id(("attachment-remove", i))
                    .size(px(16.))
                    .flex()
                    .items_center()
                    .justify_center()
                    .rounded(px(4.))
                    .cursor_pointer()
                    .hover(|s| s.opacity(0.7))
                    .child(Icon::new(L::X).size(px(11.)).text_color(p.text_secondary))
                    .on_click(cx.listener(move |this, _, _, cx| {
                        if i < this.ai.attachments.len() {
                            this.ai.attachments.remove(i);
                        }
                        cx.notify();
                    })),
            )
    }));
    let has_text = !ai.draft.read(cx).value().trim().is_empty();
    let send = div()
        .id("send")
        .size(px(28.))
        .flex()
        .items_center()
        .justify_center()
        .rounded_full()
        .bg(if has_text { p.primary_bg } else { p.secondary_bg })
        .cursor_pointer()
        .tooltip(|w, cx| Tooltip::new(tr("Send (Enter)")).build(w, cx))
        .child(Icon::new(L::ArrowUp).size(px(15.)).text_color(if has_text { p.primary_text } else { p.text_tertiary }))
        .on_click(cx.listener(|this, _, window, cx| {
            this.ai.send(window, cx);
            cx.notify();
        }));
    // @bodyshell:if live-agent
    // while the live agent works, the send button stops it
    let send = if ai.run.is_some() {
        div()
            .id("stop")
            .size(px(28.))
            .flex()
            .items_center()
            .justify_center()
            .rounded_full()
            .bg(p.primary_bg)
            .cursor_pointer()
            .tooltip(|w, cx| Tooltip::new(tr("Stop (Escape)")).build(w, cx))
            .child(Icon::new(L::Square).size(px(12.)).text_color(p.primary_text))
            .on_click(cx.listener(|this, click: &ClickEvent, _, cx| {
                // (the second press of a double click does not stop what the first one sent)
                if click.click_count() < 2 {
                    this.ai.stop();
                }
                cx.notify();
            }))
    } else {
        send
    };
    // @bodyshell:end
    let round = |id: &'static str, icon: L, tip: &'static str| {
        let hover = p.hover;
        div()
            .id(id)
            .size(px(28.))
            .flex()
            .items_center()
            .justify_center()
            .rounded_full()
            .cursor_pointer()
            .hover(move |s| s.bg(hover))
            .tooltip(move |w, cx| Tooltip::new(tip).build(w, cx))
            .child(Icon::new(icon).size(px(16.)).text_color(p.text_secondary))
    };
    let attach = round("attach", L::Paperclip, tr("Attach a file")).on_click(cx.listener(|this, _, _, cx| {
        this.ai.attachments.push("schema-api.png");
        cx.notify();
    }));
    let model_chip = composer::model_chip(p, ai.model, ai.effort, colored, ai.picker_open, act(cx, |this, _| {
        this.ai.picker_open = !this.ai.picker_open;
        this.ai.mention = None;
    }));
    let pill = v_flex()
        .relative()
        .w_full()
        .px_3()
        .pt_3()
        .pb_2()
        .gap_2()
        // (first, so that it lies behind the draft and the buttons)
        .when(crate::settings::get(cx).effective_prompt_frost(), |d| d.child(crate::ai::frost::layer(p.dark)))
        .when(!ai.attachments.is_empty(), |d| d.child(attachments))
        .child(controls::text_stop(&ai.draft, |draft| Textarea::new(draft).appearance(false).context_menu(crate::field_menu!(ai.draft))).text_sm())
        .child(h_flex().w_full().gap_1().items_center().child(attach).child(div().flex_1()).child(model_chip).child(round("mic", L::Mic, tr("Dictate"))).child(send));

    // the frame holds the deck and the pill as one surface of glass, a rule between them
    let frame = theme::glass(v_flex(), p, Glass::Island)
        .w_full()
        .rounded(px(22.))
        .overflow_hidden()
        .text_color(p.text)
        .child(deck)
        .child(look::rule(p))
        .child(pill);

    // the footer under it: the access mode, where it works, and the context ring
    let (mode, mode_icon) = ACCESS[ai.access % ACCESS.len()];
    let folder = "bodyshell".to_string();
    // @bodyshell:if live-agent
    // where the live agent works
    let folder = if ai.live() {
        let path = crate::pages::agents::AiDemo::folder();
        path.file_name().map_or_else(|| path.display().to_string(), |n| n.to_string_lossy().into_owned())
    } else {
        folder
    };
    // @bodyshell:end
    let footer = h_flex()
        .w_full()
        .px_2()
        .pt_1()
        .gap_1()
        .items_center()
        .child(composer::footer_chip("access", p, mode_icon, tr(mode), ai.access == 1, act(cx, |this, _| this.ai.access = (this.ai.access + 1) % ACCESS.len())))
        .child(composer::footer_chip("folder", p, L::Folder, &folder, false, |_, _| {}))
        .child(composer::footer_chip("branch", p, L::GitBranch, "migration-api", false, |_, _| {}))
        .child(div().flex_1())
        .child(
            h_flex()
                .id("context")
                .gap_2()
                .items_center()
                .text_xs()
                .text_color(p.text_secondary)
                .tooltip(|w, cx| Tooltip::new(tr("Context: 124k of 200k tokens. /compact summarizes it.")).build(w, cx))
                .child(i18n::percent(62))
                .child(usage::context_ring(p, 0.62, 16.)),
        );

    // what floats over the composer: the mention list or the model picker
    let rows = ai.mention_rows();
    let popover: Option<AnyElement> = if let Some(m) = &ai.mention {
        let trigger = m.trigger;
        Some(composer::mention_panel(p, trigger, &rows, ai.mention_lit.min(rows.len().saturating_sub(1)), {
            let shell = cx.entity().downgrade();
            move |i, window, cx| {
                let _ = shell.update(cx, |this, cx| {
                    this.ai.pick_mention(i, window, cx);
                    cx.notify();
                });
            }
        }))
    } else if ai.picker_open {
        let shell = cx.entity().downgrade();
        let shell2 = shell.clone();
        // @bodyshell-example composer
        Some(composer::model_picker(
            p,
            ai.model,
            ai.effort,
            colored,
            move |i, _, cx| {
                let _ = shell.update(cx, |this, cx| {
                    this.ai.model = i;
                    cx.notify();
                });
            },
            move |i, _, cx| {
                let _ = shell2.update(cx, |this, cx| {
                    this.ai.effort = i;
                    cx.notify();
                });
            },
        ))
        // @bodyshell-example-end
    } else {
        None
    };
    div()
        .absolute()
        .bottom(px(12.))
        .left_0()
        .right_0()
        .px_6()
        .flex()
        .justify_center()
        .child(
            v_flex()
                .relative()
                .w_full()
                .max_w(px(chat::MEASURE))
                .child(controls::toasts_above())
                // (the composer's keys are taken in `AiDemo::key`, before the draft's own bindings)
                .children(popover.map(|panel| div().absolute().bottom(relative(1.)).left(px(8.)).pb_2().child(panel)))
                .child(frame)
                .child(footer),
        )
        .into_any_element()
}
