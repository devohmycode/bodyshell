// Check the shared style vocabulary against the examples and template colour mappings.
// Usage: node --test scripts/test-component-styles.mjs

import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'

const root = new URL('../', import.meta.url)
const read = file => readFileSync(new URL(file, root), 'utf8')
const styles = JSON.parse(read('docs/component-styles.json'))
const manifest = stack => JSON.parse(read(`templates/${stack}/bodyshell.template.json`))
const names = ['button', 'text-field', 'dropdown-menu', 'card']

function accepts(component, key, value) {
  if (!Object.hasOwn(styles.extra, component)) return false
  if (!styles.all.includes(key) && !styles.extra[component].includes(key)) return false
  const rule = styles.properties[key]
  const choices = rule.enum ?? rule.pair ?? rule.role
  return choices ? choices.includes(value) : Number.isInteger(value) && value >= rule.min && value <= rule.max
}

test('the example describes all four components with valid properties', () => {
  const example = JSON.parse(read('docs/component-styles.md').split('```json')[1].split('```')[0])
  assert.deepEqual(Object.keys(example).sort(), [...names].sort())
  for (const [component, style] of Object.entries(example)) {
    assert.ok(Object.hasOwn(styles.pairs, style.palette))
    for (const [key, value] of Object.entries(style)) assert.ok(accepts(component, key, value), component + '.' + key)
  }
})

test('the property sets have no dangling keys or roles', () => {
  const keys = new Set([...styles.all, ...Object.values(styles.extra).flat()])
  assert.deepEqual(keys, new Set(Object.keys(styles.properties)))
  for (const [key, rule] of Object.entries(styles.properties)) {
    for (const role of rule.role ?? []) assert.ok(Object.hasOwn(styles.roles, role), key)
    for (const pair of rule.pair ?? []) assert.ok(Object.hasOwn(styles.pairs, pair), key)
    if ('min' in rule) {
      assert.ok(accepts('button', key, rule.min))
      assert.ok(accepts('button', key, rule.max))
      for (const bad of [rule.min - 1, rule.max + 1, rule.min + 0.5, '2px', null]) {
        assert.ok(!accepts('button', key, bad), key + ' ' + bad)
      }
    }
  }
})

test('state colours, literal values and foreign properties cannot override styles', () => {
  for (const bad of ['#ff0000', 'var(--accent)', 'url(image)', 'warning', 'danger']) {
    assert.ok(!accepts('button', 'palette', bad))
    assert.ok(!accepts('text-field', 'focusRole', bad))
  }
  assert.ok(!accepts('card', 'focusWidth', 2))
  assert.ok(!accepts('button', 'secondaryRole', 'text'))
  assert.ok(!accepts('dropdown-menu', 'focusWidth', 0))
  assert.ok(!accepts('button', 'density', 'unknown'))
  assert.ok(!accepts('text-field', 'shadow', '20px'))
  assert.ok(!accepts('button', 'color', 'text'))
  assert.ok(!accepts('constructor', 'radius', 8))
})

