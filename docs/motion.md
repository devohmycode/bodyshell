# Motion by intent

Choose the intent from the state change. For example, a tab change selects a tab. Its panel can appear
immediately, without a second entrance. A popover appearing over the page uses **enter**. A disclosure
making room in the page uses **expand** in both directions.

[motion.json](motion.json) supplies the default timings and curves for new transitions. Templates can
translate these values into local constants or resources. A generated project or an individual registry
component must work without the repository. Keep the existing public settings and the toolkit's own controls.

## Mapping

Times are milliseconds. The first timing column applies to CSS and native tweens. Use the named Glass
spring only on the part identified in its column. The last column gives the maximum reduced effect.
**Off** is `instant` (0 ms) for every row, with no delay, easing, spring, animation frame or completion event.

| Intent | CSS and timing | Glass in full motion | Native transition | Reduced |
| --- | --- | --- | --- | --- |
| `press` | `quick` 120, `settle`, pressed surface | `SPR.press` on the lens | Pressed brush or elevation | Instant |
| `select` | `standard` 200, `settle`, translate the marker | `SPR.slide` to the chosen stop | Move the indicator to the selected item | Instant |
| `expand` | `standard` 200, `settle`, clip to measured extent | Measured accordion layout, no spring | Animate the visible extent of the panel | Change layout now, fade content up to 100 |
| `enter` | `standard` 200, `rise`, fade and move into place | `SPR.dropIn` on a returning droplet | Reveal the anchored surface | Fade up to 120 |
| `exit` | `short` 150, `depart`, fade the outgoing surface | `SPR.dropOut` on a separating droplet | Dismiss the surface | Fade up to 100 |
| `confirm` | `stroke` 420, `trace`, reveal the success mark once | `SPR.draw` on the collapsing track | Draw a check mark or reveal a result label | Show the result now, fade the mark up to 100 |

### Mapping the values

- **CSS and native curves.** The four numbers in each curve are the control points of
  `cubic-bezier(x1, y1, x2, y2)`. Use a native spline where available. Otherwise use ease-out for
  `settle` and `rise`, ease-in for `depart` and ease-in-out for `trace`. Use the platform's timing
  for system-owned transitions. Avoid adding another transition to the same property. Slint's
  `Theme.fast` and `Theme.slow` match `quick` and `standard`. Avalonia can use a brush or transform
  transition. For a renderer without animation support, apply the destination directly.
- **Glass.** Each `glassSprings` pair holds angular frequency in radians per second and damping ratio,
  in that order. Feed elapsed **seconds** to the existing `step` integrator. Its return value tells
  the renderer whether another frame is needed. A spring settles at its target with zero velocity.
  The tween duration is independent of settling time. Use `step` for the critically damped `draw`
  spring. The underdamped `springEasing` formula requires a damping ratio below one.
- **Existing special cases.** The Glass dialog uses its own sampled scale curve and the accordion
  measures its neighbours. Keep these full-motion behaviours. The droplet springs apply only to the
  small moving part of a control. Neither a dialog's lifetime nor its focus depends on a droplet.
  A drag follows the pointer while captured. On release the chosen destination determines the intent.
- **Reduced.** Apply all geometry at once. Set every active spring to its destination and clear its
  velocity. If a fade is useful, use `settle` on opacity alone, once, without delay. Keep the focus
  outline, label and final state visible. A toolkit that suppresses animation entirely can skip the fade.
  Replace continuous decorative motion, including a pulsing busy icon, with a static labelled state.
