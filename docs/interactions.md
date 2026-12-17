# Interaction rules across templates

These rules describe how to implement and test an interaction wherever a template offers it. A profile keeps
its own modules. A menu, a keyboard command and an agent view can all invoke the same action. They must agree
on its target, availability, result and way back.

Use the [windowed controls](gui-components.md), [terminal shell](tui-shell.md), [terminal agent](tui-agent.md)
and [media controls](media.md) for the individual keys and roles. A text equivalent below is also the fallback
for a window without the relevant graphics capability. Examples use English. Translate the words in the app.

Use the [component styles](component-styles.md) for role names and units, the [motion catalogue](motion.md)
for timing and interruption, the [surface effects](surface-effects.md) for materials and fallbacks,
the [command catalogue](commands.md) for shared actions and the
[agent event stream](agent-events.md) to reproduce an interrupted run offline.

## Focus and keys

1. Keep focus, selection and the action target separate. Moving focus to a menu preserves the selection that
   opened it. Resolve targets by stable ID and check them again on activation. If the selection changed or the
   module disappeared, cancel the stale action and explain why. An unavailable action cannot run by shortcut.
2. Leave platform shortcuts to the host. While an input method is composing, let it handle text, arrows, Enter
   and Escape first. Then give the innermost open surface exclusive access to its keys. Inside that scope the
   focused control handles the key first, then its container, then the active page and finally the app. A modal
   surface blocks everything behind it. Consume each action once. Ignore key repeat for toggles and submissions.
3. Keep typing, editing and clipboard keys in the field. A shortcut that cannot be distinguished on the device
   needs a reachable alternative such as an Actions button or a terminal action list. Show the effective keys
   beside actions or in help. Reject conflicting bindings in the same scope. A toolbar shortcut must never
   steal Space from a button or a key already handled by a timeline.
4. On entry, record the opener and scroll position. Put focus on the first useful control, or the safe choice
   in a confirmation. Keep Tab and Shift+Tab inside a modal. Escape dismisses one layer at a time. Return to
   the opener if still usable, otherwise the next surviving item, then the previous one, then the owning
   container or page heading. After navigation, focus the destination. Keep the focus indicator in view.
5. In a terminal, preserve the shell's Ctrl+C exit. In a composer, letters, digits and `?` are text.
   The agent's Escape stops an active answer or cancels an approval only after any nested surface has closed.
   Outside the composer, follow the shell and agent key tables. Never require a mouse or a modifier the terminal
   cannot report.

## Changing language and appearance

Resolve each preference separately. A temporary fallback leaves the saved choice intact. Apply a supported live
change to all open surfaces, including menus and popups. If a toolkit has no change event, re-read the system
value when the app regains focus or resumes, or on the next launch for a terminal with a fixed environment.

| Input | Resolution | What survives a change |
| --- | --- | --- |
| Language | Explicit English or French wins. In System mode use French for a French locale and English otherwise. Follow the template's documented initial setting. | Recompute labels, accessible names, help, status, errors, number formats and search keywords. Keep user text, code, paths, command IDs, history and the current request unchanged. |
| Theme | Use the selected palette or resolve System again from the current host setting. Apply high contrast or forced colours last. | Preserve selection, draft, caret, focus, scroll anchor and open layers. Use theme roles for text, outlines and backgrounds. |
| Motion | Follow the system in automatic mode. Honour an explicit reduction or stop. Keep the template's documented override for an explicit full-motion choice where the host permits it. If animation is unavailable, settle immediately. | A reduced transition removes travel, springs and repeating decoration. A short fade is optional. Off means no transition. The final state is identical. |
| Transparency | Use an opaque surface when effects are off, contrast requires it, the system asks for reduced transparency or the material is unavailable. Use the same fallback on rendering failure. | Retain geometry, foreground contrast, boundaries and hit targets. Skip blur, grain, refraction and their rendering work. Opaque surfaces can still move if motion is enabled. |

After a language change, keep the same active result if it still matches the query. Otherwise highlight the
first available match or show the empty state, without executing anything. If a toolkit must rebuild a view,
restore focus by ID. Expose changed state through the toolkit's accessibility API where available. In text
mode update the status line or the affected row. Announce a transition once, even when both its label and
its appearance change.

## Outcomes by interaction

Read each row from left to right. Full rendering can add the indicated effect to the stable cues in the last
two columns. Opaque rendering retains the same controls. In monochrome use shapes, labels and positions.
Text examples include ASCII equivalents. Use the same accessible name and state across all renderings.

