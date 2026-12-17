// Resolve a surface request against the shared contract and check its text over a busy background.
// Pure functions without a DOM, clock or file access. The reference page inlines this module.

const black = [0, 0, 0]
const white = [1, 1, 1]
const own = (object, key) => object !== null && typeof object === 'object' && Object.hasOwn(object, key)
const within = range => value => Number.isInteger(value) && value >= range.min && value <= range.max
const mix = (top, bottom, alpha) => bottom.map((value, i) => top[i] * alpha + value * (1 - alpha))
const effects = ['opacity', 'blur', 'grain']

/** WCAG relative luminance of an sRGB colour whose first three channels run from 0 to 1. */
export function luminance([r, g, b]) {
  const linear = v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)
}

export function contrast(a, b) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (light + 0.05) / (dark + 0.05)
}

/**
 * Lowest contrast of `text` on `fill` drawn at `opacity` percent over any backdrop, with grain at `grain`
 * percent in either direction. Pure black and pure white bound every busy background, blurred or not.
 */
export function worstContrast(fill, text, opacity, grain = 0) {
  let lowest = Infinity
  for (const backdrop of [black, white]) {
    const shown = mix(fill, backdrop, opacity / 100)
    for (const noise of [black, white]) lowest = Math.min(lowest, contrast(mix(noise, shown, grain / 100), text))
  }
  return lowest
}

/** The lowest whole opacity from which the text stays readable up to 100 percent, or undefined. */
export function readableOpacity(fill, text, grain, ratio) {
  if (worstContrast(fill, text, 100, grain) < ratio) return undefined
  let opacity = 100
  while (opacity > 0 && worstContrast(fill, text, opacity - 1, grain) >= ratio) opacity--
  return opacity
}

// Bring the material's own settings back inside its ranges after a change of material.
function settle(out, materials) {
  for (const key of effects) {
    const range = materials[out.material][key]
    if (!within(range)(out[key])) out[key] = range.default
  }
}

/**
 * Resolve the effective rendering of one surface. `request` holds the chosen settings, `conditions` the
 * names of the fallback conditions that hold and `colors` the `fill`, `text` and `secondary` colours of the
 * surface's pair. Invalid and foreign settings are discarded. Returns undefined for an unknown surface.
 */
export function resolve(contract, surface, request = {}, conditions = [], colors = undefined) {
  if (!own(contract.surfaces, surface)) return undefined
  const { materials, settings, surfaces } = contract
  const base = surfaces[surface]
  const pick = (key, valid, fallback) => (own(request, key) && valid(request[key]) ? request[key] : fallback)
  const named = choices => value => choices.includes(value)
  const material = pick('material', value => typeof value === 'string' && own(materials, value),
    settings.material.default)
  const out = { surface, level: base.level, pair: base.pair, material }
  for (const key of effects) out[key] = pick(key, within(materials[material][key]), materials[material][key].default)
  out.shadow = pick('shadow', named(settings.shadow.enum), base.shadow)
  out.borderWidth = pick('borderWidth', within(settings.borderWidth), base.borderWidth)
  out.borderRole = pick('borderRole', named(settings.borderRole.enum), settings.borderRole.default)
  if (own(base, 'scrim')) out.scrim = pick('scrim', within(settings.scrim), base.scrim)

  const reasons = []
  const holding = new Set(conditions)
  for (const rule of contract.fallbacks) {
    if (!holding.has(rule.when) || (rule.materials && !rule.materials.includes(out.material))) continue
    const changes = Object.entries(rule.set).filter(([key, value]) => own(out, key) && out[key] !== value)
    if (changes.length === 0) continue
    for (const [key, value] of changes) out[key] = value
    settle(out, materials)
    reasons.push(rule.when)
  }

  if (colors && out.material !== 'opaque') {
    const floor = readableOpacity(colors.fill, colors.text, out.grain, contract.contrast)
    if (floor === undefined || floor > materials[out.material].opacity.max) {
      out.material = 'opaque'
      settle(out, materials)
      reasons.push('contrast')
    } else if (out.opacity < floor) {
      out.opacity = floor
      reasons.push('contrast')
    }
  }
  if (out.shadow === 'none' && out.borderWidth < settings.borderWidth.fallback) {
    out.borderWidth = settings.borderWidth.fallback
  }
  const readable = colors
    ? worstContrast(colors.fill, colors.secondary, out.opacity, out.grain) >= contract.contrast
    : out.material === 'opaque'
  out.secondaryRole = readable ? 'text-muted' : 'text'
  out.reasons = reasons
  return out
}

const shadows = {
  none: 'none',
  low: '0 1px 2px rgb(0 0 0 / 0.14), 0 1px 3px rgb(0 0 0 / 0.1)',
  raised: '0 16px 40px rgb(0 0 0 / 0.28), 0 4px 12px rgb(0 0 0 / 0.16)',
}
const rgb = ([r, g, b, a = 1], alpha = 1) =>
  `rgb(${[r, g, b].map(v => Math.round(v * 255)).join(' ')} / ${+(a * alpha).toFixed(3)})`

/**
 * The reference page's CSS for a resolved surface. `colors` holds `fill`, `text`, `secondary`, `border`
 * and `strong` (the text role used for a high-contrast edge). A toolkit uses its own shadows and noise.
 */
export function css(resolved, colors) {
  const border = resolved.borderRole === 'text' ? colors.strong : colors.border
  return {
    background: rgb(colors.fill, resolved.opacity / 100),
    backdropFilter: resolved.blur > 0 ? `blur(${resolved.blur}px)` : 'none',
    grain: String(resolved.grain / 100),
    boxShadow: shadows[resolved.shadow],
    border: resolved.borderWidth > 0 ? `${resolved.borderWidth}px solid ${rgb(border)}` : 'none',
    color: rgb(colors.text),
    secondary: rgb(resolved.secondaryRole === 'text' ? colors.text : colors.secondary),
    scrim: resolved.scrim === undefined ? undefined : `rgb(0 0 0 / ${resolved.scrim / 100})`,
  }
}
