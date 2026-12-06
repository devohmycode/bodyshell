# Media contracts

What the media and generation components share in every stack: the media clock, the time model, the job lifecycle
and the provider adapters. A transport bar, a timeline, a waveform or a synced text built on these contracts works
with any player, and a generation queue works with any provider.

The reference code is TypeScript, in two copies that follow their template's style and behave alike:

| Contract | React | Vue | Module |
| --- | --- | --- | --- |
| Clock, timecodes, time model, transport rules | `src/components/ui/lib/media.ts` | `src/components/ui/shared/media.ts` | `media` |
| Clock over a media element | `src/components/ui/lib/media-clock.ts` | `src/components/ui/shared/media-clock.ts` | `media` |
| Keyboard shortcuts | `src/components/ui/lib/media-shortcuts.ts` | `src/components/ui/shared/media-shortcuts.ts` | `media` |
| Multitrack timeline: edits, history, snapping, zoom, proposals | `src/components/ui/lib/timeline.ts` | `src/components/ui/shared/timeline.ts` | `media` |
| Job lifecycle, adapters, provider statuses | `src/components/ui/lib/jobs.ts` | `src/components/ui/shared/jobs.ts` | `generate` |
| Generation queue: jobs kept and resumed | `src/components/ui/lib/job-queue.ts` | `src/components/ui/shared/job-queue.ts` | `generate` |
| Adapters: fal, Replicate, ElevenLabs, offline, bridge | `src/components/ui/lib/provider-adapters.ts` | `src/components/ui/shared/provider-adapters.ts` | `generate` |
| Generation settings: models, cost, request | `src/components/ui/lib/generation.ts` | `src/components/ui/shared/generation.ts` | `generate` |
| Reference slots: modes, refusals, roles | `src/components/ui/lib/references.ts` | `src/components/ui/shared/references.ts` | `generate` |

`node scripts/test-media-contracts.mjs` runs the same tests against both copies (Node 22.18 or later, which strips
the types itself); CI runs it in the `create-bodyshell` job. The native stacks implement the same shapes and rules,
sketched at the end of this page.

## Units

- **Time** is in milliseconds from the start of the media, as a floating-point number. A range includes its start
  and excludes its end.
- **Frames** count from 0. Frame *n* starts at *n* × 1000 / fps. The frame shown at a time is
  `floor(time × fps / 1000 + 1e-6)`: the small margin keeps a time computed from a frame on that frame, since
  1000 / fps is rarely a whole number.
- **Timecodes** are `hh:mm:ss:ff` when the media has frames and `hh:mm:ss.mmm` when it has none. Frame timecodes
  drop no frames: at 29.97 fps, each second counts 30 frames, so the timecode runs slightly slower than the clock.
  Reading accepts `hh:mm:ss:ff` (with a frame rate) and the clock forms `ss`, `mm:ss` and `hh:mm:ss`, each with an
  optional `.mmm`; a value outside its range (61 minutes, frame 30 at 30 fps) is refused.

## Media clock

Every player gives the components that follow it a clock, whatever plays the media: an HTML media element,
`<hyperframes-player>`, a web view, or a native engine (kira, SoundFlow, `MediaPlayer`).

| State | Meaning |
| --- | --- |
| `status` | `empty`, `loading`, `ready` or `error` |
| `timeMs` | the position |
| `durationMs` | the length, or null while unknown: time controls stay disabled rather than show a false 0:00 |
| `playing` | true while playing |
| `buffering` | true while playback waits for data |
| `rate` | the playback speed; 1 is normal |
| `fps` | the frames per second of a video or composition; null for sound |
| `loop` | the A-B loop, or null: at its end, playback goes back to its start |

The clock offers `getState()`, `play()`, `pause()`, `seek(timeMs)` (kept within the media), `setRate(rate)`,
`setLoop(range)` and `subscribe(listener)`, which returns the function that stops listening.

**Listeners hear every change, and every animation frame while the media plays.** The `timeupdate` event of a media
element fires about four times a second, too rarely to highlight words; a web clock reads the position on
`requestAnimationFrame`, and a native clock on each frame of its window.

### Clock over a media element

`elementClock(element, { fps })` makes the clock of an `<audio>` or `<video>` element; `dispose()` stops it.
`useElementClock` (`use-media-clock.ts`) makes one for a component and disposes of it, and `useClockState` gives a
clock's state to render.

- **Status**: `error` when the element has one, `ready` once the metadata is loaded, `empty` with no source,
  `loading` otherwise.