- **Text.** In a terminal, update the row, marker or status line on the next redraw. Preserve the
  [agent state marks](tui-agent.md#states-and-marks) in monochrome and ASCII. A timed operation can
  still report real progress. No progress, approval or cancellation depends on a visual timer.

## Interruptions and final states

Follow the [interaction rules](interactions.md) for focus, keyboard controls and preference resolution.
Commit the logical state immediately. Track the current target by identity. When a request supersedes
another, cancel the previous animation and invalidate its callbacks before starting the replacement.
Continue from the current visual value when possible. A change to reduced motion or off during playback
settles the active transition immediately. Enabling motion again affects subsequent actions only.

| Intent | On interruption | Final position and cue without motion |
| --- | --- | --- |
| `press` | Release, pointer cancellation, lost capture, blur or disable clears the press. A cancelled gesture never activates. | Held only while the input is down. On release the control returns to its resting size and position. Keep the focus outline. |
| `select` | A later choice replaces the target. On resize, measure the chosen item again. Discard a preview on Escape. | Align with the committed item, or hide the marker if none remains. Expose the selected name and checked state. |
| `expand` | Reverse a toggle from the current extent. Recompute the open size when its content changes. Move focus out before hiding descendants. | Open at natural size with temporary clipping removed, or closed at zero extent with descendants outside the focus order. Mark the header expanded or collapsed. |
| `enter` | Closing cancels the entrance and releases the active focus scope. Discard any delayed reveal. | If still open, reach the anchor at the intended opacity and scale 1, with one active surface and its title. Otherwise finish the exit. |
| `exit` | Reopening cancels removal and any pending focus restoration. On dismissal deactivate input interception immediately. | A dismissed layer and backdrop leave no hit targets. Restore focus once. A reopened layer finishes at its entry target. |
| `confirm` | Cancelling before submission returns the handle home. After submission, stopping the effect leaves the operation untouched. Ignore stale results. | Show the actual result once. A successful stroke ends fully drawn. Failure or cancellation leaves a labelled outcome without a success mark. |

Changing transparency or losing a graphics context can replace the surface while a transition is active.
Settle on the replacement with the same target, selection and focus. Keep the user's motion preference.
When a view is hidden or destroyed, stop pending visual timers, frame requests and subscriptions.

## React and Vue preferences

Appearance saves one of three modes per project. System follows the operating system's
reduced motion preference, including changes while the page is open. Reduced limits
transitions and Off skips them. Both modes settle Glass controls and skip the theme
fade. In Vue the new palette is applied before its fade starts, so it never waits for an animation.
The document exposes the resolved
mode in `data-motion`. Standalone Glass controls can also follow the system directly.

## Control and surface feedback

The React and Vue galleries show press feedback, invalid fields, a moving tab indicator and a
copy confirmation. The copy button keeps its accessible name. A live region reports the latest
outcome, including a failed write. A slower response from an earlier request cannot replace it.

Menus, dialogs and sheets leave focus and dismissal to Base UI or Reka UI. Entry takes 200 ms
and exit takes 150 ms in full motion. In Vue an interrupted exit retains its animation name
with a zero duration so Reka can finish removing a closing layer even before its first frame.

List items use their stable values as keys. The list compares the positions of surviving rows
after a change, animates only visible rows and closes gaps without cloning a deleted option.
Try swapping two rows, hiding an unselected row and restoring it while scrolled down. The selection
stays with its item and the scroll offset stays in range.

## Compare motion in the gallery

Open Components, then Interface in React or Controls in Vue. In **Compare motion** choose
**Toggle preview**. Each bar shows the same state. The first grows and fades in 200 ms, the
second only fades in 100 ms and the last changes immediately. Activate again during playback
to reverse from the current frame. The first bar exits in 150 ms. All previews settle at once
when the application or operating system asks for less motion. The example never writes a
preference.

The component tests pause Web Animations at 50 ms, reverse them and change the system setting
in flight. The registry check inspects the files and dependencies delivered by a button alone.
For a real clock, build both full projects as described in the
[benchmark instructions](../scripts/bench-interactions/README.md), then run
`node scripts/bench-interactions/motion.mjs "$ROOT"` on an idle machine. This local Chromium
probe alternates normal playback and instant changes for twenty pairs, balancing entry and exit.
It checks final opacity and absence of running animations after 30 frame intervals. It compares
the median and p95 of input to next frame and of frame intervals to the instant runs using the
benchmark margins (20% or one 60 Hz frame for latency, 10% or 2 ms for intervals, whichever
is larger). It exits nonzero on an overrun. Run the separate profile benchmark for idle activity
and bundle sizes.

## Verification

Run `node scripts/test-motion-contract.mjs` from the repository root with Node 22.18 or later. This checks
the catalogue, its mapping table and the Glass tunings. It exercises the React and Vue spring implementations
with a simulated clock. For a control using the mapping, also test rapid reversal, loss of focus and a
preference change midway through playback. Compare the final geometry, accessible state, focus and action
count with a run starting in off mode. Check that the component stops requesting frames once settled.