| Interaction | Keyboard path and exit | Full rendering | Opaque rendering | Text or monochrome result |
| --- | --- | --- | --- | --- |
| Button, link or copy action | Tab to it, Enter to activate, Space on buttons. Tab away. | Press feedback and focus ring | Outline and pressed edge | Focus marker, action label and result such as `Copied` |
| Unavailable or read-only control | Skip disabled stops or explain them in composite navigation. Tab away. Keep read-only text selectable. | Muted style and reason | Static label and reason | `Unavailable` with reason or `Read only` |
| Field or composer | Type, edit and Tab away. Enter submits only where defined. After failed validation, return to the invalid field. | Focus ring and inline feedback | Label, border and hint or error | Field name, value and `Error` with correction |
| Checkbox, switch or radio | Space toggles. Arrows choose a radio. Tab leaves the group. | Moving indicator | Fixed mark at the chosen position | `[ ]`, `[x]`, `[-]`, `Off`, `On`, `( )` or `(*)` |
| Slider, drag or reorder | Use arrows and range keys or Move actions. Escape cancels a preview. Tab leaves a committed value. | Thumb or insertion guide | Fixed tick or insertion line | Value with units or item and new position |
| Select, combobox or tabs | Arrows move. Enter commits a pending choice. Escape closes the list without committing. Tab exits tabs. | Sliding highlight | Underline or check mark | Current value, selected tab and panel name |
| List, table or file selection | Arrows move, Enter opens, activate a header to sort. Tab leaves. | Highlight and scroll into view | Outline focus separately from selection | `>` for focus, `[x]` for selection, count and sort direction |
| Disclosure, sidebar or page | Enter or Space toggles. Tab continues. Back returns to the previous view. | Slide or resize | Static heading and visible contents | `>` collapsed, `v` expanded, current page name |
| Tooltip or hover preview | Focus to reveal, Escape to hide, Tab to leave. Interactive content uses a popover. | Floating hint | Bordered hint by the trigger | Inline help for the focused control |
| Dropdown, context menu or submenu | Use the menu button, Menu key or Shift+F10 where supported. Arrows navigate, Enter chooses, Escape returns one level. | Anchored surface and highlighted item | Bordered surface with a marked item | Action list with target, shortcuts, checked and unavailable states |
| Command palette | Open from a reachable control or shortcut. Type, use arrows, Enter to run or Escape to cancel. | Search overlay | Solid search panel | Query, result count and current command or `No matches` |
| Dialog, sheet or confirmation | Tab between actions, Enter on the intended choice. Escape cancels. | Layer and backdrop | Bordered panel with inactive background | Title, affected item, safe choice and explicit action |
| Theme, language or effects preview | Change the setting by keyboard. For staged edits offer Apply and Cancel. Escape discards a pending preview. | Live preview | Solid sample with resolved values | Setting name, effective choice and any fallback reason |
| Progress, spinner or queue | Keep focus. Tab to Cancel if supported, otherwise continue navigating. | Meter or spinner | Static bar or busy label | `Working` for unknown totals, otherwise count or percentage, then outcome |
| Toast, alert, badge or empty view | Keep focus. Reach actions by Tab or in the owning view after dismissal. | Icon and timed notice | Bordered message or count | Named severity, result or empty reason and available action |
| Streaming reply or activity | Scroll to pause following. End or a latest-message control resumes. Use Stop to interrupt. | Growing response and activity indicator | Stable reading position and status | Speaker, stage, more-below mark and final status |
| Tool, approval or change review | Expand with Enter. Choose explicitly, Escape cancels. Return to the composer or originating control. | Diff highlights and decision panel | Signed lines, labelled risk and decision | Target, `+2 -1`, risk and decision. Keep denial, cancellation and expiry distinct. |
| Branch, checkpoint or retry | Choose by arrows or Tab, inspect with Enter, confirm a change separately. Escape leaves the original intact. | Branch path and comparison | Named headings and selected marker | Active branch, checkpoint and outcome. Preserve the previous branch. |

For work in progress, distinguish waiting, running, done, failed and cancelled. Use the
[agent marks](tui-agent.md#states-and-marks) with their words, including in ASCII mode. Show unknown usage
as unknown. Preserve the final outcome after an animation, a tooltip or a notification disappears.

## Shared browser scenarios

The React, Vue, Solid and Angular galleries exercise keyboard focus through repeated dialog and
menu dismissal. An adapter in each template's `tests/components/gallery.ts` supplies the locators.
The optional `command` adapter checks that pressing Enter once yields one action receipt.
The `approval` adapter checks that an applied result belongs to an approved call and disappears
when the scope changes. Only generated projects that include these examples run those scenarios.

Run `npm run test:components` in a generated full project. From the repository root, run
`node scripts/check-component-tests.mjs` to compare the shared files, then
`node --test scripts/test-interaction-checks.mjs` with Node.js 22.18 or later to exercise
the checks with lost focus, missing or duplicate commands and inconsistent approvals.

## Interruption and verification

Commit the logical state independently of the animation timer. When the target changes, cancel obsolete work,
release the old backdrop and ignore late callbacks. Resolve focus once against the last valid target.
Stop decorative loops when hidden, idle or disabled. Keep task progress and streamed content moving forward
even when all visual effects are disabled.

Exercise each applicable row from a fresh page using only the keyboard. Repeat with an opaque background,
with motion reduced and off, then with both restrictions together. Compare the selected ID, accessible state,
visible result, action count and return focus. In a terminal, repeat with `NO_COLOR` and ASCII at 80 × 24 and
120 × 40. Use the toolkit's tests where possible and record any manual checks separately.

| Boundary case | Observable result |
| --- | --- |
| Open a submenu in a modal and press Escape repeatedly. | Each press closes one layer. The last restores focus. No background action runs. |
| Start composing text, press Enter to accept a candidate, then hold a toggle shortcut. | The candidate is inserted without submitting. The toggle changes once. |
| Delete the opener or change the selection while a menu is open. | A stale command cannot run. Focus lands on a surviving target. |
| Switch English to French and back with a filter, a draft and a selected result. | The draft and query survive. Help and results use the new language. No action runs. |
| Disable animation during opening, close and reopen, then remove transparency. | One surface remains, with one active focus scope, readable text and no stranded overlay. |
| Read an earlier message during a reply, then cancel an approval and receive a late result. | The reading position stays put until follow resumes. The cancelled operation stays closed. |
