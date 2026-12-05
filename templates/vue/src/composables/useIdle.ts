import { onBeforeUnmount, onMounted, ref } from 'vue'

export function useIdle(timeoutMs = 12000) {
  const idle = ref(false)
  const hidden = ref(document.hidden)
  let timer = 0

  function markActive() {
    idle.value = false
    window.clearTimeout(timer)
    timer = window.setTimeout(() => {
      idle.value = true
    }, timeoutMs)
  }

  function onVisibility() {
    hidden.value = document.hidden
  }

  onMounted(() => {
    markActive()
    for (const eventName of ['pointerdown', 'keydown', 'wheel']) {
      window.addEventListener(eventName, markActive, { passive: true })
    }
    document.addEventListener('visibilitychange', onVisibility)
  })

  onBeforeUnmount(() => {
    window.clearTimeout(timer)
    for (const eventName of ['pointerdown', 'keydown', 'wheel']) {
      window.removeEventListener(eventName, markActive)
    }
    document.removeEventListener('visibilitychange', onVisibility)
  })

  return { idle, hidden }
}
