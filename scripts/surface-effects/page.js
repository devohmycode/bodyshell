// Behaviour of the reference page. build.mjs inlines it after surfaces.mjs, in the same module script,
// so resolve, css and worstContrast are in scope. Everything the page shows comes from the embedded data.
const { contract, palettes } = JSON.parse(document.getElementById('data').textContent)
const surfaceNames = Object.keys(contract.surfaces)
const materialNames = Object.keys(contract.materials)
const titles = { card: 'Card', sidebar: 'Sidebar', dialog: 'Dialog' }
const rows = [
  { mode: 'light', busy: false, label: 'Light page' },
  { mode: 'dark', busy: false, label: 'Dark page' },
  { mode: 'light', busy: true, label: 'Busy background, light palette' },
  { mode: 'dark', busy: true, label: 'Busy background, dark palette' },
]
const busyWords = ['Quarterly report', 'Build 2041 passed', 'Photos', 'Invoice #88', 'Settings', 'Night mode',
  'Deploy to staging', 'Inbox 12', 'Weather 21°', 'Playlist']

const matches = query => typeof matchMedia === 'function' && matchMedia(query).matches
const detected = new Set()
if (!CSS.supports('backdrop-filter', 'blur(1px)') && !CSS.supports('-webkit-backdrop-filter', 'blur(1px)')) {
  detected.add('no-backdrop-blur')
}
if (matches('(prefers-reduced-transparency: reduce)')) detected.add('reduced-transparency')
if (matches('(forced-colors: active)') || matches('(prefers-contrast: more)')) detected.add('high-contrast')

const state = { stack: 'react', settings: {}, holding: new Set() }

function reset() {
  state.settings = {}
  for (const material of materialNames) {
    state.settings[material] = {}
    for (const [key, range] of Object.entries(contract.materials[material])) {
      if (range.min !== range.max) state.settings[material][key] = range.default
    }
  }
  for (const surface of surfaceNames) {
    const base = contract.surfaces[surface]
    state.settings[surface] = { shadow: base.shadow, borderWidth: base.borderWidth }
    if (base.scrim !== undefined) state.settings[surface].scrim = base.scrim
  }
  state.holding = new Set(detected)
}

function slider(group, key, range) {
  const id = `${group}-${key}`
  const value = state.settings[group][key]
  return `<label for="${id}">${key}</label>` +
    `<input type="range" id="${id}" data-group="${group}" data-key="${key}" min="${range.min}" ` +
    `max="${range.max}" step="1" value="${value}"><output for="${id}">${value}</output>`
}

function choice(group, key, values) {
  const id = `${group}-${key}`
  const options = values.map(value =>
    `<option${value === state.settings[group][key] ? ' selected' : ''}>${value}</option>`).join('')
  return `<label for="${id}">${key}</label><select id="${id}" data-group="${group}" data-key="${key}">` +
    `${options}</select><span></span>`
}

function controls() {
  const groups = materialNames.filter(material => Object.keys(state.settings[material]).length).map(material =>
    `<fieldset><legend>${material}</legend>` +
    Object.keys(state.settings[material]).map(key => slider(material, key, contract.materials[material][key])).join('') +
    '</fieldset>')
  for (const surface of surfaceNames) {
    const { settings } = contract
    let fields = choice(surface, 'shadow', settings.shadow.enum) + slider(surface, 'borderWidth', settings.borderWidth)
    if (state.settings[surface].scrim !== undefined) fields += slider(surface, 'scrim', settings.scrim)
    groups.push(`<fieldset><legend>${surface}</legend>${fields}</fieldset>`)
  }
  const boxes = contract.fallbacks.map(({ when }) => {
    const found = detected.has(when)
    return `<label class="check"><input type="checkbox" name="condition" value="${when}"` +
      `${state.holding.has(when) ? ' checked' : ''}${found ? ' disabled' : ''}> ${when}` +
      `${found ? ' <em>(detected)</em>' : ''}</label>`
  }).join('')
  const stacks = Object.keys(palettes).map(stack =>
    `<option value="${stack}"${stack === state.stack ? ' selected' : ''}>${stack}</option>`).join('')
  document.getElementById('controls').innerHTML =
    `<fieldset><legend>Palette</legend><label for="stack">template</label>` +
    `<select id="stack">${stacks}</select><span></span>` +
    `<button type="button" id="reset">Reset</button></fieldset>` +
    groups.join('') + `<fieldset class="conditions"><legend>Conditions</legend>${boxes}</fieldset>`
}

