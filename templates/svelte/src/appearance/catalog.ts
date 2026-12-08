import type { BlendMode, BuiltinMediaId, MediaKind } from './types'

/** Font families offered before the installed fonts are listed; "" is the system font. */
export const FONT_CHOICES: string[] = ['', 'Segoe UI', 'Arial', 'Verdana', 'Tahoma', 'Georgia']

/** Blend modes in menu groups; their names are messages under `blend`. */
export const BLEND_GROUPS: BlendMode[][] = [
  ['normal'],
  ['darken', 'multiply', 'color-burn'],
  ['lighten', 'screen', 'color-dodge', 'plus-lighter'],
  ['overlay', 'soft-light', 'hard-light'],
  ['difference', 'exclusion'],
  ['color', 'luminosity'],
]

/** Accent colours offered as swatches; the first one is the default. Any other colour can be picked too. */
export const ACCENTS = [
  '#6b8694',
  '#4a7bd0',
  '#3f9488',
  '#5a9a63',
  '#c08a3e',
  '#c45a72',
  '#8268c4',
]

/**
 * The hue (degrees) and saturation (percent) of a #rrggbb colour. The theme sets the lightness, so that one
 * accent reads well on both the light and the dark theme.
 */
export function hueAndSaturation(hex: string): { hue: number, saturation: number } {
  const value = Number.parseInt(hex.slice(1), 16)
  const red = ((value >> 16) & 255) / 255
  const green = ((value >> 8) & 255) / 255
  const blue = (value & 255) / 255
  const max = Math.max(red, green, blue)
  const min = Math.min(red, green, blue)
  const delta = max - min
  const lightness = (max + min) / 2
  if (delta === 0) return { hue: 0, saturation: 0 }
  const saturation = delta / (1 - Math.abs(2 * lightness - 1))
  let hue: number
  if (max === red) hue = ((green - blue) / delta) % 6
  else if (max === green) hue = (blue - red) / delta + 2
  else hue = (red - green) / delta + 4
  return { hue: Math.round((hue * 60 + 360) % 360), saturation: Math.round(saturation * 100) }
}

export const TINTS = [
  '#7f97a3',
  '#6f8f86',
  '#8d7f6a',
  '#7d8794',
  '#6e8aa0',
  '#8a786c',
  '#748a78',
  '#857f8d',
]

/** The face of the swatch that opens the colour picker: a wheel of tints. */
export const CUSTOM_SWATCH = `conic-gradient(${[TINTS[0], TINTS[2], TINTS[1], TINTS[4], TINTS[0]].join(', ')})`

/** Built-in backgrounds; `name` is kept with a choice, the shown name is a message under `media.names`. */
export const BUILTIN_MEDIA: { id: BuiltinMediaId, name: string, kind: MediaKind }[] = [
  { id: 'brume', name: 'Mist', kind: 'image' },
  { id: 'lueur', name: 'Glow', kind: 'image' },
  { id: 'braise', name: 'Ember', kind: 'image' },
  { id: 'foret', name: 'Forest', kind: 'image' },
  { id: 'aquarelle', name: 'Watercolor', kind: 'image' },
]

const mediaCache = new Map<string, string>()

export function isBuiltinMedia(id: string): id is BuiltinMediaId {
  return BUILTIN_MEDIA.some(item => item.id === id)
}

export function builtinMediaUrl(id: string, width = 1280, height = 720): string {
  const key = `${id}:${width}x${height}`
  const cached = mediaCache.get(key)
  if (cached) return cached

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) return ''

  paintBuiltin(context, isBuiltinMedia(id) ? id : 'brume', width, height)
  const url = canvas.toDataURL('image/jpeg', 0.82)
  mediaCache.set(key, url)
  return url
}

function paintBuiltin(
  context: CanvasRenderingContext2D,
  id: BuiltinMediaId,
  width: number,
  height: number,
) {
  const base = context.createLinearGradient(0, 0, 0, height)
  base.addColorStop(0, '#6d7882')
  base.addColorStop(0.42, '#3c4450')
  base.addColorStop(1, '#171c24')
  context.fillStyle = base
  context.fillRect(0, 0, width, height)

  const glow = context.createRadialGradient(
    width * 0.5,
    height * 0.02,
    20,
    width * 0.5,
    height * 0.08,
    width * 0.62,
  )
  glow.addColorStop(0, 'rgba(214, 224, 230, 0.95)')
  glow.addColorStop(0.28, 'rgba(150, 166, 176, 0.55)')
  glow.addColorStop(1, 'rgba(40, 48, 58, 0)')
  context.fillStyle = glow
  context.fillRect(0, 0, width, height)

  if (id === 'lueur') wash(context, width, height, '#d7e4ea', 0.34, 0.5, 0)
  if (id === 'braise') wash(context, width, height, '#c47a52', 0.28, 0.62, 0.72)
  if (id === 'foret') wash(context, width, height, '#6f8f78', 0.3, 0.28, 0.38)
  if (id === 'aquarelle') {
    wash(context, width, height, '#7f92ae', 0.24, 0.22, 0.24)
    wash(context, width, height, '#b7a38a', 0.18, 0.74, 0.3)
  }
}

function wash(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  color: string,
  alpha: number,
  x: number,
  y: number,
) {
  const gradient = context.createRadialGradient(
    width * x,
    height * y,
    10,
    width * x,
    height * y,
    width * 0.48,
  )
  gradient.addColorStop(0, withAlpha(color, alpha))
  gradient.addColorStop(1, withAlpha(color, 0))
  context.fillStyle = gradient
  context.fillRect(0, 0, width, height)
}

function withAlpha(hex: string, alpha: number): string {
  const value = Number.parseInt(hex.slice(1), 16)
  const red = (value >> 16) & 255
  const green = (value >> 8) & 255
  const blue = value & 255
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`
}

let noiseUrl = ''

export function noiseTextureUrl(): string {
  if (noiseUrl) return noiseUrl

  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const context = canvas.getContext('2d')
  if (!context) return ''

  const image = context.createImageData(256, 256)
  for (let index = 0; index < image.data.length; index += 4) {
    const value = Math.random() * 255
    image.data[index] = value
    image.data[index + 1] = value
    image.data[index + 2] = value
    image.data[index + 3] = 128
  }
  context.putImageData(image, 0, 0)
  noiseUrl = canvas.toDataURL()
  return noiseUrl
}
