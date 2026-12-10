// The keyboard shortcuts of a player, from one list (MediaShortcuts.vue shows them): Space or K plays
// and pauses, J and L move ten seconds, the arrows a step (with Shift, a second), Home and End go to
// the ends, 0 to 9 to a tenth of the length, I and O set the loop's ends and X clears it, [ and ]
// change the speed, M and F mute and fill the screen when the player can. The same list can feed a
// command palette. Nothing here depends on Vue.
import { type MediaClock, nextRate, stepTime } from './media'

export interface MediaShortcutsLabels {
  playPause: string
  back10: string
  forward10: string
  stepBack: string
  stepForward: string
  back1: string
  forward1: string
  start: string
  end: string
  /** Goes to a share of the length, given in percent. */
  jump: (percent: number) => string
  loopStart: string
  loopEnd: string
  clearLoop: string
  slower: string
  faster: string
  mute: string
  fullscreen: string
  /** The names of keys written in words. */
  keys: {
    space: string
    shift: string
    home: string
    end: string
  }
}

/** A shortcut: its keys as shown, what it does, and the key presses it answers. */
export interface MediaShortcut {
  id: string
  /** The keys to press together. */
  keys: string[]
  /** Other keys that do the same. */
  alternate?: string[]
  label: string
  matches: (event: KeyboardEvent) => boolean
  run: () => void
  /** Runs once a press: a key held down does not run it again. */
  once?: boolean
}

/** What a player can do beyond its clock. */
export interface MediaShortcutActions {
  toggleMute?: () => void
  toggleFullscreen?: () => void
}

const bare = (event: KeyboardEvent) => !event.ctrlKey && !event.metaKey && !event.altKey
const letter = (name: string) => (event: KeyboardEvent) =>
  bare(event) && !event.shiftKey && event.key.toLowerCase() === name
const arrow = (key: string, shift: boolean) => (event: KeyboardEvent) =>
  bare(event) && event.shiftKey === shift && event.key === key
// A symbol may need Shift or AltGr (Ctrl+Alt) on some keyboards: only its character counts.
export const symbol = (key: string) => (event: KeyboardEvent) =>
  !event.metaKey && !(event.ctrlKey && !event.altKey) && event.key === key

/** The shortcuts of a player driven by `clock`; the time ones wait for the length to be known. */
export function mediaShortcuts(
  clock: MediaClock,
  labels: MediaShortcutsLabels,
  actions: MediaShortcutActions = {},
): MediaShortcut[] {
  const state = () => clock.getState()
  /** Runs a time command only once the length is known. */
  const timed = (command: (durationMs: number, timeMs: number) => void) => () => {
    const { durationMs, timeMs } = state()
    if (durationMs !== null) command(durationMs, timeMs)
  }
  const list: MediaShortcut[] = [
    {
      id: 'play-pause',
      keys: [labels.keys.space],
      alternate: ['K'],
      label: labels.playPause,
      matches: (event) => (bare(event) && event.key === ' ') || letter('k')(event),
      run: () => {
        if (state().playing) clock.pause()
        else void clock.play().catch(() => undefined)
      },
      once: true,
    },
    {
      id: 'back-10',
      keys: ['J'],
      label: labels.back10,
      matches: letter('j'),
      run: timed((_, t) => clock.seek(t - 10_000)),
    },
    {
      id: 'forward-10',
      keys: ['L'],
      label: labels.forward10,
      matches: letter('l'),
      run: timed((_, t) => clock.seek(t + 10_000)),
    },
    {
      id: 'step-back',
      keys: ['←'],
      label: labels.stepBack,
      matches: arrow('ArrowLeft', false),
      run: timed((_, t) => clock.seek(stepTime(t, state().fps, -1))),
    },
    {
      id: 'step-forward',
      keys: ['→'],
      label: labels.stepForward,
      matches: arrow('ArrowRight', false),
      run: timed((_, t) => clock.seek(stepTime(t, state().fps, 1))),
    },
    {
      id: 'back-1',
      keys: [labels.keys.shift, '←'],
      label: labels.back1,
      matches: arrow('ArrowLeft', true),
      run: timed((_, t) => clock.seek(t - 1000)),
    },
    {
      id: 'forward-1',
      keys: [labels.keys.shift, '→'],
      label: labels.forward1,
      matches: arrow('ArrowRight', true),
      run: timed((_, t) => clock.seek(t + 1000)),
    },
    {
      id: 'start',
      keys: [labels.keys.home],
      label: labels.start,
      matches: arrow('Home', false),
      run: timed(() => clock.seek(0)),
    },
    {
      id: 'end',
      keys: [labels.keys.end],
      label: labels.end,
      matches: arrow('End', false),
      run: timed((d) => clock.seek(d)),
    },
    {
      id: 'loop-start',
      keys: ['I'],
      label: labels.loopStart,
      matches: letter('i'),
      run: timed((d, t) => clock.setLoop({ startMs: t, endMs: state().loop?.endMs ?? d })),
    },
    {
      id: 'loop-end',
      keys: ['O'],
      label: labels.loopEnd,
      matches: letter('o'),
      run: timed((_, t) => clock.setLoop({ startMs: state().loop?.startMs ?? 0, endMs: t })),
    },
    { id: 'clear-loop', keys: ['X'], label: labels.clearLoop, matches: letter('x'), run: () => clock.setLoop(null) },
    {
      id: 'slower',
      keys: ['['],
      label: labels.slower,
      matches: symbol('['),
      run: () => clock.setRate(nextRate(state().rate, -1)),
    },
    {
      id: 'faster',
      keys: [']'],
      label: labels.faster,
      matches: symbol(']'),
      run: () => clock.setRate(nextRate(state().rate, 1)),
    },
  ]
  // 0 to 9 go to that many tenths of the length; a digit may need Shift on some keyboards.
  for (let digit = 0; digit <= 9; digit++) {
    list.push({
      id: `jump-${digit}`,
      keys: [String(digit)],
      label: labels.jump(digit * 10),
      matches: (event) => bare(event) && event.key === String(digit),
      run: timed((d) => clock.seek((d * digit) / 10)),
    })
  }
  if (actions.toggleMute !== undefined) {
    list.push({
      id: 'mute',
      keys: ['M'],
      label: labels.mute,
      matches: letter('m'),
      run: actions.toggleMute,
      once: true,
    })
  }
  if (actions.toggleFullscreen !== undefined) {
    list.push({
      id: 'fullscreen',
      keys: ['F'],
      label: labels.fullscreen,
      matches: letter('f'),
      run: actions.toggleFullscreen,
      once: true,
    })
  }
  return list
}

/** True when the key was typed in a dialog, which keeps it: on the window, the player is behind it. */
export function inDialog(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest('[role="dialog"], [role="alertdialog"]') !== null
}

/** True when what has the focus already gives the key a meaning, so that the shortcut stays out. */
export function ownsKey(target: EventTarget | null, key: string): boolean {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return true
  const role = target.getAttribute('role') ?? ''
  if (/^(textbox|combobox|slider|spinbutton|listbox|option|menu|menuitem\w*|tab|radio)$/.test(role)) return true
  return key === ' ' && (/^(BUTTON|A|SUMMARY)$/.test(target.tagName) || /^(button|checkbox|switch)$/.test(role))
}
