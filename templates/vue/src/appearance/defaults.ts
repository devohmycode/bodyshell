import type { AppearanceState, MediaRef, OverlayKey, OverlaySettings, PageId } from './types'
// @bodyshell:if styles
import type { ComponentStyles } from './componentStyles'
import { readSurfaceEffects } from '../surfaceEffects'

export const themeStyles: Record<'light' | 'dark', ComponentStyles> = { light: {}, dark: {} }
// @bodyshell:end

export const STORAGE_KEY = 'bodyshell-ui.appearance'
/** A group of panels keeps its layout under this key, followed by its own name (components/ui/ResizablePanels.vue). */
export const PANELS_KEY = 'bodyshell-ui.panels'
// @bodyshell:if generate
/** The generation queue keeps its jobs under this key, so that a reload resumes them (components/ui/shared/job-queue.ts). */
export const JOBS_KEY = 'bodyshell-ui.jobs'
// @bodyshell:end

/** Pages of the app. Each one can carry its own overlay settings. */
export const PAGE_IDS: PageId[] = [
  'home',
  // @bodyshell:if files
  'files',
  // @bodyshell:end
  // @bodyshell:if gallery
  'components',
  // @bodyshell:end
  'settings',
  // New pages above (create-bodyshell new page).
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
    theme: 'dark',
    motion: 'system',
    // @bodyshell:if styles
    componentStyles: {},
    surfaceEffects: readSurfaceEffects(),
    // @bodyshell:end
    uiFont: '',
    folderIcons: 'default',
    fileIcons: 'default',
    showBanner: true,
    bannerMedia: builtinMedia('lueur', 'Glow'),
    effectsEnabled: true,
    sameSettings: true,
    pauseOverlayVideo: true,
    pauseBannerVideo: true,
    promptFrost: false,
    page: 'settings',
    overlays,
    filters: {
      brightness: 100,
      contrast: 100,
      dialogBlur: 8,
    },
    showDriveMeter: true,
    driveStyle: 'linearVertical',
    section: 'appearance',
  }
}

export function isPageId(value: unknown): value is PageId {
  return typeof value === 'string' && (PAGE_IDS as string[]).includes(value)
}
