// Runs the reference tests of the code the React and Vue templates share: the media contracts (docs/media.md),
// the sizes of resizable panels, the queue of uploads, the days of calendars, the order of sortable lists,
// the store of notifications, the edits of a timeline, the generation queue with its provider adapters, and
// the settings and the reference slots of a generation request.
// Both copies are tested, templates/react/src/components/ui/lib and templates/vue/src/components/ui/shared: each
// follows its template's style, and they must behave alike.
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
  const timeline = await import(new URL('timeline.ts', folder))
  const queue = await import(new URL('job-queue.ts', folder))
  const adapters = await import(new URL('provider-adapters.ts', folder))
  const generation = await import(new URL('generation.ts', folder))
  const references = await import(new URL('references.ts', folder))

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

  describe(`${stack}: timeline edits`, () => {
    const project = () => ({
      tracks: [
        { id: 'v1', label: 'Video', kind: 'video' },
        { id: 'a1', label: 'Voice', kind: 'audio' },
        { id: 'a2', label: 'Music', kind: 'audio' },
      ],
      clips: [
        { id: 'intro', trackId: 'v1', label: 'Intro', startMs: 0, durationMs: 2000 },
        { id: 'shot', trackId: 'v1', label: 'Shot', startMs: 3000, durationMs: 4000, sourceStartMs: 1000, sourceDurationMs: 10_000 },
        { id: 'voice', trackId: 'a1', label: 'Voice', startMs: 500, durationMs: 3000 },
        { id: 'song', trackId: 'a2', label: 'Song', startMs: 0, durationMs: 8000, sourceDurationMs: 8000 },
      ],
    })
    const place = (edit, id) => {
      assert.equal(edit.ok, true, `refused: ${edit.reason}`)
      const clip = edit.project.clips.find((candidate) => candidate.id === id)
      return [clip.trackId, clip.startMs, clip.durationMs]
    }
    const locked = (id) => {
      const start = project()
      return { ...start, tracks: start.tracks.map((track) => (track.id === id ? { ...track, locked: true } : track)) }
    }

    it('moves clips in time and across tracks, within the timeline', () => {
      const start = project()
      const moved = timeline.moveClips(start, ['voice'], 1000)
      assert.deepEqual(place(moved, 'voice'), ['a1', 1500, 3000])
      assert.deepEqual(moved.selection, ['voice'])
      assert.deepEqual(place(timeline.moveClips(start, ['voice'], -2000), 'voice'), ['a1', 0, 3000])
      assert.deepEqual(place(timeline.moveClips(start, ['voice'], 7000, -1), 'voice'), ['v1', 7500, 3000])
      const both = timeline.moveClips(start, ['intro', 'voice'], 1000)
      assert.deepEqual([place(both, 'intro'), place(both, 'voice')], [['v1', 1000, 2000], ['a1', 1500, 3000]])
      assert.equal(timeline.moveClips(start, ['intro'], -500).project, start)
    })

    it('refuses a move onto another clip, onto or from a locked track, or of nothing', () => {
      const start = project()
      assert.deepEqual(timeline.moveClips(start, ['voice'], 0, 5), { ok: false, reason: 'overlap', clipId: 'song' })
      assert.deepEqual(timeline.moveClips(start, ['voice'], 4000, -1), { ok: false, reason: 'overlap', clipId: 'shot' })
      assert.deepEqual(timeline.moveClips(locked('a2'), ['voice'], 0, 1), { ok: false, reason: 'locked', clipId: 'voice' })
      assert.deepEqual(timeline.moveClips(locked('a1'), ['voice'], 100), { ok: false, reason: 'locked', clipId: 'voice' })
      assert.deepEqual(timeline.moveClips(start, ['ghost'], 100), { ok: false, reason: 'missing' })
    })

    it('trims an edge up to the clips beside, the source and the shortest clip', () => {
      const start = project()
      assert.deepEqual(place(timeline.trimClip(start, 'voice', 'end', 5000), 'voice'), ['a1', 500, 4500])
      assert.deepEqual(place(timeline.trimClip(start, 'intro', 'end', 9000), 'intro'), ['v1', 0, 3000])
      const opened = timeline.trimClip(start, 'shot', 'start', 0)
      assert.deepEqual(place(opened, 'shot'), ['v1', 2000, 5000])
      assert.equal(opened.project.clips.find((clip) => clip.id === 'shot').sourceStartMs, 0)
      assert.deepEqual(place(timeline.trimClip(start, 'shot', 'end', 20_000), 'shot'), ['v1', 3000, 9000])
      const short = timeline.trimClip(start, 'shot', 'start', 6950)
      assert.deepEqual(place(short, 'shot'), ['v1', 6900, 100])
      assert.equal(short.project.clips.find((clip) => clip.id === 'shot').sourceStartMs, 4900)
      assert.equal(timeline.trimClip(start, 'song', 'end', 9000).project, start)
      assert.deepEqual(timeline.trimClip(locked('a1'), 'voice', 'end', 5000), { ok: false, reason: 'locked', clipId: 'voice' })
    })

    it('splits the clips under a time, keeps their sources and selects the second halves', () => {
      const start = project()
      const cut = timeline.splitClips(start, 1000)
      assert.deepEqual(cut.selection, ['intro-2', 'voice-2', 'song-2'])
      assert.deepEqual([place(cut, 'voice'), place(cut, 'voice-2')], [['a1', 500, 500], ['a1', 1000, 2500]])
      assert.equal(cut.project.clips.find((clip) => clip.id === 'song-2').sourceStartMs, 1000)
      assert.equal('sourceStartMs' in cut.project.clips.find((clip) => clip.id === 'intro-2'), false)
      assert.deepEqual(timeline.splitClips(start, 1000, ['voice']).selection, ['voice-2'])
      assert.equal(timeline.splitClips(start, 4000, ['shot']).project.clips.find((clip) => clip.id === 'shot-2').sourceStartMs, 2000)
      assert.deepEqual(timeline.splitClips(locked('a2'), 1000).selection, ['intro-2', 'voice-2'])
      assert.deepEqual(timeline.splitClips(locked('a2'), 1000, ['song']), { ok: false, reason: 'locked', clipId: 'song' })
      assert.deepEqual(timeline.splitClips(start, 50), { ok: false, reason: 'missing' })
    })

    it('removes, inserts, copies and pastes', () => {
      const start = project()
      const removed = timeline.removeClips(start, ['intro', 'ghost'])
      assert.deepEqual([removed.project.clips.length, removed.selection], [3, []])
      assert.deepEqual(timeline.removeClips(start, ['ghost']), { ok: false, reason: 'missing' })
      const logo = { id: 'intro', trackId: 'v1', label: 'Logo', startMs: 7000, durationMs: 1000 }
      assert.deepEqual(timeline.insertClips(start, [logo]).selection, ['intro-2'])
      assert.deepEqual(timeline.insertClips(start, [{ ...logo, startMs: 6000 }]), { ok: false, reason: 'overlap', clipId: 'shot' })
      const board = timeline.copyClips(start, ['shot', 'voice'])
      assert.deepEqual(board.clips.map(({ clip, row }) => [clip.id, clip.startMs, row]), [['shot', 2500, 0], ['voice', 0, 1]])
      const pasted = timeline.pasteClips(start, board, 8000, 'v1')
      assert.deepEqual(pasted.selection, ['shot-2', 'voice-2'])
      assert.deepEqual([place(pasted, 'shot-2'), place(pasted, 'voice-2')], [['v1', 10_500, 4000], ['a1', 8000, 3000]])
      const low = timeline.pasteClips(start, board, 8000, 'a2')
      assert.deepEqual([place(low, 'shot-2'), place(low, 'voice-2')], [['a1', 10_500, 4000], ['a2', 8000, 3000]])
      assert.equal(timeline.pasteClips(start, board, 0, 'v1').reason, 'overlap')
      assert.equal(timeline.copyClips(start, ['ghost']), null)
    })

    it('mutes, solos and locks tracks', () => {
      const start = project()
      assert.equal(timeline.isAudible(start, 'a1'), true)
      const solo = timeline.setTrack(start, 'a2', { solo: true }).project
      assert.deepEqual([timeline.isAudible(solo, 'a1'), timeline.isAudible(solo, 'a2')], [false, true])
      assert.equal(timeline.isAudible(timeline.setTrack(solo, 'a2', { muted: true }).project, 'a2'), false)
      assert.equal(timeline.setTrack(start, 'a1', { locked: undefined }).project, start)
      assert.equal(timeline.isLocked(timeline.setTrack(start, 'a1', { locked: true }).project, 'a1'), true)
      assert.deepEqual(timeline.setTrack(start, 'ghost', { muted: true }), { ok: false, reason: 'missing' })
    })

    it('leads the keys from clip to clip', () => {
      const start = project()
      const beside = (id, step) => timeline.clipBeside(start, id, step)
      assert.deepEqual(
        [beside('intro', 'next'), beside('shot', 'previous'), beside('intro', 'previous'), beside('shot', 'first')],
        ['shot', 'intro', null, 'intro'],
      )
      assert.deepEqual([beside('shot', 'down'), beside('song', 'up'), beside('song', 'down'), beside('voice', 'up')], ['voice', 'voice', null, 'intro'])
      const gap = { ...start, tracks: [start.tracks[0], { id: 'empty', label: 'Empty' }, ...start.tracks.slice(1)] }
      assert.equal(timeline.clipBeside(gap, 'voice', 'up'), 'intro')
    })

    it('snaps to the edges of the other clips and the times given', () => {
      const points = timeline.snapPoints(project(), new Set(['voice']), [4200])
      assert.deepEqual(points, [0, 2000, 3000, 4200, 7000, 8000])
      assert.deepEqual(timeline.snapShift(points, [2100, 4100], 150), { shiftMs: -100, atMs: 2000 })
      assert.deepEqual(timeline.snapShift(points, [4150], 150), { shiftMs: 50, atMs: 4200 })
      assert.equal(timeline.snapShift(points, [5000], 150), null)
    })

    it('zooms around a point and spaces the ruler', () => {
      assert.deepEqual([timeline.clampScale(1), timeline.clampScale(5000)], [timeline.MIN_SCALE, timeline.MAX_SCALE])
      assert.deepEqual([timeline.zoomBy(100, 1), timeline.zoomBy(100, -1)], [125, 80])
      assert.deepEqual([timeline.scrollForZoom(0, 200, 100, 200), timeline.scrollForZoom(500, 100, 100, 50)], [200, 200])
      assert.deepEqual([timeline.fitScale(10_000, 1000), timeline.fitScale(0, 1000)], [100, 100])
      assert.deepEqual(timeline.rulerStep(100), { majorMs: 1000, minorMs: 200 })
      assert.deepEqual(timeline.rulerStep(2000), { majorMs: 50, minorMs: 10 })
      assert.deepEqual(timeline.rulerStep(2), { majorMs: 60_000, minorMs: 10_000 })
      const ticks = timeline.rulerTicks(900, 2000, { majorMs: 1000, minorMs: 200 })
      assert.deepEqual(ticks.map((tick) => `${tick.timeMs}${tick.major ? '!' : ''}`), ['1000!', '1200', '1400', '1600', '1800', '2000!'])
      assert.deepEqual(
        [timeline.rulerLabel(65_000, 1000), timeline.rulerLabel(1500, 500), timeline.rulerLabel(3_725_000, 60_000), timeline.rulerLabel(1230, 50)],
        ['1:05', '0:01.5', '1:02:05', '0:01.23'],
      )
      assert.deepEqual([timeline.edgeScroll(10, 0, 500), timeline.edgeScroll(250, 0, 500), timeline.edgeScroll(520, 0, 500)], [-16, 0, 20])
    })

    it('shows a proposal as ghosts, and accepts it under the rules of every edit', () => {
      const start = project()
      const shot = start.clips[1]
      const proposal = {
        id: 'p1',
        label: 'Tighten',
        clips: [{ ...shot, startMs: 2000 }, { id: 'logo', trackId: 'v1', label: 'Logo', startMs: 7000, durationMs: 1000 }],
        removed: ['voice', 'ghost'],
      }
      assert.deepEqual(timeline.ghostsOf(start, proposal).map((ghost) => [ghost.clip.id, ghost.change]), [['shot', 'changed'], ['logo', 'added'], ['voice', 'removed']])
      const accepted = timeline.applyProposal(start, proposal)
      assert.deepEqual(accepted.selection, ['shot', 'logo'])
      assert.deepEqual(accepted.project.clips.map((clip) => `${clip.id}@${clip.startMs}`), ['intro@0', 'shot@2000', 'song@0', 'logo@7000'])
      assert.deepEqual(timeline.applyProposal(locked('v1'), proposal), { ok: false, reason: 'locked', clipId: 'shot' })
      assert.deepEqual(timeline.applyProposal(start, { ...proposal, clips: [{ ...shot, startMs: 1000 }] }), { ok: false, reason: 'overlap', clipId: 'intro' })
      assert.deepEqual(timeline.applyProposal(start, { id: 'p2', label: 'Nothing' }), { ok: false, reason: 'missing' })
    })

    it('keeps a history to undo and redo, with labels, and tells its listeners', () => {
      const start = project()
      const store = timeline.createTimelineStore(start)
      let heard = 0
      const leave = store.subscribe(() => {
        heard += 1
      })
      store.apply(timeline.moveClips(start, ['voice'], 1000), 'Move')
      assert.deepEqual([store.getState().undoLabel, store.getState().redoLabel, store.getState().selection], ['Move', null, ['voice']])
      const refused = store.apply(timeline.moveClips(store.getState().project, ['voice'], 0, 1), 'Move')
      assert.equal(refused.reason, 'overlap')
      store.apply({ ok: true, project: store.getState().project }, 'Nothing')
      assert.equal(heard, 1)
      assert.equal(store.undo(), 'Move')
      assert.equal(store.getState().project, start)
      assert.deepEqual([store.getState().undoLabel, store.getState().redoLabel], [null, 'Move'])
      assert.equal(store.redo(), 'Move')
      assert.equal(store.redo(), null)
      store.apply(timeline.splitClips(store.getState().project, 2000), 'Split')
      assert.deepEqual(store.getState().selection, ['voice-2', 'song-2'])
      store.undo()
      assert.deepEqual(store.getState().selection, [])
      store.apply(timeline.removeClips(store.getState().project, ['intro']), 'Remove')
      assert.equal(store.getState().redoLabel, null)
      store.select(['shot'])
      store.select(['shot'])
      assert.equal(heard, 7)
      leave()
      store.load(start)
      assert.deepEqual([store.getState().undoLabel, store.getState().selection, heard], [null, [], 7])
    })

    it('forgets the oldest edits past its limit', () => {
      const start = project()
      const store = timeline.createTimelineStore(start, 2)
      for (const delta of [100, 200, 300]) store.apply(timeline.moveClips(store.getState().project, ['voice'], delta), `Move ${delta}`)
      assert.deepEqual([store.undo(), store.undo(), store.undo()], ['Move 300', 'Move 200', null])
      assert.equal(store.getState().project.clips.find((clip) => clip.id === 'voice').startMs, 600)
    })
  })

  describe(`${stack}: generation queue`, () => {
    // A clock and timers that move only when a test says so; promises settle between timers.
    const settle = async () => {
      for (let round = 0; round < 4; round++) await new Promise((resolve) => setImmediate(resolve))
    }
    const fakeTime = () => {
      let time = 1_000_000
      const tasks = []
      return {
        now: () => time,
        schedule(run, ms) {
          const task = { at: time + ms, run, done: false }
          tasks.push(task)
          return () => {
            task.done = true
          }
        },
        async advance(ms) {
          const end = time + ms
          for (;;) {
            const next = tasks.filter((task) => !task.done && task.at <= end).sort((a, b) => a.at - b.at)[0]
            if (next === undefined) break
            time = Math.max(time, next.at)
            next.done = true
            next.run()
            await settle()
          }
          time = end
          await settle()
        },
      }
    }
    const memory = () => {
      const items = new Map()
      return { getItem: (key) => items.get(key) ?? null, setItem: (key, value) => items.set(key, value), items }
    }
    let ids = 0
    const setup = (extra = {}) => {
      const time = fakeTime()
      const offline = adapters.offlineAdapter({ now: time.now })
      const made = queue.createJobQueue({
        adapters: [offline],
        now: time.now,
        schedule: time.schedule,
        pollMs: 500,
        newId: () => `j${(ids += 1)}`,
        ...extra,
        ...(extra.adapters === undefined ? {} : { adapters: extra.adapters(offline, time) }),
      })
      return { time, offline, queue: made }
    }
    const stateOf = (made, id) => made.getJobs().find((job) => job.id === id)?.snapshot.state
    const image = { kind: 'image', modelId: 'offline-image', prompt: 'A lighthouse', params: { aspect_ratio: '16:9' } }

    it('takes an offline job through every state of a success, with progress, logs and a file', async () => {
      const { time, queue: made } = setup()
      const seen = []
      made.subscribe(() => {
        const state = made.getJobs()[0]?.snapshot.state
        if (state !== seen[seen.length - 1]) seen.push(state)
      })
      const id = made.submit(image, 'offline')
      await settle()
      await time.advance(3000)
      const running = made.getJobs()[0]
      assert.equal(running.snapshot.state, 'running')
      assert.ok(running.snapshot.progress > 0 && running.snapshot.progress < 1)
      assert.ok(running.snapshot.logs.includes('Worker starting'))
      assert.equal(running.startedAt !== undefined, true)
      await time.advance(5000)
      const done = made.getJobs()[0]
      assert.deepEqual(seen, ['draft', 'submitted', 'queued', 'starting', 'running', 'finalizing', 'succeeded'])
      assert.equal(done.id, id)
      assert.equal(done.snapshot.outputs[0].mediaType, 'image/svg+xml')
      assert.ok(done.finishedAt > done.startedAt)
      assert.deepEqual([done.cost, done.expectedMs], [{ amount: 1, unit: 'credits' }, 5000])
    })

    it('ends offline jobs failed, blocked or canceled, the last at the provider too', async () => {
      const { time, offline, queue: made } = setup()
      const failed = made.submit({ ...image, params: { outcome: 'failed' } }, 'offline')
      const blocked = made.submit({ ...image, params: { outcome: 'blocked' } }, 'offline')
      const canceled = made.submit(image, 'offline')
      await settle()
      await time.advance(3000)
      const requestId = made.getJobs().find((job) => job.id === canceled).requestId
      await made.cancel(canceled)
      await time.advance(5000)
      assert.deepEqual([stateOf(made, failed), stateOf(made, blocked), stateOf(made, canceled)], ['failed', 'blocked', 'canceled'])
      const refused = made.getJobs().find((job) => job.id === blocked).snapshot
      assert.deepEqual([refused.blockedReason, refused.error.code], ['content_policy', 'content_policy'])
      assert.equal(made.getJobs().find((job) => job.id === failed).snapshot.error.code, 'offline_failure')
      assert.equal((await offline.status(requestId)).state, 'canceled')
    })

    it('keeps drafts until they are sent, and retries a failed or canceled job as a new one', async () => {
      const { time, queue: made } = setup()
      const draft = made.create(image, 'offline')
      await time.advance(2000)
      assert.equal(stateOf(made, draft), 'draft')
      made.send(draft)
      await settle()
      assert.equal(stateOf(made, draft), 'queued')
      const failed = made.submit({ ...image, params: { outcome: 'failed' } }, 'offline')
      const blocked = made.submit({ ...image, params: { outcome: 'blocked' } }, 'offline')
      await settle()
      await time.advance(5000)
      const again = made.retry(failed)
      assert.equal(made.retry(blocked), null)
      assert.equal(made.retry(draft), null)
      const copy = made.getJobs().find((job) => job.id === again)
      assert.deepEqual([copy.retryOf, copy.request, made.getJobs()[0].id], [failed, made.getJobs().find((job) => job.id === failed).request, again])
      made.remove(again)
      assert.notEqual(made.getJobs().find((job) => job.id === again), undefined)
      made.remove(failed)
      assert.equal(made.getJobs().find((job) => job.id === failed), undefined)
    })

    it('finds its jobs again after a reload, and asks where they stand', async () => {
      const storage = memory()
      const first = setup({ storage, key: 'jobs' })
      const id = first.queue.submit(image, 'offline')
      await settle()
      await first.time.advance(3000)
      first.queue.dispose()
      assert.equal(JSON.parse(storage.items.get('jobs'))[0].snapshot.state, 'running')
      // A new page: a new queue and a new adapter, on the same clock.
      const time = first.time
      const offline = adapters.offlineAdapter({ now: time.now })
      const second = queue.createJobQueue({ adapters: [offline], storage, key: 'jobs', now: time.now, schedule: time.schedule, pollMs: 500 })
      assert.equal(stateOf(second, id), 'running')
      second.resume()
      await time.advance(6000)
      assert.equal(stateOf(second, id), 'succeeded')
    })

    it('fails a job the page left before its provider answered, and reads nothing from a bad storage', async () => {
      const storage = memory()
      storage.setItem('jobs', JSON.stringify([{ id: 'lost', kind: 'image', provider: 'offline', modelId: 'm', snapshot: { state: 'submitted' }, createdAt: 1, updatedAt: 1 }, { nope: true }]))
      const { queue: made } = setup({ storage, key: 'jobs' })
      assert.equal(made.getJobs().length, 1)
      made.resume()
      assert.deepEqual(made.getJobs()[0].snapshot.error.code, queue.INTERRUPTED)
      storage.setItem('broken', '{')
      assert.deepEqual(queue.readJobs(storage, 'broken'), [])
    })

    it('cancels at the provider a job canceled while it was being sent', async () => {
      const calls = []
      let answer
      const slow = {
        id: 'slow',
        submit: () => new Promise((resolve) => {
          answer = resolve
        }),
        status: async () => ({ state: 'running' }),
        cancel: async (requestId) => {
          calls.push(requestId)
        },
      }
      const { queue: made } = setup({ adapters: () => [slow] })
      const id = made.submit(image, 'slow')
      await made.cancel(id)
      answer({ requestId: 'r9', snapshot: { state: 'queued' } })
      await settle()
      assert.deepEqual([stateOf(made, id), calls, made.getJobs()[0].requestId], ['canceled', ['r9'], 'r9'])
    })

    it('fails a job without an adapter, maps a refused request, and asks again a provider out of reach', async () => {
      let polls = 0
      const flaky = {
        id: 'flaky',
        submit: async () => ({ requestId: 'f1', snapshot: { state: 'queued' } }),
        status: async () => {
          polls += 1
          if (polls === 1) throw new Error('offline')
          return { state: 'running' }
        },
        cancel: async () => undefined,
      }
      const refusing = {
        id: 'refusing',
        submit: async () => {
          throw Object.assign(new Error('Flagged by the safety checker'), { code: 'content_policy_violation' })
        },
        status: async () => ({ state: 'running' }),
        cancel: async () => undefined,
      }
      const { time, queue: made } = setup({ adapters: () => [flaky, refusing] })
      const missing = made.submit(image, 'nobody')
      const refused = made.submit(image, 'refusing')
      const followed = made.submit(image, 'flaky')
      await settle()
      await time.advance(500)
      assert.equal(stateOf(made, followed), 'queued')
      await time.advance(1000)
      assert.deepEqual([stateOf(made, missing), stateOf(made, refused), stateOf(made, followed), polls], ['failed', 'blocked', 'running', 2])
    })

    it('keeps the newest ended jobs only', async () => {
      const { time, queue: made } = setup({ keep: 2 })
      for (let index = 0; index < 3; index++) made.submit({ ...image, params: { outcome: 'failed' } }, 'offline')
      const active = made.submit(image, 'offline')
      await settle()
      await time.advance(4500)
      assert.deepEqual(made.getJobs().map((job) => job.snapshot.state), ['running', 'failed', 'failed'])
      assert.equal(made.getJobs()[0].id, active)
    })

    it('tells the elapsed time, the progress and the shape of a job', () => {
      const job = { id: 'x', kind: 'video', provider: 'p', modelId: 'm', snapshot: { state: 'running' }, createdAt: 0, updatedAt: 0, startedAt: 1000, expectedMs: 10_000 }
      assert.equal(queue.elapsedMs(job, 6000), 5000)
      assert.equal(queue.jobProgress(job, 6000), 0.5)
      assert.equal(queue.jobProgress(job, 60_000), 0.95)
      assert.equal(queue.jobProgress({ ...job, snapshot: { state: 'running', progress: 0.3 } }, 6000), 0.3)
      assert.equal(queue.jobProgress({ ...job, snapshot: { state: 'queued' } }, 6000), null)
      assert.equal(queue.elapsedMs({ ...job, finishedAt: 4000 }, 60_000), 3000)
      assert.deepEqual([queue.formatDuration(65_400), queue.formatDuration(3_725_000), queue.formatDuration(-5)], ['1:05', '1:02:05', '0:00'])
      assert.equal(queue.jobAspect(job), 16 / 9)
      assert.equal(queue.jobAspect({ ...job, request: { kind: 'video', modelId: 'm', params: { aspect_ratio: '9:16' } } }), 9 / 16)
      assert.equal(queue.jobAspect({ ...job, kind: 'image', request: { kind: 'image', modelId: 'm', params: { aspectRatio: 'wide' } } }), 1)
    })
  })

  describe(`${stack}: provider adapters`, () => {
    const settle = async () => {
      for (let round = 0; round < 4; round++) await new Promise((resolve) => setImmediate(resolve))
    }
    // A fetch that answers from a table of `METHOD url` and records the calls.
    const fakeFetch = (routes) => {
      const calls = []
      const fetcher = async (url, init = {}) => {
        const method = init.method ?? 'GET'
        calls.push({ method, url, headers: init.headers, body: init.body === undefined ? undefined : JSON.parse(init.body) })
        const route = routes[`${method} ${url}`]
        if (route === undefined) return new Response('not found', { status: 404 })
        const { status = 200, body = {}, headers = {} } = typeof route === 'function' ? route() : route
        return new Response(JSON.stringify(body), { status, headers })
      }
      return { fetcher, calls }
    }

    it('fal: submits to the queue, follows the request by its own path, fetches the result and cancels', async () => {
      const base = 'https://queue.fal.run'
      let status = { status: 'IN_PROGRESS', logs: [{ message: 'step 1' }] }
      const { fetcher, calls } = fakeFetch({
        [`POST ${base}/fal-ai/flux/dev`]: { body: { request_id: 'r1', status_url: `${base}/fal-ai/flux/requests/r1/status`, queue_position: 3 } },
        [`GET ${base}/fal-ai/flux/requests/r1/status?logs=1`]: () => ({ body: status }),
        [`GET ${base}/fal-ai/flux/requests/r1`]: { body: { images: [{ url: 'https://v3.fal.media/a.png', content_type: 'image/png' }] } },
        [`PUT ${base}/fal-ai/flux/requests/r1/cancel`]: { body: { status: 'CANCELLATION_REQUESTED' }, status: 202 },
      })
      const fal = adapters.falAdapter({ key: 'k', fetch: fetcher, keep: async (output) => ({ ...output, url: `kept:${output.url}` }) })
      const sent = await fal.submit({ kind: 'image', modelId: 'fal-ai/flux/dev', prompt: 'A fox', params: { image_size: 'square' } })
      assert.deepEqual(sent, { requestId: 'fal-ai/flux/requests/r1', snapshot: { state: 'queued', queuePosition: 3 } })
      assert.deepEqual([calls[0].headers.Authorization, calls[0].body], ['Key k', { image_size: 'square', prompt: 'A fox' }])
      assert.deepEqual(await fal.status(sent.requestId), { state: 'running', logs: ['step 1'] })
      status = { status: 'COMPLETED', logs: [] }
      assert.deepEqual(await fal.status(sent.requestId), { state: 'succeeded', outputs: [{ url: 'kept:https://v3.fal.media/a.png', mediaType: 'image/png' }], logs: [] })
      status = { status: 'COMPLETED', error: 'Flagged', error_type: 'content_policy_violation' }
      assert.equal((await fal.status(sent.requestId)).state, 'blocked')
      status = { status: 'SOMETHING_NEW' }
      assert.equal((await fal.status(sent.requestId)).state, 'submitted')
      await fal.cancel(sent.requestId)
      assert.equal(calls[calls.length - 1].method, 'PUT')
    })

    it('fal: builds the path from the app when the answer has no status URL, and throws the kind of a refusal', async () => {
      const base = 'https://queue.fal.run'
      const { fetcher } = fakeFetch({
        [`POST ${base}/fal-ai/flux/schnell`]: { body: { request_id: 'r2' } },
        [`POST ${base}/fal-ai/veo3`]: { status: 422, body: { detail: [{ msg: 'Unsafe prompt', type: 'content_policy_violation' }] } },
      })
      const fal = adapters.falAdapter({ key: 'k', fetch: fetcher })
      assert.equal((await fal.submit({ kind: 'image', modelId: 'fal-ai/flux/schnell' })).requestId, 'fal-ai/flux/requests/r2')
      await assert.rejects(fal.submit({ kind: 'video', modelId: 'fal-ai/veo3' }), (error) => error.code === 'content_policy_violation' && error.message === 'Unsafe prompt')
    })

    it('Replicate: runs a model or a version, reads its output and cancels', async () => {
      const base = 'https://api.replicate.com/v1'
      let prediction = { id: 'p1', status: 'processing', logs: 'a\nb\n' }
      const { fetcher, calls } = fakeFetch({
        [`POST ${base}/models/black-forest-labs/flux-schnell/predictions`]: { status: 201, body: { id: 'p1', status: 'starting' } },
        [`POST ${base}/predictions`]: { status: 201, body: { id: 'p2', status: 'starting' } },
        [`GET ${base}/predictions/p1`]: () => ({ body: prediction }),
        [`POST ${base}/predictions/p1/cancel`]: { body: { id: 'p1', status: 'canceled' } },
      })
      const replicate = adapters.replicateAdapter({ token: 't', fetch: fetcher })
      const sent = await replicate.submit({ kind: 'image', modelId: 'black-forest-labs/flux-schnell', prompt: 'A fox' })
      assert.deepEqual(sent, { requestId: 'p1', snapshot: { state: 'starting' } })
      assert.deepEqual([calls[0].headers.Authorization, calls[0].body], ['Bearer t', { input: { prompt: 'A fox' } }])
      await replicate.submit({ kind: 'image', modelId: 'owner/model:abc', prompt: 'A fox' })
      assert.deepEqual(calls[1].body, { version: 'abc', input: { prompt: 'A fox' } })
      assert.deepEqual(await replicate.status('p1'), { state: 'running', logs: ['a', 'b'] })
      prediction = { id: 'p1', status: 'succeeded', output: ['https://replicate.delivery/x.webp'] }
      assert.deepEqual(await replicate.status('p1'), { state: 'succeeded', outputs: [{ url: 'https://replicate.delivery/x.webp', mediaType: 'image/webp' }] })
      prediction = { id: 'p1', status: 'succeeded', output: null }
      assert.equal((await replicate.status('p1')).error.code, 'no_output')
      await replicate.cancel('p1')
      assert.equal(calls[calls.length - 1].url, `${base}/predictions/p1/cancel`)
    })

    it('ElevenLabs: speaks with timestamps, has the audio kept, then succeeds', async () => {
      const base = 'https://api.elevenlabs.io'
      const alignment = { characters: ['H', 'i'], character_start_times_seconds: [0, 0.1], character_end_times_seconds: [0.1, 0.2] }
      const { fetcher, calls } = fakeFetch({
        [`POST ${base}/v1/text-to-speech/v1d/with-timestamps?output_format=mp3_44100_128`]: { body: { audio_base64: btoa('ID3'), alignment }, headers: { 'request-id': 'el1' } },
      })
      const stored = []
      const eleven = adapters.elevenLabsAdapter({
        key: 'x',
        fetch: fetcher,
        store: async (speech) => {
          stored.push(speech)
          return { url: '/audio/el1.mp3', mediaType: speech.mediaType }
        },
      })
      const sent = await eleven.submit({ kind: 'speech', modelId: 'eleven_multilingual_v2', prompt: 'Hi', params: { voiceId: 'v1d', language_code: 'en' } })
      assert.deepEqual(sent, { requestId: 'el1', snapshot: { state: 'finalizing' } })
      assert.deepEqual([calls[0].headers['xi-api-key'], calls[0].body], ['x', { language_code: 'en', text: 'Hi', model_id: 'eleven_multilingual_v2' }])
      await settle()
      assert.deepEqual([[...stored[0].audio], stored[0].alignment, stored[0].mediaType], [[73, 68, 51], alignment, 'audio/mpeg'])
      assert.deepEqual(await eleven.status('el1'), { state: 'succeeded', outputs: [{ url: '/audio/el1.mp3', mediaType: 'audio/mpeg' }] })
      assert.equal((await eleven.status('gone')).error.code, 'lost')
      await assert.rejects(eleven.submit({ kind: 'speech', modelId: 'm', prompt: 'Hi' }), (error) => error.code === 'no_voice')
    })

    it('passes calls from the page to the adapters where the keys are, and refuses the bad ones', async () => {
      let time = 0
      const offline = adapters.offlineAdapter({ now: () => time })
      // The call crosses as JSON, as it would to a server or a desktop shell.
      const bridge = adapters.bridgeAdapter('offline', (call) => adapters.answerAdapterCall([offline], JSON.parse(JSON.stringify(call))))
      const sent = await bridge.submit({ kind: 'speech', modelId: 'offline-voice', prompt: 'Hello' })
      assert.equal(sent.snapshot.state, 'queued')
      time = 8000
      const done = await bridge.status(sent.requestId)
      assert.deepEqual([done.state, done.outputs[0].mediaType], ['succeeded', 'audio/wav'])
      await bridge.cancel(sent.requestId)
      assert.equal((await offline.status(sent.requestId)).state, 'canceled')
      await assert.rejects(adapters.answerAdapterCall([offline], { provider: 'fal', op: 'status', requestId: 'r' }), (error) => error.code === 'no_adapter')
      await assert.rejects(adapters.answerAdapterCall([offline], { provider: 'offline', op: 'submit' }), (error) => error.code === 'bad_call')
      await assert.rejects(adapters.answerAdapterCall([offline], 'nothing'), (error) => error.code === 'bad_call')
    })
  })

  describe(`${stack}: generation settings`, () => {
    const veo = {
      id: 'veo',
      label: 'Veo',
      provider: 'google',
      adapter: 'fal',
      modes: ['text-to-video', 'image-to-video'],
      aspectRatios: ['16:9', '9:16'],
      resolutions: ['720p', '1080p'],
      durations: [4, 6, 8],
      seed: true,
      frameRates: [24],
      camera: true,
      maxPromptLength: 20,
      pricing: { amount: 12, unit: 'credits', per: 'second', resolutionFactors: { '1080p': 2 } },
    }
    const flux = {
      id: 'flux',
      label: 'Flux',
      provider: 'bfl',
      adapter: 'replicate',
      modes: ['text-to-image', 'image-to-image'],
      aspectRatios: ['1:1', '16:9', '3:4'],
      maxCount: 4,
      seed: true,
      styles: true,
      pricing: { amount: 1, unit: 'credits', per: 'output' },
    }
    const voice = { id: 'voice', label: 'Voice', provider: 'elevenlabs', adapter: 'elevenlabs', modes: ['text-to-speech'], status: 'deprecated' }
    const old = { id: 'old', label: 'Old', provider: 'x', adapter: 'x', modes: ['text-to-video'], status: 'unavailable' }
    const pro = { id: 'pro', label: 'Pro', provider: 'x', adapter: 'x', modes: ['text-to-video'], status: 'paid' }
    const catalog = [old, veo, flux, voice, pro]

    it('knows what each model takes, and the values it takes', () => {
      assert.deepEqual(generation.untaken(veo), ['count', 'styles'])
      assert.deepEqual(generation.untaken(voice), generation.SETTING_KEYS)
      assert.deepEqual([generation.takesValue(veo, 'duration', 8), generation.takesValue(veo, 'duration', 5)], [true, false])
      assert.deepEqual([generation.takesValue(flux, 'count', 4), generation.takesValue(flux, 'count', 5), generation.takesValue(veo, 'count', 1)], [true, false, false])
      assert.deepEqual([generation.isChoosable(voice), generation.isChoosable(old), generation.isChoosable(pro)], [true, false, false])
      assert.deepEqual(generation.modesOf(catalog), ['text-to-image', 'image-to-image', 'text-to-video', 'image-to-video', 'text-to-speech'])
      assert.deepEqual(generation.modelsFor(catalog, 'text-to-video').map((model) => model.id), ['old', 'veo', 'pro'])
      assert.deepEqual([generation.resolutionLines('4k'), generation.resolutionLines('1080p'), generation.resolutionLines('any')], [2160, 1080, 0])
      assert.deepEqual([generation.longest(veo), generation.longest(flux), generation.highest(veo), generation.highest(flux)], [8, null, '1080p', null])
    })

    it('starts from the first values a model takes', () => {
      const start = generation.defaultSettings(veo)
      assert.deepEqual(
        [start.modelId, start.mode, start.aspectRatio, start.resolution, start.duration, start.count, start.seed, start.fps, start.camera, start.styles],
        ['veo', 'text-to-video', '16:9', '720p', 4, 1, null, 24, null, []],
      )
      assert.equal(generation.defaultSettings(flux).mode, 'text-to-image')
    })

    it('brings settings to another model, and keeps the ones it does not take for the way back', () => {
      const onVeo = { ...generation.defaultSettings(veo), aspectRatio: '9:16', resolution: '1080p', duration: 8, count: 3, camera: { move: 'orbit', intensity: 0.5 } }
      const toFlux = generation.fitSettings(onVeo, flux)
      assert.deepEqual(toFlux.changed, ['model', 'mode', 'aspectRatio'])
      assert.deepEqual([toFlux.settings.mode, toFlux.settings.aspectRatio, toFlux.settings.duration, toFlux.settings.count, toFlux.settings.camera], ['text-to-image', '16:9', 8, 3, onVeo.camera])
      const back = generation.fitSettings(toFlux.settings, veo)
      assert.deepEqual([back.changed, back.settings.duration, back.settings.resolution], [['model', 'mode'], 8, '1080p'])
      assert.equal(generation.fitSettings(onVeo, veo).settings, onVeo)
      const far = generation.fitSettings({ ...onVeo, resolution: '4k', duration: 15, fps: 60 }, veo)
      assert.deepEqual([far.settings.resolution, far.settings.duration, far.settings.fps, far.changed], ['1080p', 8, 24, ['resolution', 'duration', 'fps']])
      assert.equal(generation.fitSettings({ ...toFlux.settings, count: 9 }, flux).settings.count, 4)
    })

    it('changes mode with the first model that can be chosen for it', () => {
      const onFlux = generation.defaultSettings(flux)
      const video = generation.chooseMode(onFlux, catalog, 'text-to-video')
      assert.deepEqual([video.modelId, video.mode, video.aspectRatio], ['veo', 'text-to-video', '16:9'])
      assert.equal(generation.chooseMode(onFlux, catalog, 'image-to-image').modelId, 'flux')
      assert.equal(generation.chooseMode(onFlux, [flux], 'text-to-speech'), onFlux)
    })

    it('prices a request by output or by second, with the settings the model takes', () => {
      const onVeo = { ...generation.defaultSettings(veo), duration: 8, count: 3 }
      assert.deepEqual(generation.estimateCost(veo, onVeo), { amount: 96, unit: 'credits', rate: 12, per: 'second', seconds: 8, count: 1 })
      assert.equal(generation.estimateCost(veo, { ...onVeo, resolution: '1080p' }).amount, 192)
      assert.deepEqual(generation.estimateCost(flux, { ...generation.defaultSettings(flux), count: 3 }), { amount: 3, unit: 'credits', rate: 1, per: 'output', seconds: null, count: 3 })
      assert.equal(generation.estimateCost(voice, generation.defaultSettings(voice)), null)
    })

    it('says why Generate is unavailable', () => {
      const ready = { ...generation.defaultSettings(veo), prompt: 'A fox' }
      const issue = (settings, model, balance) => generation.composerIssue(settings, model, balance)
      assert.deepEqual(
        [
          issue(ready, undefined),
          issue(ready, old),
          issue(ready, pro),
          issue({ ...ready, prompt: '  ' }, veo),
          issue({ ...ready, prompt: 'A fox running through a field' }, veo),
          issue(ready, veo, { amount: 50, unit: 'credits' }),
          issue(ready, veo, { amount: 50, unit: 'USD' }),
          issue(ready, veo, { amount: 40, unit: 'credits' }),
          issue(ready, veo),
        ],
        ['model', 'unavailable', 'paid', 'empty', 'too-long', null, null, 'balance', null],
      )
    })

    it('makes the request the queue sends, with the settings the model takes', () => {
      const onVeo = { ...generation.defaultSettings(veo), prompt: '  A fox  ', camera: { move: 'dolly-in', intensity: 0.4 }, styles: [{ id: 'noir', weight: 1 }] }
      assert.deepEqual(generation.toRequest(onVeo, veo, () => 0.5), {
        kind: 'video',
        modelId: 'veo',
        prompt: 'A fox',
        params: { aspect_ratio: '16:9', resolution: '720p', duration: 4, seed: 1_073_741_823, fps: 24, camera: { move: 'dolly-in', intensity: 0.4 } },
      })
      const onFlux = { ...generation.defaultSettings(flux), prompt: 'A fox', count: 2, seed: 42, styles: [{ id: 'noir', weight: 0.5 }] }
      assert.deepEqual(generation.toRequest(onFlux, flux), {
        kind: 'image',
        modelId: 'flux',
        prompt: 'A fox',
        params: { aspect_ratio: '16:9', num_outputs: 2, seed: 42, styles: [{ id: 'noir', weight: 0.5 }] },
      })
      assert.equal(generation.randomSeed(() => 0), 0)
    })

    it('adds, weighs, moves and removes styles', () => {
      let styles = generation.addStyle([], 'noir')
      styles = generation.addStyle(styles, 'watercolour', 0.3)
      assert.equal(generation.addStyle(styles, 'noir'), styles)
      styles = generation.addStyle(styles, 'grain')
      assert.deepEqual(styles.map((style) => `${style.id}:${style.weight}`), ['noir:0.6', 'watercolour:0.3', 'grain:0.6'])
      assert.deepEqual(generation.weighStyle(styles, 'grain', 3).map((style) => style.weight), [0.6, 0.3, 1])
      assert.deepEqual(generation.moveStyle(styles, 'grain', 0).map((style) => style.id), ['grain', 'noir', 'watercolour'])
      assert.deepEqual(generation.moveStyle(styles, 'noir', 9).map((style) => style.id), ['watercolour', 'grain', 'noir'])
      assert.equal(generation.moveStyle(styles, 'noir', 0), styles)
      assert.equal(generation.moveStyle(styles, 'ghost', 1), styles)
      assert.deepEqual(generation.removeStyle(styles, 'watercolour').map((style) => style.id), ['noir', 'grain'])
    })
  })

  describe(`${stack}: reference slots`, () => {
    const png = { name: 'frame.png', size: 2000, type: 'image/png' }
    const ref = (id, role, extra = {}) => ({ id, role, name: `${id}.png`, type: 'image/png', size: 2000, url: `blob:${id}`, state: 'ready', origin: 'file', ...extra })

    it('proposes the slots of each mode', () => {
      assert.deepEqual(references.REFERENCE_MODES.map((mode) => references.slotsFor(mode)), [[], ['start', 'end'], ['character', 'style', 'subject']])
      assert.deepEqual([references.modeOf('end'), references.modeOf('style')], ['images', 'ingredients'])
    })

    it('reads the media type of an image address', () => {
      assert.deepEqual(
        ['data:image/svg+xml,%3Csvg', 'https://cdn.example/a/b.JPG?w=2', '/samples/frame.webp#x', 'https://cdn.example/file'].map(references.mediaTypeOf),
        ['image/svg+xml', 'image/jpeg', 'image/webp', ''],
      )
    })

    it('refuses a file for its type, its size or a face where none is taken', () => {
      const rules = { maxSize: 5000, noFaces: ['start', 'end'] }
      assert.equal(references.refusalOf(png, 'start', rules), null)
      assert.equal(references.refusalOf({ ...png, name: 'notes.pdf', type: 'application/pdf' }, 'start', rules), 'type')
      assert.equal(references.refusalOf({ ...png, size: 9000 }, 'start', rules), 'size')
      assert.deepEqual([references.refusalOf(png, 'start', rules, true), references.refusalOf(png, 'character', rules, true)], ['face', null])
      assert.equal(references.refusalOf({ ...png, name: 'clip.gif', type: 'image/gif' }, 'style'), 'type')
      assert.equal(references.refusalOf({ ...png, name: 'clip.gif', type: 'image/gif' }, 'style', { accept: ['image/*'] }), null)
    })

    it('puts, changes, moves and removes references', () => {
      let set = references.putReference([], ref('a', 'start'))
      set = references.putReference(set, ref('b', 'end'))
      set = references.putReference(set, ref('c', 'start'))
      assert.deepEqual(set.map((item) => `${item.id}:${item.role}`), ['b:end', 'c:start'])
      assert.equal(references.inSlot(set, 'start').id, 'c')
      const swapped = references.assignRole(set, 'c', 'end')
      assert.deepEqual(swapped.map((item) => `${item.id}:${item.role}`), ['b:start', 'c:end'])
      assert.equal(references.assignRole(set, 'c', 'start'), set)
      assert.deepEqual(references.assignRole(set, 'c', 'subject').map((item) => `${item.id}:${item.role}`), ['b:end', 'c:subject'])
      assert.equal(references.changeReference(set, 'c', { state: 'refused', refusal: 'face' })[1].refusal, 'face')
      assert.equal(references.changeReference(set, 'ghost', { state: 'ready' }), set)
      assert.deepEqual(references.removeReference(set, 'b').map((item) => item.id), ['c'])
    })

    it('finds the first free slot of a mode among the roles a model takes', () => {
      const set = [ref('a', 'character')]
      assert.equal(references.firstFree(set, 'ingredients'), 'style')
      assert.equal(references.firstFree(set, 'ingredients', ['character', 'subject']), 'subject')
      assert.equal(references.firstFree([ref('a', 'start'), ref('b', 'end')], 'images'), null)
      assert.equal(references.firstFree([], 'text'), null)
    })

    it('sends the ready references of the mode with the request', () => {
      const set = [ref('s', 'start'), ref('e', 'end', { state: 'sending' }), ref('c', 'character')]
      assert.deepEqual(references.readyReferences(set, 'images').map((item) => item.id), ['s'])
      assert.deepEqual([references.isSending(set, 'images'), references.isSending(set, 'ingredients')], [true, false])
      const request = { kind: 'video', modelId: 'm', prompt: 'A fox', params: { duration: 4 } }
      assert.deepEqual(references.withReferences(request, set, 'images'), {
        kind: 'video',
        modelId: 'm',
        prompt: 'A fox',
        params: { duration: 4, reference_mode: 'images', references: [{ role: 'start', url: 'blob:s' }] },
      })
      assert.equal(references.withReferences(request, set, 'text'), request)
      assert.equal(references.withReferences(request, set, 'images', ['end']), request)
      assert.deepEqual(references.readyReferences([ref('c', 'character'), ref('t', 'subject')], 'ingredients', ['subject']).map((item) => item.id), ['t'])
      assert.equal(references.withReferences(request, [ref('e', 'end', { state: 'refused' })], 'images'), request)
    })
  })
}
