import { ref } from 'vue'

export type ToastTone = 'info' | 'success' | 'warning' | 'danger'

/** A button in the toast: running it also closes the toast. */
export interface ToastAction {
  label: string
  run: () => void
}

export interface ToastOptions {
  /** How long the toast stays, in milliseconds; 0 keeps it until it is closed. */
  durationMs?: number
  action?: ToastAction
}

export interface Toast {
  id: number
  text: string
  tone: ToastTone
  action?: ToastAction
}

// One list for the whole app: any component can push a toast, ToastHost draws them.
const toasts = ref<Toast[]>([])
let nextId = 1

// The time left to each toast, and its running timer: hovering a toast pauses it.
const clocks = new Map<number, { left: number; startedAt: number; timer?: number }>()

function dismiss(id: number) {
  const clock = clocks.get(id)
  if (clock?.timer !== undefined) window.clearTimeout(clock.timer)
  clocks.delete(id)
  toasts.value = toasts.value.filter((toast) => toast.id !== id)
}

function start(id: number) {
  const clock = clocks.get(id)
  if (!clock || clock.timer !== undefined) return
  clock.startedAt = Date.now()
  clock.timer = window.setTimeout(() => dismiss(id), clock.left)
}

/** Stops a toast's clock, while the pointer or the focus is on it. */
function pause(id: number) {
  const clock = clocks.get(id)
  if (!clock || clock.timer === undefined) return
  window.clearTimeout(clock.timer)
  clock.timer = undefined
  clock.left = Math.max(clock.left - (Date.now() - clock.startedAt), 1000)
}

/** Starts it again with the time it had left. */
function resume(id: number) {
  start(id)
}

/**
 * Shows a toast and gives its id. The third argument is the duration in milliseconds, or options:
 * `durationMs` and an `action` button. A toast with an action stays longer by default.
 */
function notify(text: string, tone: ToastTone = 'info', options: number | ToastOptions = {}) {
  const { durationMs, action } = typeof options === 'number' ? { durationMs: options, action: undefined } : options
  const id = nextId++
  toasts.value = [...toasts.value, { id, text, tone, action }]
  const duration = durationMs ?? (action ? 8000 : 4000)
  if (duration > 0) {
    clocks.set(id, { left: duration, startedAt: Date.now() })
    start(id)
  }
  return id
}

function runAction(toast: Toast) {
  toast.action?.run()
  dismiss(toast.id)
}

export function useToasts() {
  return { toasts, notify, dismiss, pause, resume, runAction }
}
