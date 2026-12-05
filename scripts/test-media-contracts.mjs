// Runs the reference tests of the code the React and Vue templates share: the media contracts (docs/media.md),
// the sizes of resizable panels, the queue of uploads, the days of calendars, the order of sortable lists and
// the store of notifications. Both copies are tested, templates/react/src/components/ui/lib and
// templates/vue/src/components/ui/shared: each follows its template's style, and they must behave alike.
// Node strips the TypeScript types itself (Node 22.18 or later).
// Usage: node scripts/test-media-contracts.mjs

import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'

// The Vue copy imports its neighbours without an extension, as its bundler allows: Node needs it.
registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context)
    } catch (error) {
      if (!specifier.startsWith('.') || /\.[a-z]+$/.test(specifier)) throw error
      return nextResolve(`${specifier}.ts`, context)
    }
  },
})

const copies = {
  react: new URL('../templates/react/src/components/ui/lib/', import.meta.url),
  vue: new URL('../templates/vue/src/components/ui/shared/', import.meta.url),
}

// Character timings as an ElevenLabs `with-timestamps` answer gives them: each character lasts 0.1 s.
function alignmentOf(characters) {
  return {
    characters,
    character_start_times_seconds: characters.map((_, index) => index * 0.1),
    character_end_times_seconds: characters.map((_, index) => index * 0.1 + 0.1),
  }
}

const job = (state) => ({
  id: 'j1',
  kind: 'video',
  provider: 'fal',
  modelId: 'veo',
  requestId: 'r1',
  snapshot: { state },
  createdAt: 0,
  updatedAt: 0,
})

// Enough of an <audio> element for the element clock: properties, events, play and pause.
class FakeMedia extends EventTarget {
  currentTime = 0
  duration = Number.NaN
  paused = true
  ended = false
  playbackRate = 1
  readyState = 0
  error = null
  currentSrc = ''
  src = ''

  play() {
    this.paused = false
    this.fire('play')
    return Promise.resolve()
  }

  pause() {
    this.paused = true
    this.fire('pause')
  }

  fire(type) {
    this.dispatchEvent(new Event(type))
  }
}

/** An element that has loaded twelve seconds of media. */
function loadedMedia() {
  const element = new FakeMedia()
  element.src = 'blob:media'
  element.readyState = 4
  element.duration = 12
  return element
}

/** A clock that notes what it is asked, three seconds into twelve seconds of sound unless told otherwise. */
function notingClock(start = {}) {
  let state = {
    status: 'ready',
    timeMs: 3000,
    durationMs: 12_000,
    playing: false,
    buffering: false,
    rate: 1,
    fps: null,
    loop: null,
    ...start,
  }
  const asked = []
  return {
    asked,
    getState: () => state,
    play() {
      asked.push(['play'])
      state = { ...state, playing: true }
      return Promise.resolve()
    },
    pause() {
      asked.push(['pause'])
      state = { ...state, playing: false }
    },
    seek: (timeMs) => asked.push(['seek', timeMs]),
    setRate(rate) {
      asked.push(['setRate', rate])
      state = { ...state, rate }
    },
    setLoop(loop) {
      asked.push(['setLoop', loop])
      state = { ...state, loop }
    },
    subscribe: () => () => {},
  }
}

// The texts a shortcut list needs: each names its own key, which is enough to tell them apart.
const shortcutTexts = {
  ...Object.fromEntries(
    ['playPause', 'back10', 'forward10', 'stepBack', 'stepForward', 'back1', 'forward1', 'start', 'end', 'loopStart',
      'loopEnd', 'clearLoop', 'slower', 'faster', 'mute', 'fullscreen'].map((name) => [name, name]),
  ),
  jump: (percent) => `jump ${percent}`,
  keys: { space: 'Space', shift: 'Shift', home: 'Home', end: 'End' },
}

/** A key press as the keyboard reports it. */
const press = (key, held = {}) => ({ key, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, repeat: false, ...held })