- **Length**: null unless the element gives a finite number, so a live stream keeps its time controls disabled.
- **Buffering**: playing with too little data to go on.
- **Loop**: a range given backwards is put in order; when the position reaches the end, it goes back to the start.
- A listener hears changes only: an event that changes nothing in the state tells nobody.

## Transport and keyboard

The transport bar and the shortcuts drive a clock and follow the same rules in every stack.

- **Step**: one frame when the media has frames, from frame start to frame start (stepping back inside a frame goes
  to its start); a tenth of a second when it has none.
- **Speeds**: 0.5, 0.75, 1, 1.25, 1.5 and 2; a key moves to the next or the previous one and stops at the ends.
- **Unknown length**: stepping, moving, the timecode field and the loop stay disabled; playing and the speed work.

| Keys | Effect |
| --- | --- |
| `Space` or `K` | play or pause |
| `J`, `L` | back or forward 10 seconds |
| `←`, `→` | back or forward one step |
| `Shift` + `←`, `→` | back or forward 1 second |
| `Home`, `End` | to the start, to the end |
| `0` to `9` | to that many tenths of the length |
| `I`, `O`, `X` | start the loop here, end it here, clear it |
| `[`, `]` | slower, faster |
| `M`, `F` | mute, full screen, when the player can |
| `?` | show the shortcuts |

Letters answer without a modifier; a symbol or a digit counts by its character, whatever keys type it on the
keyboard in use. A key stays with what has the focus where it already means something: a text field, a slider, a
menu, a tab, and `Space` on a button. Listening on the window, a dialog keeps the keys typed in it. Play, mute and
full screen run once a press: a key held down does not toggle them again.

## Multitrack timeline

A timeline project is a list of tracks, from the top, and a list of clips. Times are milliseconds from the start,
as on the clock.

| Track | Meaning |
| --- | --- |
| `id`, `label` | the track, and its name |
| `kind` | `video`, `audio` or `text`; it only changes how its clips look |
| `muted`, `solo` | a muted track is silent; when any track is solo, only the solo tracks play |
| `locked` | its clips cannot be edited, and no clip may come onto it |

| Clip | Meaning |
| --- | --- |
| `id`, `trackId`, `label` | the clip, its track and its name |
| `startMs`, `durationMs` | where it sits on the timeline |
| `sourceStartMs`, `sourceDurationMs` | where it starts in its source media, and the source's length; absent for a clip without one, such as a title |
| `source` | what the application keeps with the clip; the timeline never reads it |

Every edit gives a new project, or refuses with a reason: `locked`, `overlap` (two clips of a track would overlap)
or `missing` (nothing to edit). A store keeps each accepted edit in a history, under a name that undo and redo say.

- **Move**: clips keep their spacing and their tracks relative to each other; they stop at the start and at the
  first and last tracks.
- **Trim**: an edge stops at the clips beside, at the start of the timeline, at the ends of the source and before
  the clip gets shorter than 100 ms. Trimming the start shifts `sourceStartMs` with it.
- **Split**: the clips named, or every clip under the playhead on a track that is not locked; the second halves get
  new ids and are selected.
- **Paste**: the earliest copied clip goes to the playhead, the highest on the focused track.
- **Snap**: a dragged edge sticks to the start, to the edges of the other clips and to the playhead, within 8 pixels.
- **Proposals**: edits someone proposes, such as an agent, are shown as ghosts over the clips until the application
  accepts them, under the same rules as every edit.

| Keys, on a clip | Effect |
| --- | --- |
| `←`, `→`, `↑`, `↓`, `Home`, `End` | to the clip before or after, above or below, first or last on the track |
| `Shift` + an arrow | the same, adding the clip to the selection |
| `Alt` + `←`, `→` | move the selection one frame, or 100 ms; with `Shift`, 1 second |
| `Alt` + `↑`, `↓` | move the selection to the track above or below |
| `S` | split at the playhead |
| `Q`, `W` | trim the start, the end, to the playhead |
| `Delete` | remove the selection |
| `Ctrl` + `C`, `X`, `V` | copy, cut, paste |
| `Ctrl` + `Z`, `Y` (or `Shift` + `Z`) | undo, redo |
| `Ctrl` + `A`, `Escape` | select every clip, clear the selection |
| `+`, `-`, `N` | zoom in, out; snapping on or off |

The keys a timeline answers do not reach the player's shortcuts; the others, `Space` among them, do.

