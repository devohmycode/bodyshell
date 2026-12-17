// Check the surface-effect contract, its documentation, the resolver and the reference page.
// Usage: node --test scripts/surface-effects/surfaces.test.mjs
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { page, palettes, render } from './build.mjs'
import { contrast, css, readableOpacity, resolve, worstContrast } from './surfaces.mjs'

const root = new URL('../../', import.meta.url)
const read = file => readFileSync(new URL(file, root), 'utf8').replace(/\r\n/g, '\n')
const contract = JSON.parse(read('docs/surface-effects.json'))
const styles = JSON.parse(read('docs/component-styles.json'))
const { materials, settings, surfaces, fallbacks } = contract
const materialNames = Object.keys(materials)
const surfaceNames = Object.keys(surfaces)
const conditions = fallbacks.map(rule => rule.when)
const effects = ['opacity', 'blur', 'grain']
const translucent = materialNames.filter(material => material !== 'opaque')
const code = value => '`' + value + '`'
const shown = value => (typeof value === 'string' ? code(value) : String(value))
const over = (top, bottom, alpha) => bottom.map((value, i) => top[i] * alpha + value * (1 - alpha))
const without = ({ reasons, ...rest }) => rest

// Each surface with the React and Vue colours, light and dark.
const cases = []
for (const [stack, modes] of Object.entries(palettes())) {
  for (const [mode, palette] of Object.entries(modes)) {
    for (const surface of surfaceNames) {
      const pair = palette.pairs[surfaces[surface].pair]
      const colors = { fill: pair.fill, text: pair.text, secondary: palette.secondary }
      cases.push({ label: `${stack} ${mode} ${surface}`, stack, mode, surface, colors })
    }
  }
}

// The corners of each translucent material's ranges, with and without a shadow.
const extremes = []
for (const material of translucent) {
  const corners = [{ material }]
  for (const key of effects) {
    const { min, max } = materials[material][key]
    corners.splice(0, corners.length, ...corners.flatMap(request =>
      [...new Set([min, max])].map(value => ({ ...request, [key]: value }))))
  }
  for (const request of corners) extremes.push(request, { ...request, shadow: 'none', borderWidth: 0 })
}

function check(out, colors, label) {
  const ranges = materials[out.material]
  for (const key of effects) {
    assert.ok(out[key] >= ranges[key].min && out[key] <= ranges[key].max, `${label} ${key} ${out[key]}`)
  }
  assert.ok(settings.shadow.enum.includes(out.shadow), label)
  assert.ok(out.shadow !== 'none' || out.borderWidth >= 1, label + ' has no boundary')
  if (out.surface === 'dialog') {
    assert.ok(out.scrim >= settings.scrim.min || out.scrim === settings.scrim.fallback, label + ' scrim')
  }
  const text = worstContrast(colors.fill, colors.text, out.opacity, out.grain)
  assert.ok(text >= contract.contrast, `${label} text ${text.toFixed(2)}`)
  const secondary = out.secondaryRole === 'text' ? colors.text : colors.secondary
  assert.ok(worstContrast(colors.fill, secondary, out.opacity, out.grain) >= contract.contrast, label + ' secondary')
}

