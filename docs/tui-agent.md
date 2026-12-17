# The Agent page of a terminal app

What the `agent` profile adds to the eight terminal templates (`ink`, `textual`, `ratatui`, `bubbletea`,
`terminalgui`, `opentui`, `tview`, `ftxui`): one page where a person talks with an AI agent and follows what it does,
and the components that page is made of. It builds on the shell of [tui-shell.md](tui-shell.md): same layout, keys,
palette, symbols and settings.

Status: validated on 2026-12-04.

## What the profile holds

- A module `agents`: the Agent page, its components, a demo that plays a sample exchange, their texts and tests.
- A profile `agent`: `core` and `agents`. `minimal` stays as it is; `full` keeps `agents` and `gallery`.
- The page comes second in the navigation pane: Home, Agent, Components (with `gallery`), Appearance, About.

No component calls a model. Each one draws the state it is given, and the page changes that state as events
arrive. The template ships a demo that sends those events from a script, so the page is alive at once; an app
replaces the script with its own model or agent and keeps the page.

## Layout

The content area has two parts:

- **The conversation** takes all the room on top and scrolls. It follows the latest line while the reader is at
  the bottom. Scrolling up lets go, a `↓ new` mark shows in its bottom right corner when something arrives, and
  End comes back to the latest line.
- **The composer** is pinned to the bottom: a rule, the field where a message is written (one line, growing to
  five), and a status line with the model's name, how full its context is, and what the agent is doing.