## Time model

A script is a list of segments; each segment is spoken by one voice in one take, and carries the timings of its
words.

| Segment | Meaning |
| --- | --- |
| `id`, `speakerId` | the segment, and its speaker in a dialogue |
| `text`, `voiceId`, `modelId`, `instructions`, `settings` | what makes its audio |
| `status` | `stale`, `generating`, `ready` or `failed` |
| `fingerprint` | the fingerprint of the input the current audio was made from |
| `audioRef`, `durationMs` | where the audio is (URL, file path or asset id), and its length |
| `words` | the words of the current audio; empty while stale |
| `gapAfterMs` | the silence before the next segment |

| Word | Meaning |
| --- | --- |
| `text` | the word as written, punctuation included |
| `charStart`, `charEnd` | its place in the segment's text, in UTF-16 code units, end excluded |
| `startMs`, `endMs` | when it is heard, from the start of the segment's audio |
| `tag` | true for an audio tag such as `[whispers]`: written for the model, not spoken |
| `loss` | how unsure a forced alignment is of the word (higher is worse); absent when the speech model gave the times |

Offsets count UTF-16 code units, as JavaScript, C# and the web views do. Rust and Luau strings are UTF-8: convert
an offset before slicing.

### Script timeline

A segment starts where the lengths and gaps of the segments before it end. At a time on the script's timeline,
`locate` gives the segment heard, the time into it, and the word heard. A segment that is not `ready` has no word
timings and plays as a block.

The word heard is the last word started at or before the time, so that the highlight holds through the silence
between two words. Audio tags are skipped, and there is none before the first word.

### From character timings to words

Speech models that time their output give one entry per character: ElevenLabs's `with-timestamps` answer holds
`audio_base64`, `alignment` (the original text) and `normalized_alignment` (the text after numbers and
abbreviations were spelled out), each with `characters`, `character_start_times_seconds` and
`character_end_times_seconds`. Words come from `alignment`, so that their offsets match the text shown:

1. White space ends a word.
2. An opening bracket starts an audio tag, which stays one word, spaces included, until its closing bracket; a line
   break ends a tag left open.
3. A word starts at its first character's start and ends at its latest character end; seconds become milliseconds,
   rounded.

