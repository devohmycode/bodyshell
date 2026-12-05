// The uploads of a component: a queue (uploads.ts) that lives as long as it does, and its files to
// render.
import { onScopeDispose, shallowRef, type ShallowRef } from 'vue'
import { createUploads, type SendFile, type UploadItem, type UploadRules, type Uploads } from './uploads'

/**
 * A queue of uploads for the life of the component, with its files. The sendings under way stop
 * when the component leaves.
 */
export function useUploads(
  send: SendFile<File>,
  options?: { rules?: UploadRules, concurrent?: number },
): Uploads<File> & { items: ShallowRef<UploadItem[]> } {
  const queue = createUploads(send, options)
  const items = shallowRef(queue.getItems())
  const leave = queue.subscribe(() => {
    items.value = queue.getItems()
  })
  onScopeDispose(() => {
    leave()
    for (const item of queue.getItems()) queue.cancel(item.id)
  })
  return { ...queue, items }
}
