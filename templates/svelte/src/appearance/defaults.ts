import { defaults } from '../interactions'
import type { AppearanceState, MediaRef, OverlayKey, OverlaySettings, PageId } from './types'

/** Where the settings are kept in the browser's storage; the app's own name keeps two apps apart. */
export const STORAGE_KEY = 'bodyshell-ui.appearance'

/** Pages of the app. Each one can carry its own overlay settings. */
export const PAGE_IDS: PageId[] = [
  'home',
  // @bodyshell:if gallery
  'components',
  // @bodyshell:end
  'settings',
]

export const OVERLAY_KEYS: OverlayKey[] = ['shared', ...PAGE_IDS]

export function builtinMedia(id = 'brume', name = 'Mist'): MediaRef {
  return {
    source: 'builtin',
    id,
    name,
    kind: 'image',
  }
}

export function createOverlay(media = builtinMedia()): OverlaySettings {
  return {
    blur: 64,
    opacity: 15,
    contrast: 100,
    brightness: 100,
    noise: 5,
    noiseScale: 0.5,
    blend: 'normal',
    blendTarget: 'ui',
    tint: '#7f97a3',
    media,
  }
}

export function createAppearanceState(): AppearanceState {
  const overlays = Object.fromEntries(OVERLAY_KEYS.map((key) => [key, createOverlay()])) as Record<
    OverlayKey,
    OverlaySettings
  >

  overlays.home = {
    ...createOverlay(),
    blur: 32,
    opacity: 8,
  }

  return {
    interactions: { ...defaults },
    theme: 'dark',
    accent: '#6b8694',
    uiFont: '',
    showBanner: true,
    bannerMedia: builtinMedia('lueur', 'Glow'),
    effectsEnabled: true,
    sameSettings: true,
    pauseOverlayVideo: true,
    pauseBannerVideo: true,
    navOpen: false,
    page: 'settings',
    overlays,
    filters: {
      brightness: 100,
      contrast: 100,
      dialogBlur: 8,
    },
    section: 'appearance',
  }
}

export function isPageId(value: unknown): value is PageId {
  return typeof value === 'string' && (PAGE_IDS as string[]).includes(value)
}

/** Whether a value is a colour as #rrggbb. */
export function isHexColor(value: unknown): value is string {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)
}
