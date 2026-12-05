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
  document.body.append(field)
  field.select()
  let done = false
  try {
    done = document.execCommand('copy')
  }
  catch {
    done = false
  }
  field.remove()
  return done
}

export function useCopied(resetAfter = 1600): { copied: Ref<boolean>, copy: (text: string) => void } {
  const copied = ref(false)
  let timer: number | undefined

  onBeforeUnmount(() => window.clearTimeout(timer))

  function say() {
    copied.value = true
    window.clearTimeout(timer)
    timer = window.setTimeout(() => {
      copied.value = false
    }, resetAfter)
  }

  function copy(text: string) {
    const clipboard = navigator.clipboard as Clipboard | undefined
    if (clipboard === undefined) {
      if (copyThroughField(text)) say()
      return
    }
    clipboard.writeText(text).then(say, () => {
      if (copyThroughField(text)) say()
    })
  }

  return { copied, copy }
}