When a model gives no timings (most local models), a forced alignment of the segment's audio against its text
(ElevenLabs's forced alignment, or WhisperX on a server) gives them, with a `loss` per word.

### Stale segments and fingerprints

A segment's audio is stale as soon as its text, voice, model, instructions or settings change: it loses its word
timings and plays as a block until it is generated again. Only that segment is generated again; the others keep
their audio, and the starts of the segments after it move by the change of its length. Keep the old take until the
new one is accepted, for undo and for comparing the two.

The fingerprint is the same in every stack for the same input:

1. Write the settings as `key=value`, sorted by key (in UTF-16 code unit order: keep keys in ASCII), numbers as
   JavaScript's `String(number)` writes them, and join them with U+001E.
2. Join `v1`, the model, the voice, the instructions (empty if none), the settings and the text with U+001F.
3. Hash the UTF-8 bytes of that text with FNV-1a on 32 bits, and write the result as 8 lowercase hexadecimal digits.

FNV-1a starts from `0x811c9dc5`; for each byte, it takes the exclusive or with the byte, then multiplies by
`0x01000193` modulo 2³². Test values: `""` gives `811c9dc5`, `"a"` gives `e40c292c`, `"foobar"` gives `bf9cf968`.

Captions come from the same words: group them into cues by sentence or by line length, and write them as WebVTT or
SRT.

## Job lifecycle

A job is anything a provider makes: an image, a video, speech, or a render. It goes through ten states, and the
components show each one the same way whatever the provider.

| State | Meaning | What the components show |
| --- | --- | --- |
| `draft` | being set up; checked on the client, cost estimated | Generate is disabled, with the reason |
| `submitted` | sent, no answer yet | a placeholder at once, at the right aspect ratio |
| `queued` | waiting at the provider | the place in the queue, and Cancel |
| `starting` | a worker is booting (Replicate) | its own indeterminate shimmer: it can be slow |
| `running` | being made | progress when the provider reports it, else the elapsed and the usual time; logs on demand |
| `finalizing` | the provider is done; the app is fetching or copying the files | a poster frame first |
| `succeeded` | the files are the app's | the result replaces the placeholder; the cost is charged |
| `failed` | an error | the message, Retry with the same settings, Edit, and whether credits came back |
| `blocked` | refused on content grounds | a neutral blurred tile, the reason, Edit the prompt |
| `canceled` | canceled, or past its deadline | a greyed tile, and Retry |

**States only move forward.** Providers skip states, so any jump forward is allowed; news that would move a job back
(a late answer to an earlier poll) is ignored, and the four terminal states (`succeeded`, `failed`, `blocked`,
`canceled`) never change. A new state replaces the details of the old one: leaving the queue drops the place in it.
The first state from `starting` on sets `startedAt`, and a terminal state sets `finishedAt`.

**A retry is a new job** that names the failed one in `retryOf`; work started from a result (extend, remix,
upscale) names that result in `parentId`, which gives the lineage of a generation.

**A blocked job is never retried by itself.** It is not a failure: the request has to change.

**Jobs survive a reload.** The app saves each job with the provider's request id, and on start it asks the
adapter for the status of every job that has one and is not terminal.

### Generation queue

The queue (`createJobQueue`) is what a component follows. It keeps every job, with its request so that Retry sends
the same settings, in a storage such as `localStorage`, under a key of the app; it keeps every job in progress and
the 50 newest ended ones.

- **Draft**: `create` keeps a request as a draft, with the time and cost the adapter's `estimate` gives; `send`
  submits it. `submit` does both.
- **Following**: once the provider has answered, the queue asks `status` every 1.5 s until the job ends. A provider
  out of reach is asked again, less and less often, and the job stays where it was.
- **Cancel**: the job is `canceled` at once, and the adapter cancels at the provider. A job canceled while it was
  being sent is canceled at the provider as soon as its request id comes back.
- **Retry**: a failed or canceled job is sent again as a new job that names it in `retryOf`; a blocked one is not.
- **Resume**: `resume` follows again every job that has a request id. A job the page left before its provider
  answered fails with the code `interrupted`: nothing tells whether the provider received it.
- **Errors**: a request the provider refuses becomes `failed`, or `blocked` for a refusal on content grounds. The
  queue and the shipped adapters give their errors a code (`interrupted`, `no_adapter`, `no_output`, `no_voice`,
  `lost`, `store_failed`, `content_policy`), which a component turns into its own text; a provider's own message is
  shown as it comes.

### Generation settings

A composer works from a catalogue of models. Each model names the modes it makes (`text-to-image`,
`image-to-image`, `text-to-video`, `image-to-video`, `text-to-speech`), the adapter that sends its requests, its
status, its price, and the values it takes for each setting; a setting it does not take is absent.

| Model | Meaning |
| --- | --- |
| `status` | `available`; `deprecated` (still runs, marked); `unavailable` or `paid` (cannot be chosen) |
| `aspectRatios`, `resolutions`, `durations`, `frameRates` | the values it takes |
| `maxCount`, `seed`, `camera`, `styles` | how many outputs a request gives; whether it takes a seed, a camera move, styles |
| `pricing` | an amount for each output, or for each second of each output, in a unit, with a factor by resolution |
| `maxPromptLength` | the longest prompt it takes |

- **Changing the model** (`fitSettings`) keeps the mode when the model makes it, else takes its first one; each
  setting it takes moves to the nearest value it takes; a setting it does not take keeps its value, so that it comes
  back with another model, and is shown greyed.
- **The cost** (`estimateCost`) counts only the settings the model takes: the rate at the resolution asked, times
  the outputs, times the seconds for a price per second. It is shown on Generate before sending.
- **Generate waits** (`composerIssue`) for a model that can be chosen, a prompt that is not empty and not too long,
  and a cost within the balance when the app gives one.
- **The request** (`toRequest`) carries the parameters the model takes under provider-neutral names: `aspect_ratio`,
  `resolution`, `duration`, `num_outputs`, `seed` (drawn when left free), `fps`, `camera` (`move`, `intensity`)
  and `styles` (`id`, `weight`, in order). An adapter turns them into its provider's names where they differ.

### Reference slots

References guide a request in named slots, which its mode proposes: none with **Text**, the start and end frames
with **Images**, a character, a style and a subject with **Ingredients**. A model names the slots it takes
(`references`); the others are greyed, and their references stay out of the request.

- **Sources**: a file dropped or chosen, an image dragged from a gallery (the drag carries
  `application/x-generation-reference`, `{ url, name, type }` in JSON, or a `text/uri-list`), or one generated for
  the slot by the app.
- **States**: empty, being sent (or checked), ready, or refused with its reason: a type the slot does not take
  (PNG, JPEG or WebP unless the app says otherwise), a size over the limit, a face in a slot where faces are not
  taken (the app says which slots, and whether an image shows a face), or a sending that failed.
- **Role**: a ready reference can be used as another of the mode's slots; the one there takes its place.
- **The request** carries the ready references of the mode under `reference_mode` and `references`, a list of
  `{ role, url }`, after the parameters of the generation settings.

## Provider adapters

An adapter puts one provider behind one interface: `submit(request)` returns the provider's request id and a first
snapshot, `status(requestId)` returns a snapshot (also used to resume a job), and `cancel(requestId)` cancels.
**An adapter runs where the keys are, in the app's server or in its desktop shell, never in the page.**

An adapter may also have `estimate(request)`, which gives the usual time and the cost of a request.

When the provider is done, the adapter reports `finalizing` until it holds the outputs (fetched from fal's response
URL, or copied from Replicate's URLs, which expire), then `succeeded` with them; given a `keep` function, the fal and
Replicate adapters copy each file with it first, and a provider that gave no file fails the job (`no_output`). A
status the mapping does not know leaves the state unchanged. A refusal on content grounds is recognized from the provider's error kind or message
(content policy, NSFW, safety, moderation, flagged, sensitive); providers do not document a common code, so adapters
can refine this test.

### fal

| fal | State |
| --- | --- |
| `IN_QUEUE`, with `queue_position` | `queued` |
| `IN_PROGRESS`, with `logs` | `running` |
| `COMPLETED` without `error` | `finalizing`: the result waits at `response_url` |
| `COMPLETED` with `error` (message) and `error_type` (kind) | `failed`, or `blocked` for a refusal |

fal reports a failure as `COMPLETED`: only `error` tells it apart. fal has no cancelled status: after a cancel
request (`200` with `OK` for a queued request, `202` with `CANCELLATION_REQUESTED` for a running one), the adapter
reports `canceled` itself. A `504` whose `X-Fal-Request-Timeout-Type` is `user` means no runner started in time:
`failed`.

The adapter keeps as request id the request's own path, `owner/app/requests/<id>`: fal's URLs name the owner and
the app, never the endpoint, so `fal-ai/flux/dev` is followed at `fal-ai/flux/requests/…`. The request's prompt and
parameters are fal's input as they are.

### Replicate

| Replicate | State |
| --- | --- |
| `starting` (a worker boots) | `starting` |
| `processing` | `running` |
| `succeeded`, with `output` | `finalizing`, with the output URLs |
| `failed`, with `error` | `failed`, or `blocked` for a refusal |
| `canceled` (also past a `Cancel-After` deadline) | `canceled` |

Replicate's `logs` is one text: it becomes one line per log entry.

### ElevenLabs

Speech with timestamps comes back in one answer: the job goes from `submitted` to `finalizing` while the audio is
stored, then `succeeded`; its words come from `alignment` as described above.

The request's prompt is the text, its model id the speech model, and its `voiceId` parameter the voice (`no_voice`
without one); its other parameters (`voice_settings`, `language_code`…) go as they are. The app gives a `store`
function, which keeps the audio and the timings and returns the file kept. What is being stored lives in the
adapter's process: after a restart, the job fails with the code `lost`.

### Offline

The offline adapter needs no provider and no key: a job waits in a queue, starts, runs with its progress, finalizes
and succeeds in about seven seconds, with a drawing at the request's aspect ratio, or a short tone for speech, unless
the app gives its own samples. Its `outcome` parameter makes it fail while running (`offline_failure`), or be
blocked as it starts (`content_policy`). Where a job stands follows from its request id and the time alone, so a
reload finds it where it was. The gallery uses it to show every state.

### From the page to the keys

`bridgeAdapter(id, send)` is an adapter for the page: it hands each call (`submit`, `status`, `cancel`) to `send`,
which posts it to the app's server or to its desktop shell. There, `answerAdapterCall(adapters, call)` runs it with
the adapter that holds the key, and its answer goes back as JSON. A call that is not one throws with the code
`bad_call`, and a provider without an adapter with `no_adapter`.

```ts
// On the server, with the keys in its environment.
const adapters = [falAdapter({ key: process.env.FAL_KEY! }), replicateAdapter({ token: process.env.REPLICATE_API_TOKEN! })]
app.post('/api/generate', async (request, reply) => reply.send(await answerAdapterCall(adapters, request.body)))

// In the page.
const post = async (call: AdapterCall) => {
  const response = await fetch('/api/generate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(call) })
  if (!response.ok) throw Object.assign(new Error(await response.text()), { code: `http_${response.status}` })
  return response.json()
}
const queue = createJobQueue({ adapters: [bridgeAdapter('fal', post), bridgeAdapter('replicate', post)], storage: localStorage, key })
```

## Native stacks

The same shapes in each language, to be completed by the tasks that bring the media components to each stack.

### C# (Avalonia, WinUI)

```csharp
public sealed record TimeRange(double StartMs, double EndMs);
public enum MediaStatus { Empty, Loading, Ready, Error }
public sealed record MediaClockState(
    MediaStatus Status, double TimeMs, double? DurationMs, bool Playing, bool Buffering,
    double Rate, double? Fps, TimeRange? Loop);

public interface IMediaClock
{
    MediaClockState State { get; }
    event EventHandler<MediaClockState>? Changed; // every change, and every frame while playing
    Task PlayAsync();
    void Pause();
    void Seek(double timeMs);
    void SetRate(double rate);
    void SetLoop(TimeRange? range);
}

public sealed record Word(string Text, int CharStart, int CharEnd, double StartMs, double EndMs,
    bool Tag = false, double? Loss = null);

public enum JobState { Draft, Submitted, Queued, Starting, Running, Finalizing, Succeeded, Failed, Blocked, Canceled }

public interface IProviderAdapter
{
    string Id { get; }
    Task<(string RequestId, JobSnapshot Snapshot)> SubmitAsync(GenerationRequest request, CancellationToken token);
    Task<JobSnapshot> StatusAsync(string requestId, CancellationToken token);
    Task CancelAsync(string requestId);
}
```

C# strings are UTF-16, like the offsets. The audio clock comes from SoundFlow; WinUI's video clock from
`MediaPlayer`.

### Rust (gpui, gpui-ce, zgx)

```rust
pub struct TimeRange { pub start_ms: f64, pub end_ms: f64 }
pub enum MediaStatus { Empty, Loading, Ready, Error }
pub struct MediaClockState {
    pub status: MediaStatus, pub time_ms: f64, pub duration_ms: Option<f64>, pub playing: bool,
    pub buffering: bool, pub rate: f64, pub fps: Option<f64>, pub looping: Option<TimeRange>,
}

/// In GPUI, the clock is an entity that notifies its observers on every change, and on every frame while playing.
pub trait MediaClock {
    fn state(&self) -> MediaClockState;
    fn play(&mut self);
    fn pause(&mut self);
    fn seek(&mut self, time_ms: f64);
    fn set_rate(&mut self, rate: f64);
    fn set_loop(&mut self, range: Option<TimeRange>);
}

/// `char_start` and `char_end` count UTF-16 code units: convert them to byte offsets before slicing a `str`.
pub struct Word {
    pub text: String, pub char_start: usize, pub char_end: usize,
    pub start_ms: f64, pub end_ms: f64, pub tag: bool, pub loss: Option<f64>,
}

pub enum JobState { Draft, Submitted, Queued, Starting, Running, Finalizing, Succeeded, Failed, Blocked, Canceled }

pub trait ProviderAdapter {
    fn id(&self) -> &str;
    async fn submit(&self, request: &GenerationRequest) -> anyhow::Result<(String, JobSnapshot)>;
    async fn status(&self, request_id: &str) -> anyhow::Result<JobSnapshot>;
    async fn cancel(&self, request_id: &str) -> anyhow::Result<()>;
}
```

The audio clock comes from kira, whose clocks and mixer tracks also serve the mixer; the microphone from cpal.

### Luau (zgx)

```luau
export type TimeRange = { startMs: number, endMs: number }
export type MediaStatus = "empty" | "loading" | "ready" | "error"
export type MediaClockState = {
	status: MediaStatus, timeMs: number, durationMs: number?, playing: boolean,
	buffering: boolean, rate: number, fps: number?, loop: TimeRange?,
}
export type Word = {
	text: string, charStart: number, charEnd: number, startMs: number, endMs: number,
	tag: boolean?, loss: number?,
}
export type JobState = "draft" | "submitted" | "queued" | "starting" | "running"
	| "finalizing" | "succeeded" | "failed" | "blocked" | "canceled"
```

The scripts get the clock, the sound and the decoded frames from the Rust host, which plays the media.
