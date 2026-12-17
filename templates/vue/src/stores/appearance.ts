import { defineStore } from 'pinia'
import { followMotion, readMotion } from '@/motion'
import { computed, ref, watch } from 'vue'
import { createAppearanceState, isPageId, OVERLAY_KEYS, STORAGE_KEY } from '@/appearance/defaults'
import { followSurfaceLimit, surfaceLimit } from '@/surfaceLimit'
// @bodyshell:if styles
import { themeStyles } from '@/appearance/defaults'
import { readStylePreferences } from '@/appearance/componentStyles'
import { componentStyleSheet } from '@/appearance/componentStyleSheet'
import { readSurfaceEffects, surfacePainter } from '@/surfaceEffects'
// @bodyshell:end
import type {
  AppearanceState,
  BlendMode,
  DriveStyle,
  IconTheme,
  MediaRef,
  OverlayKey,
  PageId,
  ThemeMode,
} from '@/appearance/types'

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
      motion: readMotion(parsed.motion),
      effectsEnabled: parsed.effectsEnabled !== false,
      // @bodyshell:if styles
      componentStyles: readStylePreferences(parsed.componentStyles),
      surfaceEffects: readSurfaceEffects(parsed.surfaceEffects),
      // @bodyshell:end
      // A page saved by an earlier version may no longer exist.
      page: isPageId(parsed.page) ? parsed.page : defaults.page,
      uiFont: typeof parsed.uiFont === 'string' ? parsed.uiFont : defaults.uiFont,
      bannerMedia: { ...defaults.bannerMedia, ...parsed.bannerMedia },
      filters: { ...defaults.filters, ...parsed.filters },
      overlays: {
        ...defaults.overlays,
        ...Object.fromEntries(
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
        ),
      },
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

