/** The user's choice is persisted. Only the resolved mode goes on the document. */
export const motionModes = ['system', 'reduced', 'off'] as const
export type MotionMode = (typeof motionModes)[number]

export function readMotion(value: unknown): MotionMode {
  return value === 'reduced' || value === 'off' ? value : 'system'
}

export function resolveMotion(mode: MotionMode, reduce: boolean) {
  return mode === 'system' ? (reduce ? 'reduced' : 'full') : mode
}

// Only animate committed content. A new route, a modal or a resize wins immediately.
let fade: Animation | undefined

function interrupt() {
  fade?.cancel()
  fade = undefined
}

const modal = '[role="dialog"], [role="alertdialog"], [aria-modal="true"], dialog[open]'

// Keep the content readable throughout. Never transform a fixed descendant.
function fadeIn(host: HTMLElement) {
  const entrance = host.animate([{ opacity: 0.86 }, { opacity: 1 }], {
    id: 'ui-motion',
    duration: 200,
    easing: 'cubic-bezier(.16,1,.3,1)',
  })
  fade = entrance
  entrance.onfinish = () => {
    if (fade === entrance) fade = undefined
  }
}

export function revealPage(host: HTMLElement | null) {
  interrupt()
  if (!host || document.querySelector(modal)) return
  if (document.activeElement === document.body) host.focus({ preventScroll: true })
  if (document.documentElement.dataset['motion'] !== 'full' || document.visibilityState !== 'visible') return
  fadeIn(host)
}

/** One listener for the lifetime of the app. The palette is committed before its fade starts. */
export function followMotion() {
  const media = window.matchMedia('(prefers-reduced-motion: reduce)')
  let preference: MotionMode = 'system'
  window.addEventListener('resize', interrupt)
  document.addEventListener('focusin', (event) => {
    if (fade && event.target instanceof Element && event.target.closest(modal)) interrupt()
  })
  function apply() {
    const root = document.documentElement
    const next = resolveMotion(preference, media.matches)
    if (root.dataset['motion'] === next) return
    root.dataset['motion'] = next
    if (next === 'full') return
    interrupt()
    // CSS and Glass springs read data-motion. Only settle our own Web Animations here.
    for (const animation of document.getAnimations?.() ?? []) {
      if (animation.id !== 'ui-motion' || animation.playState === 'finished') continue
      if (animation.effect?.getComputedTiming().iterations === Infinity) animation.cancel()
      else animation.finish()
    }
  }
  media.addEventListener('change', apply)
  return (mode: MotionMode, changed: boolean, paint: () => void) => {
    preference = mode
    apply()
    if (changed) interrupt()
    paint()
    if (
      !changed ||
      document.querySelector(modal) ||
      document.documentElement.dataset['motion'] !== 'full' ||
      document.visibilityState !== 'visible'
    )
      return
    fadeIn(document.body)
  }
}
