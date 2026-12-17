import type { MotionMode } from '../motion'
// @bodyshell:if styles
import type { StylePreferences } from './componentStyles'
import type { SurfaceEffects } from '../surfaceEffects'
// @bodyshell:end

export type ThemeMode = 'dark' | 'light' | 'system'

export type IconTheme = 'default' | 'outline' | 'filled'

export type PageId =
  | 'home'
  // @bodyshell:if files
  | 'files'
  // @bodyshell:end
  // @bodyshell:if gallery
  | 'components'
  // @bodyshell:end
  // New pages above (create-bodyshell new page).
  | 'settings'

export type OverlayKey = 'shared' | PageId

export type MediaKind = 'image' | 'video'

export type BlendMode =
  | 'normal'
  | 'darken'
  | 'multiply'
  | 'color-burn'
  | 'lighten'
  | 'screen'
  | 'color-dodge'
  | 'plus-lighter'
  | 'overlay'
  | 'soft-light'
  | 'hard-light'
  | 'difference'
  | 'exclusion'
  | 'color'
  | 'luminosity'

export type BlendTarget = 'ui' | 'fill'

export type DriveStyle = 'linearVertical' | 'linearHorizontal' | 'circular'

export type BuiltinMediaId = 'brume' | 'lueur' | 'braise' | 'foret' | 'aquarelle'

export interface MediaRef {
  source: 'builtin' | 'custom'
  id: string
  name: string
  kind: MediaKind
  /** Data URL for an imported file. Built-in media is drawn on demand. */
  url?: string
}

export interface OverlaySettings {
  blur: number
  opacity: number
  contrast: number
  brightness: number
  noise: number
  noiseScale: number
  blend: BlendMode
  blendTarget: BlendTarget
  tint: string
  media: MediaRef
}

export interface StyleFilters {
  brightness: number
  contrast: number
  dialogBlur: number
}

export interface AppearanceState {
  theme: ThemeMode
  motion: MotionMode
  // @bodyshell:if styles
  componentStyles: StylePreferences
  surfaceEffects: SurfaceEffects
  // @bodyshell:end
  /** CSS font-family of the interface. Empty string keeps the system font. */
  uiFont: string
  folderIcons: IconTheme
  fileIcons: IconTheme
  showBanner: boolean
  bannerMedia: MediaRef
  effectsEnabled: boolean
  sameSettings: boolean
  pauseOverlayVideo: boolean
  pauseBannerVideo: boolean
  /** Frost on the prompt input, from its corners (styles/frost.css). */
  promptFrost: boolean
  page: PageId
  overlays: Record<OverlayKey, OverlaySettings>
  filters: StyleFilters
  showDriveMeter: boolean
  driveStyle: DriveStyle
  section: string
}