export const useAppearanceStore = defineStore('appearance', () => {
  const state = ref<AppearanceState>(readState())
  const installedFonts = ref<string[]>([])
  /** Message key of the last font error, or empty. */
  const fontError = ref('')
  const mediaDialog = ref<MediaDialog>(null)
  const blendPreview = ref<BlendMode | null>(null)
  /** Message key of the last import error, or empty. */
  const mediaError = ref('')

  const overlayKey = computed<OverlayKey>(() => (state.value.sameSettings ? 'shared' : state.value.page))

  const activeOverlay = computed(() => {
    const overlay = state.value.overlays[overlayKey.value]
    if (!blendPreview.value) return overlay
    return { ...overlay, blend: blendPreview.value }
  })

  const system = window.matchMedia('(prefers-color-scheme: dark)')
  const dark = ref(system.matches)
  // @bodyshell:if styles
  const applyStyles = componentStyleSheet(document.documentElement)
  // @bodyshell:end
  const resolvedTheme = computed<'dark' | 'light'>(() => {
    if (state.value.theme !== 'system') return state.value.theme
    return dark.value ? 'dark' : 'light'
  })

  function patchOverlay(partial: Partial<AppearanceState['overlays'][OverlayKey]>) {
    const key = overlayKey.value
    state.value.overlays[key] = { ...state.value.overlays[key], ...partial }
  }

  function setPage(page: PageId) {
    state.value.page = page
  }

  function setSection(section: string) {
    state.value.section = section
  }

  /** True where the browser can list the fonts installed on the device. */
  const canListFonts = typeof window.queryLocalFonts === 'function'

  async function loadInstalledFonts() {
    fontError.value = ''
    try {
      const fonts = (await window.queryLocalFonts?.()) ?? []
      installedFonts.value = [...new Set(fonts.map((font) => font.family))].sort((left, right) =>
        left.localeCompare(right),
      )
    } catch {
      fontError.value = 'appearance.fontsDenied'
    }
  }

  function resetEffects() {
    const defaults = createAppearanceState()
    state.value.effectsEnabled = defaults.effectsEnabled
    // @bodyshell:if styles
    state.value.surfaceEffects = defaults.surfaceEffects
    // @bodyshell:end
    state.value.sameSettings = defaults.sameSettings
    state.value.pauseOverlayVideo = defaults.pauseOverlayVideo
    state.value.pauseBannerVideo = defaults.pauseBannerVideo
    state.value.overlays = defaults.overlays
  }

  function resetFilters() {
    state.value.filters = createAppearanceState().filters
  }

  function openMediaDialog(target: Exclude<MediaDialog, null>) {
    mediaError.value = ''
    mediaDialog.value = target
  }

  function closeMediaDialog() {
    mediaDialog.value = null
  }

  function applyMedia(media: MediaRef) {
    if (mediaDialog.value === 'banner') state.value.bannerMedia = media
    else patchOverlay({ media })
    closeMediaDialog()
  }

  function cycleBuiltin(target: 'overlay' | 'banner') {
    const order = ['brume', 'lueur', 'braise', 'foret', 'aquarelle']
    const names: Record<string, string> = {
      brume: 'Mist',
      lueur: 'Glow',
      braise: 'Ember',
      foret: 'Forest',
      aquarelle: 'Watercolor',
    }
    const current = target === 'banner' ? state.value.bannerMedia.id : state.value.overlays[overlayKey.value].media.id
    const next = order[(Math.max(order.indexOf(current), 0) + 1) % order.length] ?? 'brume'
    const media: MediaRef = {
      source: 'builtin',
      id: next,
      name: names[next] ?? 'Mist',
      kind: 'image',
    }
    if (target === 'banner') state.value.bannerMedia = media
    else patchOverlay({ media })
  }

  async function importFile(file: File) {
    const kind = file.type.startsWith('video/') ? 'video' : 'image'
    const limit = kind === 'video' ? 8_000_000 : 1_800_000
    if (!file.type.startsWith('image/') && !file.type.startsWith('video/')) {
      mediaError.value = 'media.errors.notMedia'
      return
    }
    if (file.size > limit) {
      mediaError.value = kind === 'video' ? 'media.errors.videoTooBig' : 'media.errors.imageTooBig'
      return
    }

    applyMedia({
      source: 'custom',
      id: crypto.randomUUID(),
      name: file.name,
      kind,
      url: await readFile(file),
    })
  }

  const paintTheme = followMotion()
  // @bodyshell:if styles
  const paintSurfaces = surfacePainter(document.documentElement)
  const adjustedOpacity = ref<number | null>(null)
  // @bodyshell:end
  const effectLimit = ref(surfaceLimit())
  const effectsVisible = computed(() => state.value.effectsEnabled && !effectLimit.value)
  followSurfaceLimit(() => {
    effectLimit.value = surfaceLimit()
    paint()
  })
  let shown: ThemeMode | undefined

  function applyThemeClass() {
    const changed = shown !== undefined && shown !== resolvedTheme.value
    shown = resolvedTheme.value
    paintTheme(state.value.motion, changed, paint)
  }

  function paint() {
    const root = document.documentElement
    root.classList.toggle('dark', resolvedTheme.value === 'dark')
    // @bodyshell:if styles
    applyStyles(
      { theme: themeStyles[resolvedTheme.value], preferences: state.value.componentStyles },
      resolvedTheme.value,
    )
    adjustedOpacity.value = paintSurfaces(state.value.surfaceEffects, state.value.effectsEnabled, resolvedTheme.value)
    // @bodyshell:end
    // The stylesheet draws the frost of the prompt input (styles/frost.css).
    root.toggleAttribute('data-prompt-frost', effectsVisible.value && state.value.promptFrost)
    root.style.setProperty('--dialog-blur', `${state.value.filters.dialogBlur}px`)
    if (state.value.uiFont) root.style.setProperty('--font-ui', `"${state.value.uiFont}"`)
    else root.style.removeProperty('--font-ui')
  }

  watch(
    state,
    (value) => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(value))
      } catch {
        // A private window or a full store still gets the selected styles for this session.
      }
      applyThemeClass()
    },
    { deep: true, immediate: true },
  )

  system.addEventListener('change', () => {
    dark.value = system.matches
    applyThemeClass()
  })

  return {
    state,
    installedFonts,
    fontError,
    canListFonts,
    mediaDialog,
    blendPreview,
    mediaError,
    overlayKey,
    activeOverlay,
    effectLimit,
    // @bodyshell:if styles
    adjustedOpacity,
    // @bodyshell:end
    effectsVisible,
    resolvedTheme,
    patchOverlay,
    setPage,
    setSection,
    loadInstalledFonts,
    resetEffects,
    resetFilters,
    openMediaDialog,
    closeMediaDialog,
    applyMedia,
    cycleBuiltin,
    importFile,
    setTheme: (theme: ThemeMode) => {
      state.value.theme = theme
    },
    setFont: (family: string) => {
      state.value.uiFont = family
    },
    setFolderIcons: (value: IconTheme) => {
      state.value.folderIcons = value
    },
    setFileIcons: (value: IconTheme) => {
      state.value.fileIcons = value
    },
    setDriveStyle: (value: DriveStyle) => {
      state.value.driveStyle = value
    },
    setBlendPreview: (value: BlendMode | null) => {
      blendPreview.value = value
    },
    selectPage: (value: string) => {
      if (isPageId(value)) state.value.page = value
    },
  }
})