for (const [stack, folder] of Object.entries(copies)) {
  const media = await import(new URL('media.ts', folder))
  const jobs = await import(new URL('jobs.ts', folder))
  const clocks = await import(new URL('media-clock.ts', folder))
  const keyboard = await import(new URL('media-shortcuts.ts', folder))
  const panels = await import(new URL('panels.ts', folder))
  const uploads = await import(new URL('uploads.ts', folder))
  const dates = await import(new URL('dates.ts', folder))
  const sortable = await import(new URL('sortable.ts', folder))
  const notices = await import(new URL('notifications.ts', folder))

  describe(`${stack}: frames and timecodes`, () => {
    it('keeps the time of a frame on that frame', () => {
      for (const fps of [23.976, 24, 25, 29.97, 30, 59.94, 60]) {
        for (let frame = 0; frame < 20_000; frame += 37) {
          assert.equal(media.frameAt(media.frameStart(frame, fps), fps), frame, `frame ${frame} at ${fps} fps`)
        }
      }
    })

    it('writes timecodes with frames or milliseconds', () => {
      assert.equal(media.formatTimecode(62_500, 30), '00:01:02:15')
      assert.equal(media.formatTimecode(3_723_004, null), '01:02:03.004')
      assert.equal(media.formatTimecode(-5, 25), '00:00:00:00')
    })

    it('reads timecodes back', () => {
      assert.equal(media.parseTimecode('00:01:02:15', 30), 62_500)
      assert.equal(media.parseTimecode('1:30', null), 90_000)
      assert.equal(media.parseTimecode('90', null), 90_000)
      assert.equal(media.parseTimecode('00:00:01.234', null), 1234)
      assert.equal(media.parseTimecode(' 2:00:00 ', 24), 7_200_000)
    })

    it('refuses timecodes it cannot read', () => {
      for (const [text, fps] of [['00:61:00', null], ['00:00:00:30', 30], ['00:00:01:00', null], ['1:2:3:4:5', 30], ['ab', null], ['1::2', null], ['', null], ['00:01:02.5:03', 30]]) {
        assert.equal(media.parseTimecode(text, fps), null, `"${text}"`)
      }
    })

    it('counts 30 frames a second at 29.97 fps, both ways', () => {
      for (const frame of [0, 1, 29, 30, 1799, 1800, 107_892]) {
        const timecode = media.formatTimecode(media.frameStart(frame, 29.97), 29.97)
        assert.equal(media.frameAt(media.parseTimecode(timecode, 29.97), 29.97), frame, timecode)
      }
    })
  })

  describe(`${stack}: words from character timings`, () => {
    const words = media.wordsFromCharacters(alignmentOf([...'Hi [laughs softly] there.']))

    it('cuts words at white space and keeps a tag whole', () => {
      assert.deepEqual(words, [
        { text: 'Hi', charStart: 0, charEnd: 2, startMs: 0, endMs: 200 },
        { text: '[laughs softly]', charStart: 3, charEnd: 18, startMs: 300, endMs: 1800, tag: true },
        { text: 'there.', charStart: 19, charEnd: 25, startMs: 1900, endMs: 2500 },
      ])
    })

    it('counts offsets in UTF-16 code units', () => {
      const emoji = media.wordsFromCharacters(alignmentOf(['g', 'o', ' ', '🎬', ' ', 'n', 'o', 'w']))
      assert.deepEqual(emoji.map(({ text, charStart, charEnd }) => [text, charStart, charEnd]), [['go', 0, 2], ['🎬', 3, 5], ['now', 6, 9]])
    })

    it('starts a tag inside a word, and ends an open tag at a line break', () => {
      const texts = media.wordsFromCharacters(alignmentOf([...'wait[sighs]now [oops\nnext'])).map((word) => word.text)
      assert.deepEqual(texts, ['wait', '[sighs]', 'now', '[oops', 'next'])
    })

    it('refuses lists of different lengths', () => {
      assert.throws(() => media.wordsFromCharacters({ characters: ['a'], character_start_times_seconds: [], character_end_times_seconds: [0.1] }), RangeError)
    })

    it('finds the word heard, holds it through silences and skips tags', () => {
      for (const [time, index] of [[-1, -1], [0, 0], [150, 0], [250, 0], [900, 0], [1900, 2], [9000, 2]]) {
        assert.equal(media.wordIndexAt(words, time), index, `at ${time} ms`)
      }
      assert.equal(media.wordIndexAt([], 100), -1)
    })
  })

  describe(`${stack}: segments and fingerprints`, () => {
    const input = { text: 'Hi', voiceId: 'v', modelId: 'm', settings: { stability: 0.5, speed: 1.1 } }

    it('hashes with FNV-1a over UTF-8', () => {
      assert.equal(media.fnv1a32(''), '811c9dc5')
      assert.equal(media.fnv1a32('a'), 'e40c292c')
      assert.equal(media.fnv1a32('foobar'), 'bf9cf968')
    })

    it('builds the canonical input with sorted settings', () => {
      assert.equal(media.canonicalSpeechInput(input), ['v1', 'm', 'v', '', 'speed=1.1\u001estability=0.5', 'Hi'].join('\u001f'))
      assert.equal(media.speechFingerprint(input), media.speechFingerprint({ ...input, settings: { speed: 1.1, stability: 0.5 } }))
    })

    it('marks a segment stale when what makes its audio changes', () => {
      const segment = { ...input, id: 's1', status: 'ready', words: [], fingerprint: media.speechFingerprint(input) }
      assert.equal(media.isStale(segment), false)
      for (const change of [{ text: 'Hello' }, { voiceId: 'w' }, { modelId: 'n' }, { instructions: 'warm' }, { settings: { speed: 1.2 } }]) {
        assert.equal(media.isStale({ ...segment, ...change }), true, JSON.stringify(change))
      }
    })

    it('places segments and words on the script timeline', () => {
      const words = media.wordsFromCharacters(alignmentOf([...'Hi there']))
      const segments = [
        { ...input, id: 'a', status: 'ready', words, durationMs: 1800, gapAfterMs: 200 },
        { ...input, id: 'b', status: 'stale', words: [], durationMs: 1000 },
        { ...input, id: 'c', status: 'ready', words, durationMs: 500 },
      ]
      assert.deepEqual(media.segmentStarts(segments), [0, 2000, 3000])
      assert.deepEqual(media.locate(segments, 400), { segment: 0, word: 1, offsetMs: 400 })
      assert.deepEqual(media.locate(segments, 2500), { segment: 1, word: -1, offsetMs: 500 })
      assert.deepEqual(media.locate(segments, 3100), { segment: 2, word: 0, offsetMs: 100 })
      assert.equal(media.locate(segments, -5), null)
      assert.equal(media.locate([], 10), null)
    })
  })

  describe(`${stack}: job lifecycle`, () => {
    it('has ten states, four of them terminal', () => {
      assert.equal(jobs.JOB_STATES.length, 10)
      assert.deepEqual(jobs.JOB_STATES.filter(jobs.isTerminal), ['succeeded', 'failed', 'blocked', 'canceled'])
    })

    it('moves forward only, skipping states if need be', () => {
      assert.equal(jobs.canAdvance('queued', 'running'), true)
      assert.equal(jobs.canAdvance('submitted', 'succeeded'), true)
      assert.equal(jobs.canAdvance('running', 'queued'), false)
      assert.equal(jobs.canAdvance('succeeded', 'running'), false)
      assert.equal(jobs.canAdvance('failed', 'failed'), false)
    })

    it('applies news, ignores late news and keeps terminal states', () => {
      let current = jobs.advanceJob(job('submitted'), { state: 'queued', queuePosition: 3 }, 10)
      assert.deepEqual(current.snapshot, { state: 'queued', queuePosition: 3 })
      current = jobs.advanceJob(current, { state: 'queued', queuePosition: 1 }, 20)
      assert.equal(current.snapshot.queuePosition, 1)
      current = jobs.advanceJob(current, { state: 'running' }, 30)
      assert.equal(current.startedAt, 30)
      assert.equal('queuePosition' in current.snapshot, false)
      const running = current
      assert.equal(jobs.advanceJob(running, { state: 'queued', queuePosition: 9 }, 40), running)
      current = jobs.advanceJob(running, { state: 'succeeded', outputs: [{ url: 'https://x/v.mp4' }] }, 50)
      assert.equal(current.finishedAt, 50)
      assert.equal(current.startedAt, 30)
      assert.equal(jobs.advanceJob(current, { state: 'running' }, 60), current)
    })
  })

  describe(`${stack}: provider statuses`, () => {
    it('reads fal statuses', () => {
      assert.deepEqual(jobs.fromFalStatus({ status: 'IN_QUEUE', queue_position: 4 }), { state: 'queued', queuePosition: 4 })
      assert.deepEqual(jobs.fromFalStatus({ status: 'IN_PROGRESS', logs: [{ message: 'step 1' }] }), { state: 'running', logs: ['step 1'] })
      assert.deepEqual(jobs.fromFalStatus({ status: 'IN_PROGRESS', logs: null }), { state: 'running' })
      assert.deepEqual(jobs.fromFalStatus({ status: 'COMPLETED' }), { state: 'finalizing' })
      assert.equal(jobs.fromFalStatus({ status: 'SOMETHING_NEW' }), null)
    })

    it('tells a fal failure from a refusal, both reported as COMPLETED', () => {
      assert.deepEqual(jobs.fromFalStatus({ status: 'COMPLETED', error: 'CUDA out of memory', error_type: 'runner_error' }), {
        state: 'failed',
        error: { message: 'CUDA out of memory', code: 'runner_error' },
      })
      assert.deepEqual(jobs.fromFalStatus({ status: 'COMPLETED', error: 'Prompt refused', error_type: 'content_policy_violation' }), {
        state: 'blocked',
        error: { message: 'Prompt refused', code: 'content_policy_violation' },
        blockedReason: 'content_policy_violation',
      })
    })

    it('reads Replicate predictions', () => {
      assert.deepEqual(jobs.fromReplicatePrediction({ status: 'starting' }), { state: 'starting' })
      assert.deepEqual(jobs.fromReplicatePrediction({ status: 'processing', logs: 'a\nb\n' }), { state: 'running', logs: ['a', 'b'] })
      assert.deepEqual(jobs.fromReplicatePrediction({ status: 'succeeded', output: 'https://r/out.mp4' }), {
        state: 'finalizing',
        outputs: [{ url: 'https://r/out.mp4', mediaType: 'video/mp4' }],
      })
      assert.deepEqual(jobs.fromReplicatePrediction({ status: 'failed', error: 'NSFW content detected' }).state, 'blocked')
      assert.deepEqual(jobs.fromReplicatePrediction({ status: 'failed', error: 'Prediction timed out' }), {
        state: 'failed',
        error: { message: 'Prediction timed out' },
      })
      assert.deepEqual(jobs.fromReplicatePrediction({ status: 'canceled' }), { state: 'canceled' })
      assert.equal(jobs.fromReplicatePrediction({ status: 'paused' }), null)
    })

    it('finds the files in an output', () => {
      assert.deepEqual(jobs.outputsOf({ video: { url: 'https://f/v', content_type: 'video/mp4' }, seed: 42, note: 'not a link' }), [
        { url: 'https://f/v', mediaType: 'video/mp4' },
      ])
      assert.deepEqual(jobs.outputsOf(['https://r/1.PNG?sig=a', 'https://r/2.webp', 'https://r/data.bin']), [
        { url: 'https://r/1.PNG?sig=a', mediaType: 'image/png' },
        { url: 'https://r/2.webp', mediaType: 'image/webp' },
        { url: 'https://r/data.bin' },
      ])
      assert.deepEqual(jobs.outputsOf(null), [])
    })
  })

  describe(`${stack}: transport rules`, () => {
    it('steps by a tenth of a second without frames', () => {
      assert.equal(media.stepTime(1000, null, 1), 1100)
      assert.equal(media.stepTime(50, null, -1), 0)
    })

    it('steps from frame start to frame start', () => {
      assert.equal(media.stepTime(0, 25, 1), 40)
      assert.equal(media.stepTime(50, 25, 1), 80)
      assert.equal(media.stepTime(50, 25, -1), 40)
      assert.equal(media.stepTime(40, 25, -1), 0)
      assert.equal(media.stepTime(0, 25, -1), 0)
      assert.equal(media.stepTime(media.frameStart(10, 30), 30, -1), media.frameStart(9, 30))
    })

    it('offers six speeds and moves through them', () => {
      assert.deepEqual([...media.PLAYBACK_RATES], [0.5, 0.75, 1, 1.25, 1.5, 2])
      assert.equal(media.nextRate(1, 1), 1.25)
      assert.equal(media.nextRate(1, -1), 0.75)
      assert.equal(media.nextRate(1.1, -1), 1)
      assert.equal(media.nextRate(2, 1), 2)
      assert.equal(media.nextRate(0.5, -1), 0.5)
    })
  })

  describe(`${stack}: element clock`, () => {
    it('follows the element from no source to loaded', () => {
      const element = new FakeMedia()
      const clock = clocks.elementClock(element)
      assert.deepEqual([clock.getState().status, clock.getState().durationMs], ['empty', null])
      element.src = 'blob:media'
      element.fire('loadstart')
      assert.equal(clock.getState().status, 'loading')
      element.readyState = 1
      element.duration = 12
      element.fire('loadedmetadata')
      assert.deepEqual([clock.getState().status, clock.getState().durationMs], ['ready', 12000])
      element.duration = Number.POSITIVE_INFINITY
      element.fire('durationchange')
      assert.equal(clock.getState().durationMs, null)
      clock.dispose()
    })

    it('keeps seeks within the media, orders the loop and goes back at its end', () => {
      const element = loadedMedia()
      const clock = clocks.elementClock(element, { fps: 25 })
      clock.seek(-5)
      assert.equal(element.currentTime, 0)
      clock.seek(99_999)
      assert.equal(element.currentTime, 12)
      clock.setLoop({ startMs: 4000, endMs: 2000 })
      assert.deepEqual(clock.getState().loop, { startMs: 2000, endMs: 4000 })
      element.currentTime = 4.1
      element.fire('timeupdate')
      assert.equal(element.currentTime, 2)
      clock.setRate(1.5)
      assert.deepEqual([element.playbackRate, clock.getState().rate, clock.getState().fps], [1.5, 1.5, 25])
      clock.dispose()
    })

    it('tells its listeners of changes only, until they leave or it is disposed', async () => {
      const element = loadedMedia()
      const clock = clocks.elementClock(element)
      const seen = []
      const leave = clock.subscribe((state) => seen.push(state.playing))
      const before = clock.getState()
      element.fire('canplay')
      assert.equal(clock.getState(), before)
      await clock.play()
      assert.deepEqual(seen, [true])
      leave()
      clock.pause()
      assert.deepEqual(seen, [true])
      clock.subscribe(() => seen.push('after dispose'))
      clock.dispose()
      element.paused = false
      element.fire('play')
      assert.deepEqual(seen, [true])
    })
  })

  describe(`${stack}: keyboard shortcuts`, () => {
    /** The shortcut a key press runs, or undefined. */
    const answering = (list, key, held) => list.find((entry) => entry.matches(press(key, held)))
    /** Presses the key and tells what the clock was asked. */
    const asks = (key, held, start) => {
      const clock = notingClock(start)
      answering(keyboard.mediaShortcuts(clock, shortcutTexts), key, held)?.run()
      return clock.asked
    }

    it('plays and pauses with Space or K, once a press', () => {
      const clock = notingClock()
      const list = keyboard.mediaShortcuts(clock, shortcutTexts)
      const toggle = answering(list, ' ')
      assert.deepEqual([toggle.id, toggle.keys, toggle.alternate, toggle.once], ['play-pause', ['Space'], ['K'], true])
      assert.equal(answering(list, 'k'), toggle)
      assert.equal(answering(list, 'K'), toggle)
      toggle.run()
      toggle.run()
      assert.deepEqual(clock.asked, [['play'], ['pause']])
    })

    it('moves by ten seconds, a step, a second, to the ends and to tenths of the length', () => {
      assert.deepEqual(asks('l'), [['seek', 13_000]])
      assert.deepEqual(asks('j'), [['seek', -7000]])
      assert.deepEqual(asks('ArrowRight'), [['seek', 3100]])
      assert.deepEqual(asks('ArrowLeft', {}, { fps: 25, timeMs: 50 }), [['seek', 40]])
      assert.deepEqual(asks('ArrowRight', { shiftKey: true }), [['seek', 4000]])
      assert.deepEqual(asks('ArrowLeft', { shiftKey: true }), [['seek', 2000]])
      assert.deepEqual(asks('Home'), [['seek', 0]])
      assert.deepEqual(asks('End'), [['seek', 12_000]])
      assert.deepEqual(asks('0'), [['seek', 0]])
      assert.deepEqual(asks('5'), [['seek', 6000]])
      assert.deepEqual(asks('9'), [['seek', 10_800]])
    })

    it('leaves time alone while the length is unknown', () => {
      for (const key of ['l', 'j', 'ArrowRight', 'Home', 'End', '5', 'i', 'o']) {
        assert.deepEqual(asks(key, {}, { durationMs: null }), [], key)
      }
      assert.deepEqual(asks(' ', {}, { durationMs: null }), [['play']])
      assert.deepEqual(asks(']', {}, { durationMs: null }), [['setRate', 1.25]])
    })

    it('sets the ends of the loop, keeps the other end, and clears it', () => {
      assert.deepEqual(asks('i'), [['setLoop', { startMs: 3000, endMs: 12_000 }]])
      assert.deepEqual(asks('o'), [['setLoop', { startMs: 0, endMs: 3000 }]])
      const loop = { startMs: 1000, endMs: 8000 }
      assert.deepEqual(asks('i', {}, { loop }), [['setLoop', { startMs: 3000, endMs: 8000 }]])
      assert.deepEqual(asks('o', {}, { loop }), [['setLoop', { startMs: 1000, endMs: 3000 }]])
      assert.deepEqual(asks('x', {}, { loop }), [['setLoop', null]])
    })

    it('changes the speed one rate at a time', () => {
      assert.deepEqual(asks(']'), [['setRate', 1.25]])
      assert.deepEqual(asks('['), [['setRate', 0.75]])
      assert.deepEqual(asks(']', {}, { rate: 2 }), [['setRate', 2]])
    })

    it('answers bare keys only, but a symbol typed with Shift or AltGr', () => {
      const list = keyboard.mediaShortcuts(notingClock(), shortcutTexts)
      assert.equal(answering(list, 'l', { ctrlKey: true }), undefined)
      assert.equal(answering(list, 'k', { metaKey: true }), undefined)
      assert.equal(answering(list, 'j', { altKey: true }), undefined)
      assert.equal(answering(list, 'L', { shiftKey: true }), undefined)
      assert.equal(answering(list, '5', { shiftKey: true }).id, 'jump-5')
      assert.equal(answering(list, '[', { ctrlKey: true, altKey: true }).id, 'slower')
      assert.equal(answering(list, ']', { shiftKey: true }).id, 'faster')
      assert.equal(answering(list, '[', { ctrlKey: true }), undefined)
      assert.equal(keyboard.symbol('?')(press('?', { shiftKey: true })), true)
    })

    it('mutes and fills the screen only when the player can', () => {
      const done = []
      const bare = keyboard.mediaShortcuts(notingClock(), shortcutTexts)
      assert.equal(bare.length, 24)
      assert.deepEqual([answering(bare, 'm'), answering(bare, 'f')], [undefined, undefined])
      const full = keyboard.mediaShortcuts(notingClock(), shortcutTexts, {
        toggleMute: () => done.push('mute'),
        toggleFullscreen: () => done.push('fullscreen'),
      })
      assert.equal(full.length, 26)
      answering(full, 'm').run()
      answering(full, 'f').run()
      assert.deepEqual(done, ['mute', 'fullscreen'])
      assert.deepEqual([answering(full, 'm').once, answering(full, 'f').once], [true, true])
    })
  })

  describe(`${stack}: panel sizes`, () => {
    // A library that folds, a preview that takes the room left, and an inspector.
    const specs = [
      { id: 'library', size: 160, min: 120, max: 320, collapsible: true },
      { id: 'preview', min: 160 },
      { id: 'inspector', size: 180, min: 140, max: 280 },
    ]
    const empty = { sizes: {}, collapsed: [] }
    const total = (sizes) => sizes.reduce((sum, size) => sum + size, 0)

    it('reads a stored layout, keeping what fits the panels', () => {
      assert.deepEqual(panels.readPanelLayout('garbage', specs), empty)
      assert.deepEqual(panels.readPanelLayout(null, specs), empty)
      const stored = {
        sizes: { library: 5000, preview: 'wide', inspector: -1, ghost: 3 },
        collapsed: ['library', 'preview', 'ghost'],
      }
      assert.deepEqual(panels.readPanelLayout(stored, specs), { sizes: { library: 320 }, collapsed: ['library'] })
    })

    it('gives each panel its place: pixels, a share of the room left, or folded', () => {
      const place = (layout) => panels.panelBoxes(specs, layout).map((box) => [box.shares, box.size, box.folded])
      assert.deepEqual(place(empty), [[false, 160, false], [true, 1, false], [false, 180, false]])
      const kept = { sizes: { library: 999, preview: 2 }, collapsed: ['library', 'inspector'] }
      assert.deepEqual(place(kept), [[false, 320, true], [true, 2, false], [false, 180, false]])
    })

    it('fills the group with the last open panel when none shares', () => {
      const sized = [{ id: 'a', size: 100 }, { id: 'b', size: 100, max: 150 }, { id: 'c', size: 100, collapsible: true }]
      assert.deepEqual(panels.panelBoxes(sized, empty).map((box) => box.shares), [false, false, true])
      const boxes = panels.panelBoxes(sized, { sizes: {}, collapsed: ['c'] })
      assert.deepEqual(boxes.map((box) => [box.shares, box.folded]), [[false, false], [true, false], [false, true]])
      assert.equal(boxes[1].max, Number.POSITIVE_INFINITY)
    })

    it('moves a handle within the bounds of the panels, the nearest giving first', () => {
      assert.deepEqual(panels.movePanels(specs, [160, 400, 180], 0, 60), [220, 340, 180])
      assert.deepEqual(panels.movePanels(specs, [160, 400, 180], 0, 500), [320, 240, 180])
      assert.deepEqual(panels.movePanels(specs, [160, 400, 180], 1, 30), [160, 430, 150])
      assert.deepEqual(panels.movePanels(specs, [160, 400, 180], 1, 0), [160, 400, 180])
      const plain = [{ id: 'a', size: 200, min: 100 }, { id: 'b', size: 200, min: 100 }, { id: 'c', min: 100 }]
      const moved = panels.movePanels(plain, [200, 200, 400], 1, -250)
      assert.deepEqual(moved, [100, 100, 600])
      assert.equal(total(moved), 800)
    })

    it('folds a collapsible panel pushed under half its least size, and unfolds it pulled as far', () => {
      assert.deepEqual(panels.movePanels(specs, [160, 400, 180], 0, -50), [120, 440, 180])
      assert.deepEqual(panels.movePanels(specs, [160, 400, 180], 0, -100), [120, 440, 180])
      assert.deepEqual(panels.movePanels(specs, [160, 400, 180], 0, -101), [0, 560, 180])
      assert.deepEqual(panels.movePanels(specs, [0, 560, 180], 0, 59), [0, 560, 180])
      assert.deepEqual(panels.movePanels(specs, [0, 560, 180], 0, 60), [120, 440, 180])
      assert.deepEqual(panels.movePanels(specs, [0, 560, 180], 0, 200), [200, 360, 180])
    })

    it('neither folds nor unfolds from the arrow keys', () => {
      assert.deepEqual(panels.movePanels(specs, [160, 400, 180], 0, -500, false), [120, 440, 180])
      assert.deepEqual(panels.movePanels(specs, [0, 560, 180], 0, 200, false), [0, 560, 180])
    })

    it('keeps pixels for sized panels, shares for the others, and the size of a folded one', () => {
      assert.deepEqual(panels.layoutOf(specs, [220, 340, 180], empty), {
        sizes: { library: 220, preview: 1, inspector: 180 },
        collapsed: [],
      })
      assert.deepEqual(panels.layoutOf(specs, [0, 560, 180], { sizes: { library: 220 }, collapsed: [] }), {
        sizes: { library: 220, preview: 1, inspector: 180 },
        collapsed: ['library'],
      })
      const halves = [{ id: 'left' }, { id: 'right' }]
      assert.deepEqual(panels.layoutOf(halves, [300, 500], empty).sizes, { left: 0.75, right: 1.25 })
    })

    it('tells which panel a handle sizes, and how far it can go', () => {
      assert.deepEqual(panels.handleValues(specs, [160, 400, 180], 0), { panel: 0, now: 160, min: 0, max: 320 })
      assert.deepEqual(panels.handleValues(specs, [160, 400, 180], 1), { panel: 2, now: 180, min: 140, max: 280 })
      assert.equal(panels.handleValues(specs, [160, 200, 180], 1).max, 260)
      assert.equal(panels.moveToBound(specs, [160, 400, 180], 0, 'least'), -40)
      assert.equal(panels.moveToBound(specs, [160, 400, 180], 0, 'most'), Number.POSITIVE_INFINITY)
      assert.equal(panels.moveToBound(specs, [160, 400, 180], 1, 'least'), 40)
      assert.equal(panels.moveToBound(specs, [160, 400, 180], 1, 'most'), Number.NEGATIVE_INFINITY)
      assert.deepEqual(panels.movePanels(specs, [160, 400, 180], 1, Number.NEGATIVE_INFINITY, false), [160, 300, 280])
    })

    it('folds a collapsible panel from its handle, and brings another back to its first size', () => {
      const folded = panels.togglePanel(specs, empty, 'library')
      assert.deepEqual(folded.collapsed, ['library'])
      assert.deepEqual(panels.togglePanel(specs, folded, 'library').collapsed, [])
      const kept = { sizes: { library: 200, preview: 2, inspector: 250 }, collapsed: [] }
      assert.deepEqual(panels.togglePanel(specs, kept, 'inspector').sizes, { library: 200, preview: 2 })
      assert.deepEqual(panels.togglePanel(specs, kept, 'preview').sizes, { library: 200, inspector: 250 })
      assert.equal(panels.togglePanel(specs, kept, 'ghost'), kept)
    })
  })

  describe(`${stack}: uploads`, () => {
    const file = (name, size = 1000, type = '') => ({ name, size, type })
    /** A function to send files that waits to be told how each sending goes. */
    const pending = () => {
      const calls = []
      const send = (sent, report) => new Promise((resolve, reject) => calls.push({ file: sent, report, resolve, reject }))
      return { calls, send }
    }
    /** Lets the answers of the sendings be heard. */
    const settled = () => new Promise((resolve) => setImmediate(resolve))
    const states = (queue) => queue.getItems().map((item) => item.state)
    const facts = (queue, at) => {
      const { state, progress, error } = queue.getItems()[at]
      return [state, progress, error]
    }

    it('takes a file by its extension, its type or its family of types', () => {
      const accept = ['.PDF', 'image/*', 'text/plain']
      assert.equal(uploads.accepts(file('Scan.pdf'), accept), true)
      assert.equal(uploads.accepts(file('a.png', 1, 'image/png'), accept), true)
      assert.equal(uploads.accepts(file('a', 1, 'TEXT/PLAIN'), accept), true)
      assert.equal(uploads.accepts(file('a.exe', 1, 'application/octet-stream'), accept), false)
      assert.equal(uploads.accepts(file('pdf'), accept), false)
      assert.equal(uploads.accepts(file('anything'), []), true)
    })

    it('refuses by type first, then by size, then one too many', () => {
      const rules = { accept: ['.png'], maxSize: 100, maxFiles: 2 }
      assert.equal(uploads.refusalOf(file('a.txt', 500), rules, 5), 'type')
      assert.equal(uploads.refusalOf(file('a.png', 500), rules, 5), 'size')
      assert.equal(uploads.refusalOf(file('a.png', 100), rules, 2), 'count')
      assert.equal(uploads.refusalOf(file('a.png', 100), rules, 1), null)
      assert.equal(uploads.refusalOf(file('a.txt', 1e9), {}, 99), null)
    })

    it('writes sizes as the language does, 1,024 bytes to the kilobyte', () => {
      // French puts a no-break space before the unit.
      const plain = (written) => written.replace(/\s/g, ' ')
      assert.equal(plain(uploads.formatBytes(1, 'en')), '1 byte')
      assert.equal(plain(uploads.formatBytes(1536, 'en')), '1.5 kB')
      assert.equal(plain(uploads.formatBytes(2 * 1024 * 1024, 'en')), '2 MB')
      assert.equal(plain(uploads.formatBytes(12.4 * 1024 * 1024, 'en')), '12 MB')
      assert.equal(plain(uploads.formatBytes(12, 'fr')), '12 octets')
      assert.equal(plain(uploads.formatBytes(1536, 'fr')), '1,5 ko')
      assert.equal(plain(uploads.formatBytes(5 * 1024 ** 3, 'fr')), '5 Go')
    })

    it('keeps a refused file in the list with the reason, and sends the others a few at a time', async () => {
      const { calls, send } = pending()
      const queue = uploads.createUploads(send, { rules: { accept: ['.png'], maxSize: 2000 }, concurrent: 2 })
      let heard = 0
      queue.subscribe(() => {
        heard += 1
      })
      queue.add([file('a.png'), file('b.txt'), file('c.png', 5000), file('d.png'), file('e.png')])
      assert.deepEqual(states(queue), ['sending', 'refused', 'refused', 'sending', 'queued'])
      assert.deepEqual(
        queue.getItems().map((item) => [item.refusal, item.limit]),
        [[undefined, undefined], ['type', undefined], ['size', 2000], [undefined, undefined], [undefined, undefined]],
      )
      assert.equal(heard, 1)
      assert.deepEqual(calls.map((call) => call.file.name), ['a.png', 'd.png'])
      calls[0].report.onProgress(0.4)
      assert.equal(queue.getItems()[0].progress, 0.4)
      calls[0].report.onProgress(7)
      assert.equal(queue.getItems()[0].progress, 1)
      calls[0].resolve()
      await settled()
      assert.deepEqual(states(queue), ['done', 'refused', 'refused', 'sending', 'sending'])
      assert.deepEqual(calls.map((call) => call.file.name), ['a.png', 'd.png', 'e.png'])
    })

    it('says why a sending failed, and sends it again when asked', async () => {
      const { calls, send } = pending()
      const queue = uploads.createUploads(send)
      queue.add([file('a.png')])
      const [{ id }] = queue.getItems()
      calls[0].report.onProgress(0.5)
      calls[0].reject(new Error('The server refused the file'))
      await settled()
      assert.deepEqual(facts(queue, 0), ['failed', 0.5, 'The server refused the file'])
      queue.retry(id)
      assert.deepEqual(facts(queue, 0), ['sending', 0, undefined])
      assert.equal(calls.length, 2)
      calls[1].resolve()
      await settled()
      assert.deepEqual(facts(queue, 0), ['done', 1, undefined])
    })

    it('treats a function that throws as a failure', async () => {
      const queue = uploads.createUploads(() => {
        throw new Error('No connection')
      })
      queue.add([file('a.png')])
      await settled()
      assert.deepEqual(facts(queue, 0), ['failed', 0, 'No connection'])
    })

    it('stops a sending, and ignores what it answers afterwards', async () => {
      const { calls, send } = pending()
      const queue = uploads.createUploads(send, { concurrent: 1 })
      queue.add([file('a.png'), file('b.png')])
      const [first, second] = queue.getItems()
      queue.cancel(first.id)
      assert.equal(calls[0].report.signal.aborted, true)
      assert.deepEqual(states(queue), ['canceled', 'sending'])
      calls[0].report.onProgress(0.9)
      calls[0].resolve()
      await settled()
      assert.deepEqual(facts(queue, 0), ['canceled', 0, undefined])
      queue.cancel(second.id)
      queue.retry(first.id)
      assert.deepEqual(states(queue), ['sending', 'canceled'])
      assert.equal(calls.length, 3)
    })

    it('counts the files it holds against the most allowed', () => {
      const { send } = pending()
      const queue = uploads.createUploads(send, { rules: { maxFiles: 2 }, concurrent: 1 })
      queue.add([file('a'), file('b'), file('c')])
      assert.deepEqual(states(queue), ['sending', 'queued', 'refused'])
      assert.deepEqual([queue.getItems()[2].refusal, queue.getItems()[2].limit], ['count', 2])
      queue.remove(queue.getItems()[0].id)
      queue.add([file('d')])
      assert.deepEqual(states(queue), ['sending', 'refused', 'queued'])
    })

    it('takes finished files off the list, and tells its listeners until they leave', async () => {
      const { calls, send } = pending()
      const queue = uploads.createUploads(send, { rules: { accept: ['.png'] }, concurrent: 1 })
      const seen = []
      const leave = queue.subscribe(() => seen.push(states(queue).join(',')))
      queue.add([file('a.png'), file('b.png'), file('c.txt')])
      calls[0].resolve()
      await settled()
      assert.equal(queue.getItems(), queue.getItems())
      queue.clear()
      assert.deepEqual(states(queue), ['sending'])
      queue.clear()
      leave()
      queue.remove(queue.getItems()[0].id)
      assert.deepEqual(seen, ['sending,queued,refused', 'done,sending,refused', 'sending'])
      assert.deepEqual(states(queue), [])
    })
  })

  describe(`${stack}: days and calendars`, () => {
    // Languages put no-break and thin spaces in dates.
    const plain = (written) => written.replace(/\s/g, ' ')

    it('knows a day that exists from one that does not', () => {
      assert.equal(dates.isIsoDate('2026-12-04'), true)
      assert.equal(dates.isIsoDate('2026-02-30'), false)
      assert.equal(dates.isIsoDate('2026-2-3'), false)
      assert.equal(dates.isIsoDate(20261204), false)
      assert.equal(dates.isoDate(2026, 12, 4), '2026-12-04')
      assert.equal(dates.isoDate(2026, 1, 32), '2026-02-01')
      assert.equal(dates.today(new Date(2026, 11, 4, 23, 59)), '2026-12-04')
    })

    it('steps by days and months, across years, leap days and changes of hour', () => {
      assert.equal(dates.addDays('2026-12-31', 1), '2027-01-01')
      assert.equal(dates.addDays('2024-03-01', -1), '2024-02-29')
      assert.equal(dates.addDays('2026-03-29', 1), '2026-03-30')
      assert.equal(dates.addMonths('2026-01-31', 1), '2026-02-28')
      assert.equal(dates.addMonths('2024-01-31', 1), '2024-02-29')
      assert.equal(dates.addMonths('2026-12-15', 2), '2027-02-15')
      assert.equal(dates.addMonths('2026-03-31', -1), '2026-02-28')
      assert.equal(dates.daysBetween('2026-12-01', '2026-12-04'), 3)
      assert.equal(dates.daysBetween('2026-12-04', '2026-11-27'), -7)
    })

    it('finds the ends of a month and of a week', () => {
      assert.deepEqual([dates.startOfMonth('2026-12-04'), dates.endOfMonth('2026-12-04')], ['2026-12-01', '2026-12-31'])
      assert.equal(dates.endOfMonth('2024-02-10'), '2024-02-29')
      assert.equal(dates.weekday('2026-12-04'), 5)
      assert.deepEqual([dates.startOfWeek('2026-12-04', 1), dates.endOfWeek('2026-12-04', 1)], ['2026-11-30', '2026-12-06'])
      assert.deepEqual([dates.startOfWeek('2026-12-04', 0), dates.endOfWeek('2026-12-04', 0)], ['2026-11-29', '2026-12-05'])
      assert.equal(dates.startOfWeek('2026-11-30', 1), '2026-11-30')
      assert.equal(dates.sameMonth('2026-12-01', '2026-12-31'), true)
      assert.equal(dates.sameMonth('2026-12-01', '2027-12-01'), false)
    })

    it('starts the week on Monday in French and on Sunday in American English', () => {
      assert.equal(dates.firstDayOfWeek('fr'), 1)
      assert.equal(dates.firstDayOfWeek('fr-FR'), 1)
      assert.equal(dates.firstDayOfWeek('en-US'), 0)
      assert.equal(dates.firstDayOfWeek('en-GB'), 1)
      assert.equal(dates.firstDayOfWeek('ar-EG'), 6)
    })

    it('shows a month as six whole weeks', () => {
      const weeks = dates.monthGrid('2026-12-04', 1)
      assert.equal(weeks.length, 6)
      assert.ok(weeks.every((week) => week.length === 7))
      assert.deepEqual(weeks[0], ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06'])
      assert.equal(weeks[5][6], '2027-01-10')
      assert.equal(dates.monthGrid('2026-02-01', 0)[0][0], '2026-02-01')
    })

    it('moves the day of a calendar with its keys', () => {
      assert.equal(dates.dayMoveOf('ArrowLeft'), 'previousDay')
      assert.equal(dates.dayMoveOf('PageDown'), 'nextMonth')
      assert.equal(dates.dayMoveOf('PageDown', true), 'nextYear')
      assert.equal(dates.dayMoveOf('a'), undefined)
      const move = (how) => dates.moveDay('2026-12-04', how, 1)
      assert.deepEqual(
        ['previousDay', 'nextDay', 'previousWeek', 'nextWeek'].map(move),
        ['2026-12-03', '2026-12-05', '2026-11-27', '2026-12-11'],
      )
      assert.deepEqual(['weekStart', 'weekEnd'].map(move), ['2026-11-30', '2026-12-06'])
      assert.deepEqual(
        ['previousMonth', 'nextMonth', 'previousYear', 'nextYear'].map(move),
        ['2026-11-04', '2027-01-04', '2025-12-04', '2027-12-04'],
      )
    })

    it('keeps a day within its limits, and orders a range', () => {
      assert.equal(dates.clampDate('2026-12-04', '2026-12-10'), '2026-12-10')
      assert.equal(dates.clampDate('2026-12-04', undefined, '2026-11-30'), '2026-11-30')
      assert.equal(dates.clampDate('2026-12-04', '2026-12-01', '2026-12-31'), '2026-12-04')
      assert.deepEqual(dates.orderedRange('2026-12-18', '2026-12-09'), { start: '2026-12-09', end: '2026-12-18' })
      assert.equal(dates.inRange('2026-12-09', { start: '2026-12-09', end: '2026-12-18' }), true)
      assert.equal(dates.inRange('2026-12-19', { start: '2026-12-09', end: '2026-12-18' }), false)
    })

    it('counts the usual ranges from a day', () => {
      const range = (preset, firstDay = 1) => {
        const { start, end } = dates.presetRange(preset, '2026-12-04', firstDay)
        return `${start}..${end}`
      }
      assert.equal(range('today'), '2026-12-04..2026-12-04')
      assert.equal(range('yesterday'), '2026-12-03..2026-12-03')
      assert.equal(range('last7Days'), '2026-11-28..2026-12-04')
      assert.equal(range('last30Days'), '2026-11-05..2026-12-04')
      assert.equal(range('thisWeek'), '2026-11-30..2026-12-06')
      assert.equal(range('thisWeek', 0), '2026-11-29..2026-12-05')
      assert.equal(range('thisMonth'), '2026-12-01..2026-12-31')
      assert.equal(range('lastMonth'), '2026-11-01..2026-11-30')
      assert.equal(range('thisYear'), '2026-01-01..2026-12-31')
    })

    it('writes days, ranges, months and week days as the language does', () => {
      assert.equal(plain(dates.formatDate('2026-12-04', 'fr')), '4 déc. 2026')
      assert.equal(plain(dates.formatDate('2026-12-04', 'en-US')), 'Dec 4, 2026')
      assert.equal(plain(dates.formatDate('2026-12-04', 'fr', { dateStyle: 'full' })), 'vendredi 4 décembre 2026')
      assert.equal(dates.monthLabel('2026-12-04', 'fr'), 'Décembre 2026')
      assert.equal(dates.monthLabel('2026-12-04', 'en'), 'December 2026')
      assert.deepEqual(dates.weekdayNames('fr', 1), ['lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.', 'dim.'])
      assert.equal(dates.weekdayNames('en-US', 0, 'long')[0], 'Sunday')
      assert.equal(plain(dates.formatDateRange({ start: '2026-11-28', end: '2026-12-04' }, 'fr')), '28 nov. – 4 déc. 2026')
      assert.equal(plain(dates.formatDateRange({ start: '2026-12-04', end: '2026-12-04' }, 'fr')), '4 déc. 2026')
    })
  })

  describe(`${stack}: sortable lists and boards`, () => {
    const board = [
      { id: 'todo', items: ['a', 'b', 'c'] },
      { id: 'doing', items: ['d'] },
      { id: 'done', items: [] },
    ]
    const shape = (columns) => columns.map((column) => `${column.id}:${column.items.join('')}`).join(' ')

    it('finds where an item is', () => {
      assert.deepEqual(sortable.placeOf(board, 'c'), { column: 'todo', index: 2 })
      assert.deepEqual(sortable.placeOf(board, 'd'), { column: 'doing', index: 0 })
      assert.equal(sortable.placeOf(board, 'z'), null)
    })

    it('moves an item within its column and to another', () => {
      assert.equal(shape(sortable.moveItem(board, 'a', { column: 'todo', index: 2 })), 'todo:bca doing:d done:')
      assert.equal(shape(sortable.moveItem(board, 'c', { column: 'todo', index: 0 })), 'todo:cab doing:d done:')
      assert.equal(shape(sortable.moveItem(board, 'b', { column: 'doing', index: 0 })), 'todo:ac doing:bd done:')
      assert.equal(shape(sortable.moveItem(board, 'b', { column: 'done', index: 9 })), 'todo:ac doing:d done:b')
      assert.equal(shape(board), 'todo:abc doing:d done:')
    })

    it('gives the same board back when nothing moves', () => {
      assert.equal(sortable.moveItem(board, 'b', { column: 'todo', index: 1 }), board)
      assert.equal(sortable.moveItem(board, 'a', { column: 'todo', index: -3 }), board)
      assert.equal(sortable.moveItem(board, 'z', { column: 'todo', index: 0 }), board)
      assert.equal(sortable.moveItem(board, 'a', { column: 'nowhere', index: 0 }), board)
    })

    it('reads the keys that move a lifted item', () => {
      assert.deepEqual(
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'a'].map((key) => sortable.sortMoveOf(key)),
        ['up', 'down', 'left', 'right', 'first', 'last', undefined],
      )
    })

    it('leads a move to its place, stopping at the ends', () => {
      const middle = { column: 'todo', index: 1 }
      const to = (move, place = middle) => {
        const next = sortable.placeAfter(board, place, move)
        return `${next.column}${next.index}`
      }
      assert.deepEqual(['up', 'down', 'first', 'last'].map((move) => to(move)), ['todo0', 'todo2', 'todo0', 'todo2'])
      assert.equal(to('up', { column: 'todo', index: 0 }), 'todo0')
      assert.equal(to('down', { column: 'todo', index: 2 }), 'todo2')
      assert.equal(to('right'), 'doing1')
      assert.equal(to('right', { column: 'todo', index: 2 }), 'doing1')
      assert.equal(to('right', { column: 'doing', index: 0 }), 'done0')
      assert.equal(to('right', { column: 'done', index: 0 }), 'done0')
      assert.equal(to('left'), 'todo1')
      assert.equal(to('left', { column: 'doing', index: 0 }), 'todo0')
    })

    it('walks an item down a list and across a board, key by key', () => {
      let now = board
      for (const move of ['down', 'right', 'right', 'left', 'up']) {
        now = sortable.moveItem(now, 'a', sortable.placeAfter(now, sortable.placeOf(now, 'a'), move))
      }
      assert.equal(shape(now), 'todo:bc doing:ad done:')
    })

    it('puts items in the order of their ids', () => {
      const items = [{ id: 'a', n: 1 }, { id: 'b', n: 2 }, { id: 'c', n: 3 }]
      const ordered = sortable.inOrder(items, ['c', 'a', 'ghost', 'b'], (item) => item.id)
      assert.deepEqual(ordered.map((item) => item.n), [3, 1, 2])
    })
  })

  describe(`${stack}: notifications`, () => {
    // Local times, so that the days do not depend on the time zone of the machine.
    const at = (day, hour, minute = 0) => new Date(2026, 11, day, hour, minute).getTime()
    const plain = (written) => written.replace(/\s/g, ' ')
    const titles = (store) => store.getItems().map((item) => `${item.read ? '' : '*'}${item.title}`)

    it('counts the unread ones, and writes the count as a badge', () => {
      const items = [{ read: false }, { read: true }, { read: false }]
      assert.equal(notices.unreadCount(items), 2)
      assert.deepEqual([0, 5, 99, 100, 2500].map(notices.badgeText), ['', '5', '99', '99+', '99+'])
    })

    it('groups them by day, the newest day and notification first', () => {
      const item = (id, time) => ({ id, title: id, tone: 'info', at: time, read: false })
      const groups = notices.groupByDay([item('a', at(2, 9)), item('b', at(4, 8)), item('c', at(4, 16)), item('d', at(3, 23, 59))])
      assert.deepEqual(groups.map((group) => [group.day, group.items.map((entry) => entry.id).join('')]), [
        ['2026-12-04', 'cb'],
        ['2026-12-03', 'd'],
        ['2026-12-02', 'a'],
      ])
      assert.equal(notices.dayOf(at(4, 0, 0)), '2026-12-04')
      assert.deepEqual(notices.groupByDay([]), [])
    })

    it('heads a day with today, yesterday, or its date as the language writes it', () => {
      const now = '2026-12-04'
      assert.deepEqual(
        ['2026-12-04', '2026-12-03', '2026-12-02', '2025-12-02'].map((day) => plain(notices.dayHeading(day, now, 'fr'))),
        ['Aujourd’hui', 'Hier', 'Mercredi 2 décembre', '2 décembre 2025'],
      )
      assert.deepEqual(
        ['2026-12-04', '2026-12-03', '2026-12-02', '2025-12-02'].map((day) => plain(notices.dayHeading(day, now, 'en-US'))),
        ['Today', 'Yesterday', 'Wednesday, December 2', 'December 2, 2025'],
      )
    })

    it('writes the time a notification came as the language does', () => {
      assert.equal(plain(notices.notificationTime(at(4, 9, 5), 'fr')), '09:05')
      assert.equal(plain(notices.notificationTime(at(4, 21, 5), 'en-US')), '9:05 PM')
    })

    it('starts newest first, and gives what it leaves out', () => {
      const store = notices.createNotificationStore({
        now: () => at(4, 12),
        initial: [
          { title: 'Older', at: at(3, 9), read: true },
          { title: 'Now' },
          { title: 'Also now', body: 'Same time, listed later', actions: [{ id: 'open', label: 'Open' }] },
        ],
      })
      assert.deepEqual(titles(store), ['*Also now', '*Now', 'Older'])
      const [first] = store.getItems()
      assert.deepEqual([first.tone, first.at, first.body, first.actions.length], ['info', at(4, 12), 'Same time, listed later', 1])
      assert.equal('body' in store.getItems()[1], false)
    })

    it('adds a notification first, and shows it as a toast only when asked', () => {
      const shown = []
      const store = notices.createNotificationStore({ now: () => at(4, 12), toast: (item) => shown.push(item.title) })
      const quiet = store.add({ title: 'Quiet' })
      const loud = store.add({ title: 'Loud', tone: 'danger' }, { toast: true })
      assert.notEqual(quiet, loud)
      assert.deepEqual(titles(store), ['*Loud', '*Quiet'])
      assert.deepEqual(shown, ['Loud'])
      store.add({ id: quiet, title: 'Quiet, again' })
      assert.deepEqual(titles(store), ['*Quiet, again', '*Loud'])
    })

    it('marks read and unread, all at once, and removes', () => {
      const store = notices.createNotificationStore({ initial: [{ title: 'A', at: 2 }, { title: 'B', at: 1 }] })
      const [a, b] = store.getItems()
      store.markRead(a.id)
      assert.deepEqual(titles(store), ['A', '*B'])
      store.markRead(a.id, false)
      assert.deepEqual(titles(store), ['*A', '*B'])
      store.markAllRead()
      assert.equal(notices.unreadCount(store.getItems()), 0)
      store.remove(b.id)
      assert.deepEqual(titles(store), ['A'])
      store.clear()
      assert.deepEqual(store.getItems(), [])
    })

    it('tells its listeners of changes only, until they leave', () => {
      const store = notices.createNotificationStore({ initial: [{ title: 'A', read: true }] })
      let heard = 0
      const leave = store.subscribe(() => {
        heard += 1
      })
      const before = store.getItems()
      store.markAllRead()
      store.markRead(before[0].id)
      store.remove('ghost')
      assert.equal(store.getItems(), before)
      assert.equal(heard, 0)
      store.add({ title: 'B' })
      store.markAllRead()
      assert.equal(heard, 2)
      leave()
      store.clear()
      assert.equal(heard, 2)
    })
  })
}
