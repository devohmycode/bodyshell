// One list of toasts for the whole app: any component can push one with `notify()`, ToastHost draws them.

export type ToastTone = 'info' | 'success' | 'danger'

export interface Toast {
  id: number
  text: string
  tone: ToastTone
}

const list = $state<{ items: Toast[] }>({ items: [] })
let nextId = 1

/** The toasts on screen, oldest first. */
export function toasts(): Toast[] {
  return list.items
}

export function dismiss(id: number) {
  list.items = list.items.filter((toast) => toast.id !== id)
}

/** Shows a toast for `durationMs` (0 keeps it until it is closed); returns its id. */
export function notify(text: string, tone: ToastTone = 'info', durationMs = 4000): number {
  const id = nextId++
  list.items = [...list.items, { id, text, tone }]
  if (durationMs > 0) window.setTimeout(() => dismiss(id), durationMs)
  return id
}
