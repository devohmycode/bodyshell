# Interaction measurements

Measure five journeys in the generated React and Vue galleries on one machine.
The five journeys use production web builds in headless Chromium. The separate
[surface check](#surface-check) also runs inside Electron and Tauri on Windows.

## Reproduce

From the repository root, use a built CLI and a fresh output directory outside
the repository. Inside it, under `out/` for example, Tailwind scans every file of
the repository: the React CSS grows with the other templates, and its size no
longer measures the project. Set `CLI` to an absolute path if using a private
build. The runner resolves Playwright from the React project and uses the same
browser for both builds.

```bash
CLI=packages/create-bodyshell/dist/cli.js
ROOT="${TMPDIR:-/tmp}/bodyshell-interactions"
for stack in react vue; do
  node "$CLI" "$ROOT/$stack" --stack "$stack" --profile full --source . --no-git --yes || exit 1
  (cd "$ROOT/$stack" && npm ci && npm run build) || exit 1
  node "$CLI" "$ROOT/minimal/$stack" --stack "$stack" --profile minimal --source . --no-git --yes || exit 1
  (cd "$ROOT/minimal/$stack" && npm ci && npm run build) || exit 1
done
(cd "$ROOT/react" && npx playwright install --only-shell chromium)
node --test scripts/bench-interactions/*.test.mjs
node scripts/bench-interactions/run.mjs "$ROOT" "$ROOT/smoke.json" --smoke
node scripts/bench-interactions/run.mjs "$ROOT" "$ROOT/profiles.json" --profiles
node scripts/bench-interactions/run.mjs "$ROOT" "$ROOT/metrics.json"
```

For a private browser cache, set `PLAYWRIGHT_BROWSERS_PATH` to the same absolute
directory before installation and all runs. Smoke mode makes one pass and
shortens the idle interval to 100 ms. Use it to check selectors and fixtures.
For a baseline, avoid competing builds and keep the power settings fixed.
The output path is overwritten on success.

The full run takes five samples of each journey per stack. It alternates which
stack goes first and opens a fresh browser context for each sample. Requests
are served from the local `dist` directory through Playwright routing. The
English galleries use a light theme, normal motion, and a 1440 × 900 viewport
at device scale 1. Vue starts with the light preference set in local storage.

## Journeys

| Key | Start | First result observed |
| --- | --- | --- |
| `palette` | Click the palette button | Visible combobox in a dialog |
| `list` | Press ArrowDown after selecting the first option | Focus, highlight or selection on the second option in Documents (React) or Files (Vue) |
| `theme` | Select Dark in Appearance, starting from Light | The root has the dark class. Timing starts at the native select change in React and the option click in Vue. |
| `menu` | Right-click the gallery context menu sample | Visible menu item |
| `stream` | Click the “Change the font” suggestion | The second response starts to display text |

For the stream only, the runner substitutes two English paragraphs in the
JavaScript response in memory. It checks the initial answer and the completed
reply against the fixture. The app still handles the 2.4 s thinking stage, the
1.4 s tool stage and 4 characters every 40 ms. Both galleries receive the same
1,024 characters including the paragraph break. No model or API is used.

## Read the JSON

`config` captures the device, browser, runtime, dates and test data. Each entry
under `stacks` identifies the source commit and the original size of all files
in `dist` in uncompressed bytes, including assets the journey never requested.
The scenario entries contain raw `runs` and per-metric summaries.

- `firstDisplayMs` runs from the captured browser event to the animation frame
  following detection of the result. This approximates a rendering opportunity.
  It cannot measure physical presentation or the end of a fade.
- `latencyMs` equals that delay except for streaming. There the clock starts at
  the first observed streaming state, excluding the scripted thinking and tool
  stages while including the wait for the first chunk.
- `responseMs` equals the first display delay except for streaming, where it
  measures from the click to detection of the complete second answer.
  `distanceFromEndPx` measures the remaining scroll distance 500 ms later.
- `frames` contains consecutive requestAnimationFrame timestamp differences in
  milliseconds from the first callback after input to 500 ms after the result
  (or stream completion). `frameMs` aggregates those intervals across runs.
  Callbacks sharing a timestamp count as one frame. `repeatedTimestamps` counts
  extra callbacks. A backwards clock or a run with no intervals fails the run.
  The values reflect scheduling cadence, including scripted waits. They do
  not measure CPU time spent drawing a frame.
- `idleTaskMsPerSecond` is the renderer main-thread task time per second,
  computed from Chromium Performance domain TaskDuration and Timestamp deltas
  during one second without input after a 400 ms settling period. Other mounted
  demos, animations and timers contribute. React and Vue group examples into
  different gallery pages. Compare the same journey and stack across revisions
  because this measurement includes the entire page.

Summaries use the median and the nearest-rank 95th percentile. For five
samples, p95 is the maximum. Keep the samples and compare under matching
conditions before attributing a change to any component.

## Set a reference and compare a candidate

Run the commands above on the reference revision. Save the limits outside the
project output directory. Calibration refuses to replace an existing file.

```bash
node scripts/bench-interactions/compare.mjs --calibrate out/budget.json "$ROOT/metrics.json" "$ROOT/profiles.json"
```

Generate and measure the candidate in a fresh directory, keeping the project
names, machine, browser, viewport and workload fixed. Point `ROOT` at that directory.

```bash
node scripts/bench-interactions/compare.mjs out/budget.json "$ROOT/metrics.json" "$ROOT/profiles.json"
```

The CLI accepts raw measurements or a JSON document with a `measurements` field.
A saved budget may likewise be under `budget`. It recomputes statistics from raw
samples, rejects smoke runs and incompatible environments, and checks that
the timings and profile probe refer to matching builds. Different revisions
between reference and candidate are expected.

## Limits

Each stack and journey has its own limits. For each timing statistic, add
the larger of the two margins below to the corresponding reference value.
These are engineering tolerances for a five-run comparison. An extra frame
at 60 Hz allows for input arriving at a different point in the refresh cycle.

| Metric | Statistics | Relative margin | Absolute margin |
| --- | --- | ---: | ---: |
| Interaction latency | median, p95 | 20% | 1000/60 ms |
| Frame interval | median, p95 | 10% | 2 ms |
| Idle renderer time | median, p95 | 25% | 3 ms/s |
| Stream from click to first text and from click to completion | median, p95 | 5% | 250 ms |
| Separate idle probe | median | 25% | 3 ms/s |

The minimal build has a zero-byte growth allowance. Report added modules,
direct runtime dependencies and files under `src` even if other files shrink.
Cap the full build and the difference `full - minimal` separately at 102% of
their reference sizes, rounded down to whole bytes. The difference measures
all optional features together, including the gallery and bundler decisions.

## Sustained activity

The separate `--profiles` probe measures Home in both profiles and the five
prepared journeys in the full profile. After one second to settle, it records
five consecutive one-second windows without input. Only this probe wraps
requestAnimationFrame, setInterval and setTimeout to count callbacks. It also
samples running document animations and measures main-thread task time.

A source active in every window appears as `IDLE` even on the reference build.
A newly continuous source, an over-budget measurement or a minimal addition
produces `FAIL` and a nonzero exit. Existing gallery spinners can be intentional.
Intermittent work, workers, native processes and GPU usage are outside the
callback detector. Check the raw windows before attributing activity to a control.
Reproduce a failure under matching load before changing an implementation.
Keep the reference fixed during diagnosis.

## Surface check

Use the full projects prepared above. For desktop runs, install Electron's binary
and the Tauri Windows build prerequisites. The debug Tauri shell embeds the
production frontend. Run one target at a time, keeping desktop windows visible.

```bash
(cd "$ROOT/react" && npm run electron:build)
(cd "$ROOT/vue" && npm run tauri:build -- --debug --no-bundle)
for target in react vue electron tauri; do
  case "$target" in react|electron) project="$ROOT/react";; *) project="$ROOT/vue";; esac
  node scripts/bench-interactions/effects.mjs "$target" "$project" out/effects || exit 1
  node scripts/bench-interactions/effects.mjs "$target" "$project" out/effects --software || exit 1
done
node scripts/bench-interactions/effect-cost.mjs out/effects/*
```

Each run saves a viewport PNG and a close-up of the first Glass stage with
effects enabled, disabled and overridden by increased contrast. Compare the
same target at the same scale. The full view includes the sidebar and the
page wash. The close-up isolates the refraction and shadow over the coloured
shapes. The opaque fallback should keep button geometry and remove the blur.
Without WebGL2 the controls use CSS and can still blur a backdrop. Software
mode requests disabled GPU acceleration in both shells and additionally
disables WebGL in headless Chromium to exercise that fallback deterministically.

In `metrics.json`, `ready` means the stage captured its backdrop for WebGL.
The sidebar moves by up to 12 CSS pixels over 60 animation frames. The table
reports p95 frame interval in ms and median renderer task time in ms/s at rest
with Glass stages visible and hidden via `display: none`. Deltas subtract the
same target's effects-off result. After settling, five one-second windows
record animation frame callbacks, stage canvas copies and running animations.
Continuous activity in any counter fails the run. The counters exclude the
scripted movement. CDP measures renderer work, not GPU or whole-process CPU
usage. A refresh-rate floor can hide additional compositing work. Inspect raw
samples before interpreting small differences or comparing different runtimes.
