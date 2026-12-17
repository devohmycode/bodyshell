// Check that a file of component styles goes from React to Vue and back without losing a common value.
// Usage: node --test scripts/test-style-exchange.mjs   (Node 22.18 or later: it loads the templates' TypeScript)

import assert from 'node:assert/strict'
import { test } from 'node:test'

const react = await import('../templates/react/src/theme/styleExchange.ts')
const vue = await import('../templates/vue/src/appearance/styleExchange.ts')

const pick = keys => raw => Object.fromEntries(keys.filter(key => typeof raw[key] === 'string').map(key => [key, raw[key]]))
const readReact = pick(['lightTheme', 'darkTheme'])
const readVue = pick(['folderIcons', 'fileIcons'])

const styles = {
  global: { radius: 12, density: 'compact' },
  components: {
    button: { palette: 'accent', radius: 0, gap: 6, focusWidth: 3, focusRole: 'focus' },
    'text-field': { palette: 'field', borderRole: 'field-border', borderWidth: 1, focusOffset: 2 },
    'dropdown-menu': { palette: 'popup', paddingBlock: 6, shadow: 'raised', secondaryRole: 'text' },
    card: { palette: 'surface', paddingInline: 16, gap: 12, secondaryRole: 'text-muted' },
  },
}

test('React to Vue to React keeps every common value and flags the other stack settings', () => {
  const fromReact = react.exportStyles(styles, 'react', { lightTheme: 'catppuccin-latte', darkTheme: null })
  const inVue = vue.importStyles(fromReact, 'vue', readVue)
  assert.deepEqual(inVue.styles, styles)
  assert.deepEqual(inVue.ignored, [])
  assert.deepEqual(inVue.settings, {})
  assert.deepEqual(inVue.foreign, { stack: 'react', keys: ['lightTheme', 'darkTheme'] })

  const fromVue = vue.exportStyles(inVue.styles, 'vue', { folderIcons: 'outline', fileIcons: 'default' })
  const back = react.importStyles(fromVue, 'react', readReact)
  assert.deepEqual(back.styles, styles)
  assert.deepEqual(back.ignored, [])
  assert.deepEqual(back.foreign, { stack: 'vue', keys: ['folderIcons', 'fileIcons'] })
  assert.equal(react.exportStyles(back.styles, 'react', {}), vue.exportStyles(styles, 'react', {}))
})

const file = (extra = {}) => JSON.stringify({ format: 'component-styles', version: 1, ...extra })

test('both stacks refuse a malformed file whole', () => {
  const malformed = [
    {},
    { styles: 42 },
    { styles: [] },
    { styles: null },
    { styles: { global: 'radius' } },
    { styles: { components: [] } },
    { styles: { components: { button: 'accent' } } },
    { styles: {}, stack: 'react' },
    { styles: {}, extra: JSON.parse('['.repeat(5000) + ']'.repeat(5000)) },
    { styles: { components: { card: { gap: { a: { b: 1 } } } } } },
  ]
  for (const exchange of [react, vue])
    for (const extra of malformed)
      assert.deepEqual(exchange.importStyles(file(extra), 'react', readReact), { error: 'format' }, JSON.stringify(extra))
})

test('both stacks refuse a file holding code or an external reference, even beside valid values', () => {
  const unsafe = [
    { styles: { global: { radius: 4, palette: 'url(a.png)' } } },
    { styles: { global: { radius: 4 } }, note: '<script>alert(1)</script>' },
    { styles: { global: { shadow: 'javascript:alert(1)' } } },
    { styles: { components: { button: { palette: "@import 'a.css'" } } } },
    { styles: { global: { radius: 'expression(alert(1))' } } },
    { styles: { global: { palette: 'http://example.com' } } },
    { styles: { global: { palette: 'https://example.com' } } },
    { styles: { global: { palette: '//example.com/a' } } },
    { styles: { global: { borderRole: 'data:text/css,a' } } },
    { styles: { 'https://example.com': {} } },
    { styles: {}, stack: { name: 'vue', settings: { folderIcons: 'url(x)' } } },
    { styles: { global: { palette: 'file:///etc/passwd' } } },
    { styles: { global: { radius: 4 } }, script: 'alert(1)' },
    { styles: { global: { radius: 4, onload: 'x' } } },
    { styles: { components: { button: { onClick: 1 } } } },
    { styles: { javascript: {} } },
    { styles: {}, stack: { name: 'react', settings: { expression: null } } },
    { styles: { global: { import: 'a' } } },
  ]
  for (const exchange of [react, vue])
    for (const extra of unsafe)
      assert.deepEqual(exchange.importStyles(file(extra), 'react', readReact), { error: 'unsafe' }, JSON.stringify(extra))
})

test('both stacks refuse and discard the same entries', () => {
  for (const exchange of [react, vue]) {
    const loaded = exchange.importStyles(
      file({ styles: { components: { button: { radius: 4, color: 'red' }, slider: {} }, theme: 1 } }),
      'react',
      readReact,
    )
    assert.deepEqual(loaded.styles, { components: { button: { radius: 4 } } })
    assert.deepEqual(loaded.ignored, ['styles.theme', 'styles.components.button.color', 'styles.components.slider'])
  }
  for (const exchange of [react, vue]) {
    assert.deepEqual(exchange.importStyles('{', 'react', readReact), { error: 'syntax' })
    assert.deepEqual(exchange.importStyles('{"format":"component-styles","version":3}', 'react', readReact), {
      error: 'version',
    })
    const loaded = exchange.importStyles(
      JSON.stringify({
        format: 'component-styles',
        version: 1,
        styles: { global: { radius: 'calc(1px)' }, components: { card: { focusWidth: 2, gap: 4 } } },
      }),
      'react',
      readReact,
    )
    assert.deepEqual(loaded.styles, { components: { card: { gap: 4 } } })
    assert.deepEqual(loaded.ignored, ['styles.global.radius', 'styles.components.card.focusWidth'])
  }
})