test('every setting has a range, a default and a fallback', () => {
  assert.equal(contract.version, 1)
  assert.equal(contract.contrast, 4.5)
  assert.deepEqual(Object.keys(settings).sort(),
    ['blur', 'borderRole', 'borderWidth', 'grain', 'material', 'opacity', 'scrim', 'shadow'])
  assert.deepEqual(materialNames, settings.material.enum)
  assert.ok(settings.material.enum.includes(settings.material.default))
  assert.equal(settings.material.fallback, 'opaque')
  for (const material of materialNames) {
    assert.deepEqual(Object.keys(materials[material]).sort(), [...effects].sort())
    for (const key of effects) {
      const { min, max, default: value } = materials[material][key]
      assert.ok([min, max, value].every(Number.isInteger), material + '.' + key)
      assert.ok(min >= 0 && min <= value && value <= max, material + '.' + key)
      if (key !== 'blur') assert.ok(max <= 100, material + '.' + key)
    }
  }
  for (const key of effects) {
    const opaque = materials.opaque[key]
    assert.equal(opaque.min, opaque.max, key)
    assert.equal(settings[key].fallback, opaque.default, key)
  }
  assert.ok(materials.glass.blur.min > 0)
  for (const key of ['shadow', 'borderRole']) assert.ok(settings[key].enum.includes(settings[key].fallback), key)
  assert.ok(settings.borderRole.enum.includes(settings.borderRole.default))
  for (const role of settings.borderRole.enum) assert.ok(Object.hasOwn(styles.roles, role), role)
  assert.deepEqual(settings.shadow.enum, styles.properties.shadow.enum)
  const border = settings.borderWidth
  assert.ok(border.min === 0 && border.fallback >= 1 && border.fallback <= border.max)
  assert.ok(settings.scrim.fallback >= 0 && settings.scrim.fallback < settings.scrim.min)

  for (const [name, surface] of Object.entries(surfaces)) {
    assert.ok(Object.hasOwn(styles.pairs, surface.pair), name)
    assert.ok(Number.isInteger(surface.level) && surface.level >= 1, name)
    assert.ok(settings.shadow.enum.includes(surface.shadow), name)
    assert.ok(Number.isInteger(surface.borderWidth), name)
    assert.ok(surface.borderWidth >= border.min && surface.borderWidth <= border.max, name)
    if ('scrim' in surface) assert.ok(surface.scrim >= settings.scrim.min && surface.scrim <= settings.scrim.max)
  }
  assert.ok(surfaces.dialog.level > Math.max(surfaces.card.level, surfaces.sidebar.level))
  assert.deepEqual(surfaceNames.filter(name => 'scrim' in surfaces[name]), ['dialog'])

  assert.equal(new Set(conditions).size, conditions.length)
  for (const rule of fallbacks) {
    for (const material of rule.materials ?? []) assert.ok(materialNames.includes(material), rule.when)
    for (const [key, value] of Object.entries(rule.set)) {
      assert.ok(Object.hasOwn(settings, key), rule.when + ' ' + key)
      assert.ok(value === settings[key].fallback || (settings[key].enum ?? []).includes(value), rule.when)
    }
  }
})

test('the tables in the documentation match the contract', () => {
  const doc = read('docs/surface-effects.md')
  const rows = doc.split('\n').filter(line => line.startsWith('| `'))
    .map(line => line.split('|').slice(1, -1).map(cell => cell.trim()))
  const row = first => {
    const found = rows.filter(cells => cells[0] === code(first))
    assert.equal(found.length, 1, first)
    return found[0]
  }
  const range = ({ min, max, default: value }) => (min === max ? String(min) : `${min}–${max}, default ${value}`)
  for (const key of effects) {
    assert.deepEqual(row(key), [code(key), settings[key].unit,
      ...materialNames.map(material => range(materials[material][key])), shown(settings[key].fallback)])
  }
  for (const [name, surface] of Object.entries(surfaces)) {
    assert.deepEqual(row(name), [code(name), code(surface.pair), String(surface.level), code(surface.shadow),
      String(surface.borderWidth), 'scrim' in surface ? String(surface.scrim) : '—'])
  }
  const listed = ['material', 'shadow', 'borderWidth', 'borderRole', 'scrim']
  for (const key of listed) {
    const rule = settings[key]
    assert.deepEqual(row(key), [code(key), rule.unit ?? '—',
      rule.enum ? rule.enum.map(code).join(', ') : `${rule.min}–${rule.max}`,
      'default' in rule ? shown(rule.default) : 'By surface', shown(rule.fallback)])
  }
  for (const rule of fallbacks) {
    const [, applies, when, result] = row(rule.when)
    assert.equal(applies, rule.materials ? rule.materials.map(code).join(', ') : 'Any', rule.when)
    assert.ok(when.length > 0, rule.when)
    assert.equal(result, Object.entries(rule.set).map(([key, value]) => `${code(key)}: ${shown(value)}`).join(', '))
  }
  assert.equal(rows.length, effects.length + surfaceNames.length + listed.length + fallbacks.length)
  assert.ok(doc.includes(`\`contrast\` from the contract, ${contract.contrast}:1`))
})

