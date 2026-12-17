import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const contract = JSON.parse(readFileSync(new URL('../docs/surface-effects.json', import.meta.url), 'utf8'))
for (const stack of ['react', 'vue']) {
  const { materials, shadows, readSurfaceEffects, surfacePainter } =
    await import('../templates/' + stack + '/src/surfaceEffects.ts')

  test(stack + ' keeps the original look and validates every saved effect', () => {
    assert.deepEqual(materials, ['auto', ...contract.settings.material.enum])
    assert.deepEqual(shadows, ['auto', ...contract.settings.shadow.enum])
    assert.equal(readSurfaceEffects().material, 'auto')
    for (const raw of [null, [], 0, { material: 'blur', shadow: 'var(--x)', opacity: '90%' }]) {
      assert.deepEqual(readSurfaceEffects(raw), readSurfaceEffects())
    }
    for (const material of ['glass', 'tinted']) {
      const defaults = readSurfaceEffects({ material })
      for (const [name, range] of Object.entries(contract.materials[material])) {
        if (range.min === range.max) continue
        assert.equal(defaults[name], range.default)
        for (const value of [range.min, range.max]) {
          assert.equal(readSurfaceEffects({ material, [name]: value })[name], value)
        }
        for (const value of [range.min - 1, range.max + 1, NaN, range.min + 0.1, String(range.min)]) {
          assert.deepEqual(readSurfaceEffects({ material, [name]: value }), defaults)
        }
      }
    }
  })

  test(stack + ' disables expensive layers without changing saved preferences', (t) => {
    const saved = Object.freeze(readSurfaceEffects({ material: 'glass', shadow: 'raised' }))
    const attributes = new Set()
    const style = new Map()
    const root = {
      dataset: {},
      toggleAttribute: (name, on) => on ? attributes.add(name) : attributes.delete(name),
      style: { setProperty: (k, v) => style.set(k, v), removeProperty: k => style.delete(k) },
    }
    let reduce = false
    const media = globalThis.matchMedia
    const css = globalThis.CSS
    t.after(() => {
      if (media === undefined) delete globalThis.matchMedia
      else globalThis.matchMedia = media
      if (css === undefined) delete globalThis.CSS
      else globalThis.CSS = css
    })
    globalThis.matchMedia = q => ({ matches: reduce && q.includes('reduced-transparency') })
    globalThis.CSS = { supports: () => true }
    const paint = surfacePainter(root)
    for (reduce of [false, true]) {
      paint(saved, reduce, 'light')
      assert.equal(root.dataset.surfaceEffect, 'opaque')
      assert(attributes.has('data-glass-flat') && attributes.has('data-effects-off'))
      assert.equal(style.get('--surface-blur'), '0px')
      assert.equal(style.get('--surface-grain'), '0')
      assert.equal(style.get('--surface-shadow'), 'none')
    }
    reduce = false
    paint(readSurfaceEffects(), true, 'light')
    assert.deepEqual(root.dataset, {})
    assert.equal(attributes.size, 0)
    assert.equal(style.size, 0)
  })
}
