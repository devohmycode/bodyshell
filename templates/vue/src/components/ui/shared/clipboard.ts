// Copies a text and says so for a moment: `copied` turns true, then false
// again, so that a button swaps its sign and a live region speaks.
import { onBeforeUnmount, ref, type Ref } from 'vue'

/** Where the clipboard of the page is out of reach: a field, selected and copied. */
function copyThroughField(text: string) {
  const field = document.createElement('textarea')
  field.value = text
  field.setAttribute('readonly', '')
  field.style.position = 'fixed'
  field.style.opacity = '0'
  const previous = document.activeElement
  document.body.append(field)
  field.select()
  let done = false
  try {
    done = document.execCommand('copy')
  } catch {
    done = false
  }
  field.remove()
  if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true })
  return done
}

export function useCopied(resetAfter = 1600): {
  copied: Ref<boolean>
  copy: (text: string) => void
  failed: Ref<boolean>
} {
  const copied = ref(false)
  const failed = ref(false)
  let timer: number | undefined
  let latest = 0

  onBeforeUnmount(() => {
    latest++
    window.clearTimeout(timer)
  })

  async function copy(text: string) {
    const request = ++latest
    let done = true
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      // An older request must never overwrite the new text via the fallback.
      if (request !== latest) return
      done = copyThroughField(text)
    }
    if (request !== latest) return
    copied.value = done
    failed.value = !done
    window.clearTimeout(timer)
    timer = window.setTimeout(() => {
      copied.value = false
      failed.value = false
    }, resetAfter)
  }

  return { copied, copy, failed }
}