test('invalid, inherited and foreign settings are discarded', () => {
  assert.deepEqual(resolve(contract, 'card'), {
    surface: 'card', level: 1, pair: 'surface', material: 'opaque', opacity: 100, blur: 0, grain: 0,
    shadow: 'low', borderWidth: 1, borderRole: 'border', secondaryRole: 'text-muted', reasons: [],
  })
  const glass = resolve(contract, 'dialog', Object.freeze({ material: 'glass' }))
  assert.deepEqual(without(glass), {
    surface: 'dialog', level: 2, pair: 'popup', material: 'glass', opacity: 72, blur: 24, grain: 2,
    shadow: 'raised', borderWidth: 1, borderRole: 'border', scrim: 40, secondaryRole: 'text',
  })
  const opaque = resolve(contract, 'dialog')
  for (const value of ['Glass', 'frosted', '', null, 1, 'constructor', 'toString', '__proto__']) {
    assert.deepEqual(resolve(contract, 'dialog', { material: value }), opaque, JSON.stringify(value))
  }
  const invalid = {
    opacity: [49, 96, 100, 72.5, '72', null, NaN],
    blur: [0, 7, 41, 24.5, '24px'],
    grain: [-1, 6, 2.5, '2'],
    shadow: ['None', 'medium', 0, 'constructor', '0 1px 2px black'],
    borderWidth: [-1, 5, 1.5, '1'],
    borderRole: ['accent', 'Border', 'var(--border)', 'toString'],
    scrim: [0, 19, 61, 40.5, '40'],
  }
  for (const [key, values] of Object.entries(invalid)) {
    for (const value of values) {
      assert.deepEqual(resolve(contract, 'dialog', { material: 'glass', [key]: value }), glass,
        `${key} ${JSON.stringify(value)}`)
    }
  }
  assert.deepEqual(resolve(contract, 'dialog', { material: 'glass', color: '#f00', background: 'url(x)' }), glass)
  assert.deepEqual(resolve(contract, 'dialog', Object.create({ material: 'glass' })), opaque)
  assert.deepEqual(resolve(contract, 'dialog', JSON.parse('{"__proto__": {"material": "glass"}}')), opaque)
  assert.deepEqual(resolve(contract, 'card', { material: 'tinted', blur: 24 }).blur, 0)
  assert.equal(resolve(contract, 'card', { opacity: 50 }).opacity, 100)
  assert.ok(!('scrim' in resolve(contract, 'card', { scrim: 40 })))
  for (const name of ['toolbar', 'constructor', '__proto__', '']) assert.equal(resolve(contract, name), undefined)
})

test('each condition gives its documented result and reason', () => {
  const request = { material: 'glass', opacity: 80, blur: 30, grain: 4, shadow: 'low', borderWidth: 0, scrim: 50 }
  for (const rule of fallbacks) {
    for (const surface of surfaceNames) {
      const plain = resolve(contract, surface, request)
      const out = resolve(contract, surface, request, [rule.when])
      const label = `${surface} ${rule.when}`
      for (const [key, value] of Object.entries(rule.set)) if (key in plain) assert.equal(out[key], value, label)
      assert.deepEqual(out.reasons, [rule.when], label)
      if (out.material === 'opaque') assert.deepEqual([out.opacity, out.blur, out.grain], [100, 0, 0], label)
      else for (const key of effects) assert.equal(out[key], key in rule.set ? rule.set[key] : request[key], label)
      assert.equal(out.borderWidth, out.shadow === 'none' ? settings.borderWidth.fallback : 0, label)
    }
  }
  const tinted = resolve(contract, 'card', { material: 'tinted' }, ['no-backdrop-blur'])
  assert.equal(tinted.material, 'tinted')
  assert.deepEqual(tinted.reasons, [])
  assert.deepEqual(resolve(contract, 'card', {}, ['no-grain', 'effects-off', 'no-backdrop-blur']).reasons, [])
  assert.deepEqual(resolve(contract, 'card', { material: 'glass' }, ['no-grain', 'effects-off']).reasons,
    ['effects-off'])
  const strict = resolve(contract, 'dialog', { material: 'glass' }, ['no-shadow', 'high-contrast', 'no-transparency'])
  assert.deepEqual(strict.reasons, ['high-contrast', 'no-transparency'])
  assert.deepEqual([strict.material, strict.shadow, strict.borderRole, strict.scrim, strict.borderWidth],
    ['opaque', 'none', 'text', 0, 1])
})

test('every combination of conditions keeps each surface bounded, separated and readable', () => {
  const opaqueBy = fallbacks.filter(rule => rule.set.material === 'opaque')
  for (let mask = 0; mask < 2 ** conditions.length; mask++) {
    const holding = conditions.filter((_, i) => mask & (1 << i))
    for (const { label, surface, colors } of cases) {
      for (const material of materialNames) {
        const request = { material }
        const out = resolve(contract, surface, request, holding, colors)
        const where = `${label} ${material} [${holding.join(' ')}]`
        check(out, colors, where)
        const forced = opaqueBy.some(rule => holding.includes(rule.when) &&
          (!rule.materials || rule.materials.includes(material)))
        if (forced) assert.equal(out.material, 'opaque', where)
        for (const when of out.reasons) assert.ok(when === 'contrast' || holding.includes(when), where)
        assert.deepEqual(without(resolve(contract, surface, out, holding, colors)), without(out), where)
      }
    }
  }
})

