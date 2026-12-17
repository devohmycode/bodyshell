// Run with Node 22.18 or later, which strips the types from the Glass helpers.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8')
const { version, intents, curves, durationsMs, glassSprings } = JSON.parse(read('docs/motion.json'))
const names = ['press', 'select', 'expand', 'enter', 'exit', 'confirm']
for (const stack of ['react', 'vue']) {
  test(stack + ': installing the button alone brings no Glass runtime', () => {
    const item = JSON.parse(read('registry/' + stack + '/button.json'))
    assert.deepEqual(item.registryDependencies ?? [], [])
    assert.doesNotMatch(JSON.stringify(item.dependencies ?? []), /glass/i)
    assert(item.files.some(file => /button\.(vue|tsx)$/i.test(file.path)))
    for (const { path, content } of item.files) {
      assert.doesNotMatch(path, /glass/i)
      assert.doesNotMatch(content, /(?:import|from|require)\s*\(?\s*['"][^'"]*glass/i)
    }
  })
}

const glass = {
  react: 'components/ui/lib/glass/motion.ts',
  vue: 'components/ui/shared/glass/motion.ts',
  angular: 'components/ui/lib/glass/motion.ts',
  solid: 'components/ui/lib/glass/motion.ts',
  svelte: 'components/ui/shared/glass/motion.ts',
  dioxus: 'components/glass/js/motion.js',
}

test('every intent has a finite timing, reduced fallback, interruption and destination', () => {
  assert.equal(version, 1)
  assert.deepEqual(Object.keys(intents).sort(), [...names].sort())
  assert.equal(durationsMs.instant, 0)
  const rows = read('docs/motion.md').split(/\r?\n/).filter(line => line.startsWith('| `'))
    .map(line => line.split('|').slice(1, -1).map(cell => cell.trim()))
  for (const [name, intent] of Object.entries(intents)) {
    const [mapping, ending] = rows.filter(row => row[0] === '`' + name + '`')
    assert.equal(mapping?.length, 5, name)
    assert.equal(ending?.length, 3, name)
    assert([...mapping, ...ending].every(Boolean), name)
    const full = durationsMs[intent.duration]
    const reduced = durationsMs[intent.reduced]
    assert(Number.isInteger(full) && full > 0, name)
    assert(Number.isInteger(reduced) && reduced >= 0 && reduced <= Math.min(120, full), name)
    const curve = curves[intent.curve]
    assert.equal(curve?.length, 4)
    assert(curve.every(n => Number.isFinite(n) && n >= 0 && n <= 1))
    assert(mapping[1].startsWith(`\`${intent.duration}\` ${full}, \`${intent.curve}\``))
    assert(mapping[4].endsWith(reduced ? String(reduced) : 'Instant'))
    if (intent.glassSpring === null) assert(!mapping[2].includes('SPR.'))
    else {
      assert(Object.hasOwn(glassSprings, intent.glassSpring))
      assert(mapping[2].includes('SPR.' + intent.glassSpring + '`'))
    }
  }
})

test('the six Glass kits use the documented frequency and damping ratio', () => {
  for (const [stack, file] of Object.entries(glass)) {
    const source = read(`templates/${stack}/src/${file}`)
    const block = source.match(/\bconst SPR\s*=\s*\{([^}]+)\}/)?.[1]
    assert(block, stack)
    const actual = Object.fromEntries([...block.matchAll(/(\w+):\s*\[\s*([\d.]+),\s*([\d.]+)\s*\]/g)]
      .map(([, name, omega, zeta]) => [name, [Number(omega), Number(zeta)]]))
    for (const [name, tune] of Object.entries(glassSprings)) {
      assert.deepEqual(actual[name], tune, stack + ' ' + name)
    }
  }
})

for (const stack of ['react', 'vue']) {
  test(stack + ' resolves stored motion and stops decorative Glass effects', async t => {
    const { readMotion, resolveMotion } = await import(`../templates/${stack}/src/motion.ts`)
    for (const value of [undefined, null, false, 'full', 'system', {}]) assert.equal(readMotion(value), 'system')
    for (const reduce of [false, true]) {
      assert.equal(resolveMotion('system', reduce), reduce ? 'reduced' : 'full')
      for (const value of ['reduced', 'off']) assert.equal(resolveMotion(readMotion(value), reduce), value)
    }
    const original = Object.getOwnPropertyDescriptor(globalThis, 'document')
    t.after(() => {
      if (original) Object.defineProperty(globalThis, 'document', original)
      else delete globalThis.document
    })
    const dataset = { motion: 'reduced' }
    globalThis.document = { documentElement: { dataset } }
    const { choiceFlash, stepChoice, drawElement, enterLabel, spinElement } =
      await import(`../templates/${stack}/src/${glass[stack]}`)
    const animations = []
    const icon = { animate: (frames, options) => animations.push({ frames, options }) }
    for (const mode of ['reduced', 'off']) {
      dataset.motion = mode
      const light = choiceFlash()
      light.hold = 1
      light.level = 1
      light.glow.v = 1
      assert.equal(stepChoice(light, 1 / 60, true), false)
      assert.equal(light.glow.v, 0)
      drawElement(icon)
      spinElement(icon)()
      enterLabel(icon)
      if (mode === 'reduced') {
        const { frames, options } = animations.pop()
        assert.deepEqual(frames, [{ opacity: 0 }, { opacity: 1 }])
        assert(options.duration <= durationsMs[intents.enter.reduced])
      }
      assert.equal(animations.length, 0)
    }
  })

  test(stack + ' settles at the latest target on reversal and a live reduction of motion', async t => {
    const query = { matches: false }
    const original = Object.getOwnPropertyDescriptor(globalThis, 'matchMedia')
    t.after(() => {
      if (original) Object.defineProperty(globalThis, 'matchMedia', original)
      else delete globalThis.matchMedia
    })
    globalThis.matchMedia = () => query
    const { spring, step } = await import(`../templates/${stack}/src/${glass[stack]}`)
    for (const hz of [60, 120]) {
      for (const [name, tune] of Object.entries(glassSprings)) {
        const state = spring()
        const tick = target => step(state, target, ...tune, 1 / hz, 0.0005)
        query.matches = false
        assert(tick(1))
        assert(state.v > 0)
        for (let frame = 0; frame < hz * 4 && tick(0); frame++) {}
        assert.deepEqual(state, { v: 0, vel: 0 }, name)
        assert.equal(tick(0), false)
        assert(tick(1))
        query.matches = true
        assert.equal(tick(1), false)
        assert.deepEqual(state, { v: 1, vel: 0 }, name)
        query.matches = false
        assert.equal(tick(1), false)
      }
    }
  })
}
