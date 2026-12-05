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
| Job lifecycle, adapters, provider statuses | `src/components/ui/lib/jobs.ts` | `src/components/ui/shared/jobs.ts` | `generate` |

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

## Provider adapters

An adapter puts one provider behind one interface: `submit(request)` returns the provider's request id and a first
snapshot, `status(requestId)` returns a snapshot (also used to resume a job), and `cancel(requestId)` cancels.
**An adapter runs where the keys are, in the app's server or in its desktop shell, never in the page.**

When the provider is done, the adapter reports `finalizing` until it holds the outputs (fetched from fal's response
URL, or copied from Replicate's URLs, which expire), then `succeeded` with them. A status the mapping does not know
leaves the state unchanged. A refusal on content grounds is recognized from the provider's error kind or message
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
