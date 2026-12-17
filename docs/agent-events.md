# Replaying an agent run

The [sample stream](../scripts/agent-events/demo.json) records a fictional change to the type of
`Settings.theme`. Read it as data. File names, commands, decisions and results describe what the user
would see. Replaying a record never reads a project file, starts a tool or grants permission.

The [reference reducer](../scripts/agent-events/replay.mjs) accepts plain JSON. Run the tests from
the repository root with Node.js 22 or later.

```sh
node --test scripts/agent-events/replay.test.mjs
```

In a module alongside the fixture, a caller can pause and replay an arbitrary prefix.

```js
import { readFileSync } from 'node:fs'
import { replay } from './replay.mjs'

const events = JSON.parse(readFileSync(new URL('./demo.json', import.meta.url), 'utf8'))
const pending = replay(events.slice(0, 4))
const history = replay(events.slice(4), pending)
```

The first four records leave an edit waiting for approval. The next one denies it. The complete
history contains four runs, in the order they first appeared.

| Branch | Run | Outcome |
| --- | --- | --- |
| preview | rename | The edit was denied. The run stopped and the call was cancelled. |
| main | rename | Two reads completed in reverse order. The edit succeeded, then the test worker failed. |
| main | retry | A new attempt started the tests and stopped before the result arrived. |
| main | finish | The tests succeeded. Two text fragments form the final reply. |

## GPUI Community Edition

The Conversation page plays a bundled copy of the sample stream. Orchestration and Comparison
read the same history, including attempts on different branches with identical run IDs.
Choose **Deny** for the preview, **Open main branch**, **Allow once**, then **Resume** twice.
Choosing differently exercises a local alternative without changing the recorded stream.

After generating the three profiles, pass their directories in this order to compare every
intermediate Rust snapshot with the JavaScript reducer and check the minimal build for leaks.

```sh
node scripts/agent-events/check-gpui-ce.mjs out/minimal out/agent out/full
```

When the sample changes, update `templates/gpui-ce/src/recording.json` from the sample and
run that check again. The generated project needs no files outside its own directory.

## Reviewing edits

React and Vue include an `EditApproval` example. The decision belongs to one conversation, branch,
run and tool call. Review the scope and the proposed changes before accepting. A different scope
or proposal requires a new decision. Denial, cancellation and expiry have distinct outcomes.
The result lists the simulated changes separately so a partial application remains visible.
The example never writes files.

## Continuing and inspecting a reply

In the React and Vue galleries, `ReplySession` starts with a paused answer. Resuming continues at
the saved text position. Restoring the checkpoint starts a second branch from the same completed
tool result. Switching branches pauses generation. Comparing them keeps both answers available.
The branches share a queue, so sending a message removes it from both branches' pending work.

`AnswerContext` shows the model and the measured token count for the recorded answer. Follow
a citation to its excerpt and line number. The attachment list belongs to the next request.
Removing a file updates that estimate while the cited sources and previous measurement stay
unchanged. Missing counts remain unavailable.

## Identity and ordering

Every event carries nonempty string IDs `conversationId`, `branchId` and `runId`, a positive integer
`seq` and a `type`. A tool event also carries a nonempty `callId` unique within the run. A pair of
calls with the same name can be active at once. Match a result by all four IDs, even when the user
has switched to a different branch since the call began.

The three run coordinates and `seq` identify one immutable event. Start at 1 and increment by one.
Interleave independent runs freely. Deliver a resume after its predecessor has stopped or failed.
Each distinct resume ID denotes a separate attempt, even if several link to the same predecessor.
A duplicate keeps its original sequence and payload. Equal text at two different sequence numbers
is legitimate.

The reducer accepts only the next sequence. It ignores duplicates, gaps and premature resumes
without buffering them. If a sequence exceeds the last applied one by more than one, replay the
missing suffix in order, including the rejected record. Redeliver a premature resume and its
following events after the predecessor closes. Invalid transitions leave the cursor available
for a corrected record. Producers must never assign the same sequence to two different events.

`applyEvent(runs, event)` returns a new history for an accepted transition. Events that do not apply
return the original history, including its cursor. `replay(events, runs)` folds the records over the
supplied history or starts from an empty array. A snapshot contains only the runs, with their last
accepted sequence, state, accumulated text, calls in start order and any progress, error or resume link.

## Transitions

