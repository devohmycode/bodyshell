// The appearance settings: read from the browser's storage at start, written back on every change, and applied
// to the page (theme, accent, font, dialog blur). Components read `appearance.state` and change it directly.

import { paintInteractions, readInteractions } from '../interactions'
import { hueAndSaturation } from '@/appearance/catalog'
import {
  createAppearanceState,
  isHexColor,
  isPageId,
  OVERLAY_KEYS,
  STORAGE_KEY,
} from '@/appearance/defaults'
import type {
  AppearanceState,
  BlendMode,
  MediaRef,
  OverlayKey,
  OverlaySettings,
  PageId,
} from '@/appearance/types'
import type { MessageKey } from '@/i18n/index.svelte'

type MediaDialog = 'overlay' | 'banner' | null

declare global {
  interface Window {
    /** Local Font Access API (Chromium), not yet in the DOM typings. */
    queryLocalFonts?: () => Promise<{ family: string }[]>
  }
}

function readState(): AppearanceState {
  const defaults = createAppearanceState()
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaults
    const parsed = JSON.parse(raw) as Partial<AppearanceState>
    return {
      ...defaults,
      ...parsed,
      interactions: readInteractions(parsed.interactions),
      // A page saved by an earlier version may no longer exist.
      page: isPageId(parsed.page) ? parsed.page : defaults.page,
      accent: isHexColor(parsed.accent) ? parsed.accent : defaults.accent,
      uiFont: typeof parsed.uiFont === 'string' ? parsed.uiFont : defaults.uiFont,
      bannerMedia: { ...defaults.bannerMedia, ...parsed.bannerMedia },
      filters: { ...defaults.filters, ...parsed.filters },
      overlays: Object.fromEntries(
        OVERLAY_KEYS.map((key) => [
          key,
          {
            ...defaults.overlays[key],
            ...parsed.overlays?.[key],
            media: {
              ...defaults.overlays[key].media,
              ...parsed.overlays?.[key]?.media,
            },
          },
        ]),
      ) as Record<OverlayKey, OverlaySettings>,
    }
  } catch {
    return defaults
  }
}

function readFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error ?? new Error('Cannot read the file'))
    reader.readAsDataURL(file)
  })
}

const darkQuery = window.matchMedia('(prefers-color-scheme: dark)')

class AppearanceStore {
  state = $state<AppearanceState>(readState())
  installedFonts = $state<string[]>([])
  /** Message key of the last font error, or empty. */
  fontError = $state<MessageKey | ''>('')
  mediaDialog = $state<MediaDialog>(null)
  blendPreview = $state<BlendMode | null>(null)
  /** Message key of the last import error, or empty. */
  mediaError = $state<MessageKey | ''>('')
  #systemDark = $state(darkQuery.matches)

  /** True where the browser can list the fonts installed on the device. */
  readonly canListFonts = typeof window.queryLocalFonts === 'function'

  /** The overlay settings being edited: the shared ones, or those of the page on screen. */
  overlayKey = $derived<OverlayKey>(this.state.sameSettings ? 'shared' : this.state.page)

  /** The overlay as drawn, with the blend mode being tried in the menu. */
  activeOverlay = $derived.by<OverlaySettings>(() => {
    const overlay = this.state.overlays[this.overlayKey]
    return this.blendPreview ? { ...overlay, blend: this.blendPreview } : overlay
  })

  resolvedTheme = $derived<'dark' | 'light'>(
    this.state.theme === 'system' ? (this.#systemDark ? 'dark' : 'light') : this.state.theme,
  )

  constructor() {
    darkQuery.addEventListener('change', (event) => {
      this.#systemDark = event.matches
    })
    $effect.root(() => {
      $effect(() => {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state))
        } catch {
          // Storage can be off (private window, blocked site data): the settings hold until the app closes.
        }
        this.#apply()
      })
    })
  }

  #apply() {
    paintInteractions(this.state.interactions)
    const root = document.documentElement
    root.classList.toggle('dark', this.resolvedTheme === 'dark')
    const { hue, saturation } = hueAndSaturation(this.state.accent)
    root.style.setProperty('--accent-h', String(hue))
    root.style.setProperty('--accent-s', `${saturation}%`)
    root.style.setProperty('--dialog-blur', `${this.state.filters.dialogBlur}px`)
    if (this.state.uiFont) root.style.setProperty('--font-ui', `"${this.state.uiFont}"`)
    else root.style.removeProperty('--font-ui')
  }

  patchOverlay = (partial: Partial<OverlaySettings>) => {
    const key = this.overlayKey
    this.state.overlays[key] = { ...this.state.overlays[key], ...partial }
  }

  setPage = (page: PageId) => {
    this.state.page = page
  }

  loadInstalledFonts = async () => {
    this.fontError = ''
    try {
      const fonts = (await window.queryLocalFonts?.()) ?? []
      this.installedFonts = [...new Set(fonts.map((font) => font.family))].sort((left, right) =>
        left.localeCompare(right),
      )
    } catch {
      this.fontError = 'appearance.fontsDenied'
    }
  }

  resetEffects = () => {
    const defaults = createAppearanceState()
    this.state.effectsEnabled = defaults.effectsEnabled
    this.state.sameSettings = defaults.sameSettings
    this.state.pauseOverlayVideo = defaults.pauseOverlayVideo
    this.state.pauseBannerVideo = defaults.pauseBannerVideo
    this.state.overlays = defaults.overlays
  }

  resetFilters = () => {
    this.state.filters = createAppearanceState().filters
  }

  openMediaDialog = (target: Exclude<MediaDialog, null>) => {
    this.mediaError = ''
    this.mediaDialog = target
  }

  closeMediaDialog = () => {
    this.mediaDialog = null
  }

  applyMedia = (media: MediaRef) => {
    if (this.mediaDialog === 'banner') this.state.bannerMedia = media
    else this.patchOverlay({ media })
    this.closeMediaDialog()
  }

  cycleBuiltin = (target: 'overlay' | 'banner') => {
    const order = ['brume', 'lueur', 'braise', 'foret', 'aquarelle']
    const names: Record<string, string> = {
      brume: 'Mist',
      lueur: 'Glow',
      braise: 'Ember',
      foret: 'Forest',
      aquarelle: 'Watercolor',
    }
    const current =
      target === 'banner'
        ? this.state.bannerMedia.id
        : this.state.overlays[this.overlayKey].media.id
    const next = order[(Math.max(order.indexOf(current), 0) + 1) % order.length] ?? 'brume'
    const media: MediaRef = {
      source: 'builtin',
      id: next,
      name: names[next] ?? 'Mist',
      kind: 'image',
    }
    if (target === 'banner') this.state.bannerMedia = media
    else this.patchOverlay({ media })
  }

  importFile = async (file: File) => {
    const kind = file.type.startsWith('video/') ? 'video' : 'image'
    const limit = kind === 'video' ? 8_000_000 : 1_800_000
    if (!file.type.startsWith('image/') && !file.type.startsWith('video/')) {
      this.mediaError = 'media.errors.notMedia'
      return
    }
    if (file.size > limit) {
      this.mediaError = kind === 'video' ? 'media.errors.videoTooBig' : 'media.errors.imageTooBig'
      return
    }

    this.applyMedia({
      source: 'custom',
      id: crypto.randomUUID(),
      name: file.name,
      kind,
      url: await readFile(file),
    })
  }
}

export const appearance = new AppearanceStore()