const paint = ([r, g, b]) => `rgb(${[r, g, b].map(v => Math.round(v * 255)).join(' ')})`

function colorsFor(mode, surface) {
  const palette = palettes[state.stack][mode]
  const pair = palette.pairs[contract.surfaces[surface].pair]
  return { fill: pair.fill, text: pair.text, secondary: palette.secondary, border: palette.border, strong: palette.strong }
}

function surfaceHtml(resolved, colors) {
  const style = css(resolved, colors)
  const edge = resolved.surface === 'sidebar' ? 'border-inline-end' : 'border'
  const rules = [`background:${style.background}`, `backdrop-filter:${style.backdropFilter}`,
    `-webkit-backdrop-filter:${style.backdropFilter}`, `box-shadow:${style.boxShadow}`, `${edge}:${style.border}`,
    `color:${style.color}`, `--grain:${style.grain}`, `--secondary:${style.secondary}`]
  return `<div class="surface ${resolved.surface}" style="${rules.join(';')}">` +
    `<strong>${titles[resolved.surface]}</strong><span class="secondary">Secondary text</span></div>`
}

function stat(resolved, colors) {
  const ratio = worstContrast(colors.fill, colors.text, resolved.opacity, resolved.grain).toFixed(1)
  const parts = [`${resolved.surface}: ${resolved.material} ${resolved.opacity}%`]
  if (resolved.blur) parts.push(`blur ${resolved.blur}`)
  if (resolved.grain) parts.push(`grain ${resolved.grain}`)
  parts.push(`shadow ${resolved.shadow}`, `border ${resolved.borderWidth} (${resolved.borderRole})`)
  if (resolved.scrim !== undefined) parts.push(`scrim ${resolved.scrim}`)
  parts.push(`text ${ratio}:1`, `secondary ${resolved.secondaryRole}`)
  if (resolved.reasons.length) parts.push(`fallback ${resolved.reasons.join(', ')}`)
  return `<li>${parts.join(' · ')}</li>`
}

function draw() {
  const holding = [...state.holding]
  document.getElementById('view').innerHTML = rows.map(row => {
    const palette = palettes[state.stack][row.mode]
    const backdrop = '<div class="backdrop" aria-hidden="true">' +
      (row.busy ? busyWords.map((word, i) => `<span class="word w${i % 4}">${word}</span>`).join('') : '') + '</div>'
    const cells = materialNames.map(material => {
      const shown = {}
      for (const surface of surfaceNames) {
        const colors = colorsFor(row.mode, surface)
        const request = { material, ...state.settings[material], ...state.settings[surface] }
        shown[surface] = { colors, resolved: resolve(contract, surface, request, holding, colors) }
      }
      const html = name => surfaceHtml(shown[name].resolved, shown[name].colors)
      const scrim = css(shown.dialog.resolved, shown.dialog.colors).scrim
      const scene = (kind, label, inner) =>
        `<div class="scene ${kind}${row.busy ? ' busy' : ''}" style="background:${paint(palette.background)}" ` +
        `role="img" aria-label="${label}, ${material}, ${row.label.toLowerCase()}">${backdrop}${inner}</div>`
      const stats = surfaceNames.map(name => stat(shown[name].resolved, shown[name].colors)).join('')
      return `<figure class="cell"><figcaption>${material}</figcaption>` +
        scene('page', 'Sidebar and card', html('sidebar') + html('card')) +
        scene('layer', 'Card behind a dialog', html('card') + `<div class="scrim" style="background:${scrim}"></div>` +
          html('dialog')) +
        `<ul class="stats">${stats}</ul></figure>`
    }).join('')
    return `<section class="row"><h2>${row.label}</h2><div class="cells">${cells}</div></section>`
  }).join('')
}

const form = document.getElementById('controls')
form.addEventListener('input', event => {
  const target = event.target
  if (target.id === 'stack') state.stack = target.value
  else if (target.name === 'condition') {
    if (target.checked) state.holding.add(target.value)
    else state.holding.delete(target.value)
  } else if (target.dataset.group) {
    const value = target.type === 'range' ? Number(target.value) : target.value
    state.settings[target.dataset.group][target.dataset.key] = value
    if (target.nextElementSibling?.tagName === 'OUTPUT') target.nextElementSibling.value = String(value)
  }
  draw()
})
form.addEventListener('click', event => {
  if (event.target.id !== 'reset') return
  reset()
  controls()
  draw()
})

reset()
controls()
draw()