| Event | Additional fields | Effect |
| --- | --- | --- |
| `start` | None | Open a fresh run in `running`. |
| `resume` | `fromRunId` | Start a new run linked to a stopped or failed run on the same branch of the same conversation. Keep the previous attempt intact. |
| `progress` | `completed`, `total` | Set a count between zero and a positive total. Subsequent counts must increase and keep that total. |
| `text` | `piece` | Append a nonempty fragment exactly as supplied, including whitespace. |
| `tool-start` | `callId`, `name`, `target` | Open a running call that requires no decision. |
| `approval` | `callId`, `name`, `target`, `risk` | Open a waiting call and pause the run. Risk is `low`, `medium` or `high`. |
| `answer` | `callId`, `decision` | Only the outstanding request accepts an answer. `once` or `always` moves the call to running. `deny` or `expired` cancels it and stops the run. Keep the decision visible. |
| `tool-end` | `callId`, `state`, `result` | Close a running call as `done`, `failed` or `cancelled` and store its result text. Other calls keep their state. After the run has stopped or failed, record the result of a call it interrupted, once, and leave the run closed. |
| `done` | None | Complete a run once all calls have settled. |
| `stopped` | None | Stop the run. Cancel a pending approval. Mark each running call `cancelled` and `interrupted: true`. |
| `error` | Nonempty string `message` | Mark the run failed, record the error and close its calls as `stopped` does. Preserve completed results. |

One approval can be pending per run. Already running calls may finish during the wait. Defer new calls,
text and progress until the answer arrives. The reducer ignores them during the wait. A tool failure
leaves the run able to report the problem or
try a different call. Once closed, a call or run rejects further events, even at a higher sequence,
except the late result of an interrupted call.
Resumption links to old results without copying the old calls or decisions. A new attempt receives
only the work explicitly present in its own events. A call still running when its run ends, by a stop,
an error or a denial, has an unknown external outcome until its result arrives. The result takes the next
sequence of that run and updates the call, which keeps `interrupted: true` to show that it finished
after the run. Show an interrupted call without a result as an unknown outcome, not as an undone
operation. Check for any effects before retrying an operation that changes data.

## Showing the history

The sample reuses the tool names, example files and twelve tests from the
[terminal demo](../templates/ink/src/agent/demo.ts). Display sample content as supplied and translate
the surrounding labels in English and French. Keep the [interaction rules](interactions.md) for focus,
scroll position and text equivalents.

- React and Vue can show tool states `running`, `done`, `failed` and `cancelled` as `running`, `success`,
  `error` and `cancelled` in their tool call components. Use the approval component for the pending
  decision. Preserve cancellation and expiry in a separate status if the card only offers approved and denied.
- In GPUI-CE, group the activity rows by run. Use the approval view for a waiting decision. Show a
  stopped run explicitly in the activity note. The toolkit's `Limited` status describes a quota or budget.
- For the [terminal agent](tui-agent.md#events-and-the-demo), preserve the existing keys and state marks.
  An adapter can emit the local answer and tool start together on acceptance, or a cancelled call and
  the end of the turn on refusal. The live session owns the lifetime of an Always allow choice.

## Agent actions in the gallery

On the Agents tab in React and Vue, choose **Agent actions** or press Ctrl+K (⌘K on Apple systems).
The gallery builds a fresh [command catalogue](commands.md) each time the palette opens.
Choose a call to expand its details, or a source to reveal the cited line. Restoring a checkpoint
makes **Compare replies** available. Choosing it again keeps both replies visible.

**Review request** only focuses the pending request. It cannot grant or deny permission. After a
decision the entry disappears until the sample asks again. Escape returns focus to the opener.
The [React adapter](../templates/react/src/pages/gallery/agent-commands.ts) and
[Vue adapter](../templates/vue/src/pages/gallery/agent-commands.ts) ship only with the gallery and
the agents module together. Individual registry components never register these actions.

## Long conversations

The React and Vue galleries pass a localized `announcement` to `MessageScroller`. The transcript
remains navigable, with automatic announcements turned off and a separate atomic status for
thinking, reading, writing and completion or interruption. Omit the prop for a polite live log.
When using summaries, disable any nested live region that announces streaming fragments.

Generate both stacks under `out/chat/{agent,full}/{react,vue}` using the matching profiles.
Run `npm ci` in each project and `npx playwright install --only-shell chromium` in `full/react`.
From the repository root, run:

```sh
node scripts/agent-events/conversation.mjs out/chat out/chat/metrics.json --runs=5
node scripts/agent-events/conversation-budget.mjs out/chat/metrics.json
```

The runner builds disposable pages with the generated message, scroller and stream components.
It replays the sample's milestones locally and rejects external page requests. The short case
has two messages. The long case has 500, keeps the first visible during streaming, then jumps
to the latest. Both assert the status changes, busy state and transcript live settings. These
DOM checks do not replace listening with a screen reader.

Each run times 1,024 characters delivered four at a time every 40 ms. The first display and total
times start when the timer starts and end at the frame after the respective text change. The
output includes frame intervals in milliseconds and one second of renderer task time after a
settling second. Short and long alternate order between runs.

The second command checks the median and p95 in each profile against the two-message
case using the [interaction budgets](../scripts/bench-interactions/README.md).
The first fragment uses the interaction latency margin because the clock starts at
streaming, after the simulated tools. Completion uses the response time margin.
Frame intervals are pooled within each case. Pass a calibrated interaction budget JSON file
as the next argument to enforce its stream limits as well. Run on an otherwise idle machine.