for (const stack of ['react', 'vue']) {
  const folder = stack === 'react' ? 'theme' : 'appearance'
  const { readStylePreferences, resolveComponentStyle, spacing } =
    await import(`../templates/${stack}/src/${folder}/componentStyles.ts`)

  test(`${stack} resolves each layer independently and restores inherited values`, () => {
    const layers = {
      defaults: { button: { radius: 5, gap: 6 }, 'text-field': { radius: 4 } },
      theme: { button: { radius: 8, palette: 'surface' }, 'text-field': { palette: 'field' } },
      preferences: { global: { radius: 10, density: 'compact' } },
    }
    const inherited = resolveComponentStyle('button', layers)
    const field = resolveComponentStyle('text-field', layers)
    layers.preferences.components = { button: { radius: 0, gap: 90, palette: 'url(file)', paddingInline: 0 } }
    assert.deepEqual(resolveComponentStyle('text-field', layers), field)
    const button = resolveComponentStyle('button', layers)
    assert.deepEqual(button, { radius: 0, gap: 6, density: 'compact', palette: 'surface', paddingInline: 0 })
    assert.equal(spacing(button, 'gap', 10), 6)
    assert.equal(spacing(button, 'paddingInline', 10), 0)
    assert.equal(spacing(button, 'paddingBlock', 1), 0)
    assert.equal(spacing(button, 'paddingBlock', 10), 8)
    delete layers.preferences.components.button
    assert.deepEqual(resolveComponentStyle('button', layers), inherited)
    assert.equal(inherited.radius, 10)
    delete layers.preferences
    assert.equal(resolveComponentStyle('button', layers).radius, 8)
    delete layers.theme
    assert.equal(resolveComponentStyle('button', layers).radius, 5)
    assert.deepEqual(resolveComponentStyle('button', {}), {})
  })

  test(`${stack} validates saved values per property against the shared vocabulary`, () => {
    for (const name of names) {
      for (const [key, rule] of Object.entries(styles.properties)) {
        const valid = rule.enum ?? rule.role ?? rule.pair ?? [rule.min, rule.max]
        for (const value of [...valid, -1, 49, 1.5, '2px', 'inherit', null, [], {}, false]) {
          const prefs = readStylePreferences({ components: { [name]: { [key]: value } } })
          assert.equal(prefs.components?.[name]?.[key], accepts(name, key, value) ? value : undefined,
            name + '.' + key + ' ' + JSON.stringify(value))
        }
      }
    }
    assert.deepEqual(readStylePreferences({ global: { color: 'red' }, components: { constructor: { radius: 4 } } }), {})
    assert.deepEqual(readStylePreferences(null), {})
    assert.deepEqual(readStylePreferences({ global: Object.create({ radius: 12 }) }), {})
  })

  test(`${stack} checks contrast after layering without changing stored preferences`, () => {
    const layers = {
      theme: { button: { palette: 'surface' } },
      preferences: { global: { palette: 'accent', shadow: 'raised', borderWidth: 0, focusWidth: 1 } },
    }
    const constrained = resolveComponentStyle('button', layers, { highContrast: true })
    assert.deepEqual(constrained, { borderWidth: 1, borderRole: 'text', focusWidth: 2, focusRole: 'text', shadow: 'none' })
    assert.equal(resolveComponentStyle('button', layers, { readable: pair => pair !== 'accent' }).palette, 'surface')
    assert.equal(resolveComponentStyle('button', layers).palette, 'accent')
    assert.equal(resolveComponentStyle('card', layers).focusWidth, undefined)
  })

  test(`${stack} maps each foreground and fill to a declared contrast pair`, () => {
    const { roles, pairs, common } = manifest(stack).tokens
    for (const surface of ['field', 'surface', 'popup']) {
      const [fill] = styles.pairs[surface][stack]
      for (const role of styles.properties.secondaryRole.role) {
        const ink = styles.roles[role][stack]
        assert.ok(pairs.some(([fg, bg]) => fg === ink && bg === fill), role + ' on ' + surface)
      }
    }
    for (const [name, mapping] of Object.entries(styles.pairs)) {
      const [fill, foreground] = mapping[stack]
      assert.ok(pairs.some(([fg, bg]) => fg === foreground && bg === fill), name)
      if (Object.hasOwn(common, name)) assert.equal(fill, common[name])
    }
    for (const [name, mapping] of Object.entries(styles.roles)) {
      assert.ok(Object.hasOwn(roles, mapping[stack]), name)
      if (Object.hasOwn(common, name)) assert.equal(mapping[stack], common[name])
    }
  })
}

test('existing templates can supply the common roles without new palette entries', () => {
  const templates = readdirSync(new URL('templates/', root), { withFileTypes: true })
  for (const entry of templates.filter(item => item.isDirectory())) {
    const { common, roles } = manifest(entry.name).tokens
    for (const role of ['background', 'surface', 'text', 'text-muted', 'danger', 'border', 'success', 'warning']) {
      assert.ok(Object.hasOwn(roles, common[role] ?? role), entry.name + '.' + role)
    }
    if (common.accent) assert.ok(Object.hasOwn(roles, common.accent), entry.name)
    else assert.ok(['gpui', 'gpui-ce', 'slint'].includes(entry.name), entry.name + ' needs a runtime accent mapping')
  }
})
