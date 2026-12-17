export type ThemeMode = 'dark' | 'light' | 'system'

export type PageId =
  | 'home'
  // @bodyshell:if gallery
  | 'components'
  // @bodyshell:end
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
  interactions: import('../interactions').Interactions
  theme: ThemeMode
  /** Accent colour as #rrggbb: its hue and saturation colour links, switches and sliders in both themes. */
  accent: string
  /** CSS font-family of the interface. Empty string keeps the system font. */
  uiFont: string
  showBanner: boolean
  bannerMedia: MediaRef
  effectsEnabled: boolean
  sameSettings: boolean
  pauseOverlayVideo: boolean
  pauseBannerVideo: boolean
  /** Whether the navigation rail shows the pages' names next to their icons. */
  navOpen: boolean
  page: PageId
  overlays: Record<OverlayKey, OverlaySettings>
  filters: StyleFilters
  section: string
}
