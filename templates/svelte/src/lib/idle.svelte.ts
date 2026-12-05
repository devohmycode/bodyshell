// Whether the user has left the app alone for a while, or hidden it: videos pause then (see the settings).
// One watcher for the whole app, started when this module loads.

const IDLE_AFTER_MS = 12000

const activity = $state({ idle: false, hidden: document.hidden })
let timer = 0

function markActive() {
  activity.idle = false
  window.clearTimeout(timer)
  timer = window.setTimeout(() => {
    activity.idle = true
  }, IDLE_AFTER_MS)
}

markActive()
for (const eventName of ['pointerdown', 'keydown', 'wheel']) {
  window.addEventListener(eventName, markActive, { passive: true })
}
document.addEventListener('visibilitychange', () => {
  activity.hidden = document.hidden
})

/** True when the app has been idle for a while or is hidden. */
export function isAway(): boolean {
  return activity.idle || activity.hidden
}