test('the template palettes keep tinted and glass surfaces across their ranges', () => {
  for (const { label, surface, colors } of cases) {
    for (const request of extremes) {
      const out = resolve(contract, surface, request, [], colors)
      const where = `${label} ${JSON.stringify(request)}`
      assert.equal(out.material, request.material, where)
      assert.ok(out.reasons.every(when => when === 'contrast'), where)
      check(out, colors, where)
    }
  }
  const glass = (stack, mode) =>
    resolve(contract, 'card', { material: 'glass' }, [], cases.find(item =>
      item.stack === stack && item.mode === mode && item.surface === 'card').colors)
  assert.deepEqual([glass('react', 'light').opacity, glass('react', 'light').reasons], [72, []])
  const dark = glass('vue', 'dark')
  assert.ok(dark.opacity > materials.glass.opacity.default, 'the dark Vue palette raises glass opacity')
  assert.deepEqual(dark.reasons, ['contrast'])
})

test('the worst case bounds every backdrop and the floor is the lowest readable opacity', () => {
  const black = [0, 0, 0]
  const white = [1, 1, 1]
  assert.equal(contrast(black, white), 21)
  assert.equal(contrast([0.5, 0.5, 0.5], [0.5, 0.5, 0.5]), 1)
  const backdrops = [black, white, [0.5, 0.5, 0.5], [1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 1, 0], [0.2, 0.7, 0.9]]
  for (const [fill, text] of [[white, [0.05, 0.06, 0.08]], [[0.06, 0.06, 0.07], [0.94, 0.95, 0.96]]]) {
    assert.equal(worstContrast(fill, text, 100), contrast(fill, text))
    for (const opacity of [50, 72, 95]) {
      for (const grain of [0, 5]) {
        const bound = worstContrast(fill, text, opacity, grain)
        for (const backdrop of backdrops) {
          for (const noise of [black, [0.5, 0.5, 0.5], white]) {
            const seen = over(noise, over(fill, backdrop, opacity / 100), grain / 100)
            assert.ok(contrast(seen, text) >= bound - 1e-9, `${opacity} ${grain} ${backdrop}`)
          }
        }
      }
    }
    const floor = readableOpacity(fill, text, 2, 4.5)
    assert.ok(worstContrast(fill, text, floor, 2) >= 4.5)
    assert.ok(worstContrast(fill, text, floor - 1, 2) < 4.5)
  }
  assert.equal(readableOpacity([0.5, 0.5, 0.5], [0.6, 0.6, 0.6], 0, 4.5), undefined)
  const pale = { fill: [0.5, 0.5, 0.5], text: [0.6, 0.6, 0.6], secondary: [0.6, 0.6, 0.6] }
  const fallback = resolve(contract, 'card', { material: 'glass' }, [], pale)
  assert.deepEqual([fallback.material, fallback.reasons], ['opaque', ['contrast']])
})

test('the reference CSS paints the resolved values', () => {
  const colors = { fill: [1, 1, 1, 1], text: [0, 0, 0, 1], secondary: [0.4, 0.4, 0.4, 1], border: [0.9, 0.9, 0.9, 1],
    strong: [0, 0, 0, 1] }
  const glass = css(resolve(contract, 'dialog', { material: 'glass' }, [], colors), colors)
  assert.equal(glass.background, 'rgb(255 255 255 / 0.72)')
  assert.equal(glass.backdropFilter, 'blur(24px)')
  assert.equal(glass.grain, '0.02')
  assert.equal(glass.scrim, 'rgb(0 0 0 / 0.4)')
  assert.equal(glass.secondary, glass.color)
  const card = css(resolve(contract, 'card', {}, [], colors), colors)
  assert.deepEqual([card.background, card.backdropFilter, card.grain, card.scrim],
    ['rgb(255 255 255 / 1)', 'none', '0', undefined])
  assert.equal(card.border, '1px solid rgb(230 230 230 / 1)')
  assert.equal(card.secondary, 'rgb(102 102 102 / 1)')
  assert.notEqual(card.boxShadow, 'none')
  const strict = css(resolve(contract, 'card', { material: 'glass' }, ['high-contrast'], colors), colors)
  assert.deepEqual([strict.boxShadow, strict.border], ['none', '1px solid rgb(0 0 0 / 1)'])
})

test('the reference page is up to date and loads nothing', () => {
  const html = readFileSync(page, 'utf8').replace(/\r\n/g, '\n')
  assert.equal(html, render(), 'run node scripts/surface-effects/build.mjs')
  assert.doesNotMatch(html, /<link|<img|<iframe|\ssrc=|@import|fetch\(|XMLHttpRequest|import\s*\(|^\s*import\s/m)
  assert.deepEqual([...new Set(html.match(/https?:\/\/[^\s'")]+/g))], ['http://www.w3.org/2000/svg'])
  for (const name of [...surfaceNames, ...materialNames, ...conditions]) assert.ok(html.includes(name), name)
})