A turn is a speaker's name on its own line (`You`, `Assistant`), then its content indented by two columns. Text
wraps at the width of the area. A line that cannot wrap (a tool's summary, a line of code or of a diff) is cut at
the right edge with an ellipsis; nothing scrolls sideways.

## Components

Eleven components, each in its own file, each with a rendering test:

| Component | What it shows |
| --- | --- |
| Conversation | the turns, scrolling, following the latest line or letting go of it |
| Message | one turn: who speaks, and its blocks in the order they came |
| Streaming text | text that arrives in pieces, with a `▍` mark at its end while it comes |
| Reasoning | `Thinking… 3 s` while the model thinks, then folded as `▸ Thought for 4 s`; unfolded, its text |
| Tool call | one line: state mark, tool name, a summary of its arguments, and its duration on the right; unfolded, its arguments and its result (twelve lines at most, then `… 8 more lines`) |
| Approval | a card where the agent asks before a tool runs: the tool, what it would touch, the risk (low, medium, high) and three choices, Allow once, Always allow, Deny. Once answered it shrinks to a note on the tool's line (`allowed once`, `always allowed`, `denied`) |
| Plan | the agent's task list with a count (`Plan 1/3`), each task with its state mark |
| Diff | a change to a file: its path, `+2 -1`, then the lines with their numbers, `+` for an added line and `-` for a removed one |
| Code block | code with the name of its language above it and line numbers |
| Composer | the field where a message is written, with its prompt mark `>` and a placeholder |
| Status line | the model's name, the context used over its limit with a percentage, and the agent's state |

The diff and the code block are what a tool call or an answer unfolds; they also work alone.

## States and marks

One set of marks for a task of the plan and for a tool call:

| State | Mark | ASCII | Colour |
| --- | --- | --- | --- |
| waiting | `○` | `o` | `text-muted` |
| running | `●` | `*` | `accent` |
| done | `✓` | `+` | `success` |
| failed | `✗` | `x` | `danger` |
| cancelled | `–` | `-` | `text-muted` |

Other marks: folded `▸` (ASCII `>`), unfolded `▾` (`v`), text still arriving `▍` (`_`), more below `↓` (`v`).
Counts of changed lines are always written `+2 -1`. The signs of a diff carry its meaning, so it reads the same
with `NO_COLOR`.

Colours, from the palette of tui-shell.md: `You` in `accent`, `Assistant` in bold `text`, reasoning and notes in
`text-muted`, an added line in `success`, a removed one in `danger`, the border of an approval in `warning` and its
`high risk` tag in `danger`. The context meter is `text-muted`, `warning` from 80 % and `danger` from 95 %.

The agent's state on the status line: `ready`, `thinking…`, `writing…`, `running a tool…`,
`waiting for approval`, `stopped`, `error`.

## Keys

The composer has the focus when the page opens. The status bar of the shell shows the keys of the part that has
the focus.

| Where | Key | Action |
| --- | --- | --- |
| Composer | Enter | send the message |
| | Ctrl+J, or Alt+Enter where the terminal reports it (Ctrl+O in `ftxui`, which reads Ctrl+J as Enter) | add a line |
| | ↑ in an empty composer | bring back the last message sent |
| | Esc | stop the answer in progress; with none, go back to the pane (the shell's rule) |
| | Tab | move the focus to the conversation |
| Conversation | ↑ ↓ | move between the blocks that fold (reasoning, tool calls) |
| | Enter, Space | fold or unfold the block |
| | PgUp, PgDn | scroll |
| | End | go to the latest line and follow it again |
| | Tab | move the focus to the composer |
| Approval | ← → then Enter | choose and answer |
| | y, a, n | allow once, always allow, deny |
| | Esc | stop the answer: the tool call is cancelled |

While a message is being written, letters, digits and `?` go into the composer: `q`, the page numbers and the help
work from the conversation or the pane, as the shell says. Ctrl+C always quits. While the agent answers or waits
for an approval, the composer does not take text and says why (`Waiting for your answer…`); `?` and PgUp, PgDn
then work from it. An approval takes the focus when it comes and gives it back to the composer once answered.

The [action list](tui-shell.md#the-action-list) (Ctrl+P) offers actions for the focused part. These include the
keyboard actions to send, add a line, bring back the last message, stop, fold or unfold the
block, go to the latest line, allow once, always allow or deny. Stop is unavailable when nothing runs, and the
answers when no approval waits. Esc closes the list first; the next Esc stops the answer.

To try a recoverable failure offline, open the list from an idle composer in Ink and choose
**Simulate a test failure**. In Textual, start a reply first and choose **Simulate error**
while it runs. Then choose **Resume run** in Ink or **Resume reply** in Textual. A new
assistant turn starts. The old outcome and the unsent draft remain visible. In a separate
run, deny the proposed edit with `n` and check its outcome in the conversation.

Always allow holds until the app closes: the next call of the same tool runs without asking. It is not saved in
`settings.toml`.

## Events and the demo

The page keeps the conversation as plain data, and one function applies an event to it. That function is pure:
tests feed it events and look at the result, without a clock or a terminal. Each template names the events in its
own types; they carry the same things:

| Event | What changes |
| --- | --- |
| message (who, text) | a turn starts |
| reasoning (text), reasoning end | the reasoning block grows; then it folds, with how long it took |
| text (piece) | the answer grows |
| plan (tasks and their states) | the plan is replaced |
| tool start (id, name, summary) | a tool call appears, running |
| approval (id, tool, what it touches, risk) | the agent waits for an answer |
| tool end (id, state, result, duration) | the call takes its final state; its result is text, a diff or code |
| usage (used, limit) | the context meter moves |
| done, stopped, error (message) | the turn ends and the composer takes text again |

The demo is a script: a list of events with the time to wait before each. Sending a message plays it; answering
an approval lets it go on, and Deny makes it cancel the call and close the turn. Esc stops it. A second message
plays a second, shorter exchange that calls the same tool, which shows what Always allow does.

To plug a real agent in, an app replaces the demo's player with its own source of the same events, and answers
approvals through the page's callback. The template holds no network code and no key.

The demo's sample exchange (the messages, the file names, the code) is data in the demo's own file, in English
only. Every label of the components is in the catalogues, in English and French.

## The history of a run

The conversation is the history: turns stay in the order they came, and an ended turn no longer changes. What
each one keeps reads without colour, at 80 columns:

- every tool call its final mark, and the answer its approval got (`allowed once`, `always allowed`, `denied`);
  a call that Esc or Deny cancelled shows `–` (`-`);
- the plan its last count and marks, the reasoning its duration (`▸ Thought for 4 s`);
- a turn that Esc stopped ends on `Stopped.`, one that failed on `Error:` and the message; the status line then
  says `stopped` or `error` until the next message.

↑ ↓ in the conversation go through the folding blocks of every turn, End comes back to the latest line, and ↑ in
an empty composer brings back the last message sent. At 80 columns a tool call's summary gives way first: its
mark, name, note and duration stay. At 120 × 40 the summary shows whole.

An app whose events can say more ([agent-events.md](agent-events.md)) keeps the outcomes apart with words of its
own: `expired` for an approval that timed out, `outcome unknown` for a call still running when its run stopped and
whose result has not come. A resumed run starts a new Assistant turn and leaves the stopped one as it was.

## Tests

Each template checks, with its own test tools:

- each component's rendering, with Unicode and with ASCII symbols;
- each event, through the function that applies it;
- the page at 80 × 24 and at 60 × 20, the composer at the bottom;
- the path below at 80 × 24 with `NO_COLOR` and ASCII symbols, and the page at 120 × 40 with its status bar;
- a path by keyboard: send a message, let the demo play on a clock the test drives, see the approval take the
  focus, answer `y`, see the turn end and the composer take text again;
- Esc stopping a turn, Deny cancelling a call, Always allow sparing the second question;
- the conversation following the latest line, letting go and coming back;
- every label in both languages.

## Not in the profile

Rendering Markdown, colouring code, calling a model, keeping conversations on disk, slash commands, attachments
and choosing text with the mouse. They are the natural next steps of an app built on it.

## The page at 80 × 24, waiting for an approval

The focused choice of the approval, here Allow once, is drawn in reverse video.

```text
 B Bodyshell  ›  Agent                                           dark · English
┌─ Pages ──────────┐┌──────────────────────────────────────────────────────────┐
│                  ││ You                                                      │
│   Home           ││   Rename the settings module and update its tests.       │
│ ▸ Agent          ││                                                          │
│   Components     ││ Assistant                                                │
│   Appearance     ││   ▸ Thought for 4 s                                      │
│   About          ││   I'll rename the module, then run the tests.            │
│                  ││   Plan 1/3                                               │
│                  ││     ✓ Read the module                                    │
│                  ││     ● Rename it                                          │
│                  ││     ○ Run the tests                                      │
│                  ││   ✓ read_file  src/settings.rs                     0.2 s │
│                  ││   ┌ Allow edit_file? ───────────────────── low risk ─┐   │
│                  ││   │ src/settings.rs  +1 -1                           │   │
│                  ││   │ [ Allow once ]  [ Always allow ]  [ Deny ]       │   │
│                  ││   └──────────────────────────────────────────────────┘   │
│                  ││                                                          │
│                  ││                                                          │
│                  ││ ──────────────────────────────────────────────────────── │
│                  ││ > Waiting for your answer…                               │
│                  ││   demo-model · 12.4k / 200k (6%) · waiting for approval  │
└──────────────────┘└──────────────────────────────────────────────────────────┘
 ←→ choose  Enter answer  y once  a always  n deny  ? help
```

## The page at 120 × 40, while the second answer arrives

The reasoning block is unfolded, and so is the `edit_file` call, which shows its diff.

```text
 B Bodyshell  ›  Agent                                                                                   dark · English
┌─ Pages ────────────────┐┌────────────────────────────────────────────────────────────────────────────────────────────┐
│                        ││ You                                                                                        │
│   Home                 ││   Rename the settings module and update its tests.                                         │
│ ▸ Agent                ││                                                                                            │
│   Components           ││ Assistant                                                                                  │
│   Appearance           ││   ▾ Thought for 4 s                                                                        │
│   About                ││     The field is read in two places, and one test names it.                                │
│                        ││   I'll rename the module, then run the tests.                                              │
│                        ││   Plan 3/3                                                                                 │
│                        ││     ✓ Read the module                                                                      │
│                        ││     ✓ Rename it                                                                            │
│                        ││     ✓ Run the tests                                                                        │
│                        ││   ✓ read_file  src/settings.rs                                                       0.2 s │
│                        ││   ✓ edit_file  src/settings.rs  +1 -1                                 allowed once · 0.1 s │
│                        ││       src/settings.rs                                                                      │
│                        ││       12   pub struct Settings {                                                           │
│                        ││       13 -     pub theme: String,                                                          │
│                        ││       13 +     pub theme: Theme,                                                           │
│                        ││       14       pub language: String,                                                       │
│                        ││   ✓ run_tests  cargo test                                                            3.4 s │
│                        ││   Done: `Settings.theme` is now a `Theme`, and the 12 tests pass.                          │
│                        ││                                                                                            │
│                        ││ You                                                                                        │
│                        ││   Show me the new type.                                                                    │
│                        ││                                                                                            │
│                        ││ Assistant                                                                                  │
│                        ││   It is an enum with the three choices of the Appearance page:                             │
│                        ││     rust                                                                                   │
│                        ││     1  pub enum Theme {                                                                    │
│                        ││     2      System,                                                                         │
│                        ││     3      Dark,                                                                           │
│                        ││     4      Light▍                                                                          │
│                        ││                                                                                            │
│                        ││                                                                                            │
│                        ││ ────────────────────────────────────────────────────────────────────────────────────────── │
│                        ││ >                                                                                          │
│                        ││   demo-model · 18.2k / 200k (9%) · writing…                                                │
└────────────────────────┘└────────────────────────────────────────────────────────────────────────────────────────────┘
 Esc stop  Tab conversation  PgUp PgDn scroll  Ctrl+B pane  ? help
```
