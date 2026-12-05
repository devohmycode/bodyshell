// The uploads of a component: a queue (uploads.ts) that lives as long as it
// does, and its files to render.
import { useEffect, useState, useSyncExternalStore } from "react";

import { createUploads, type SendFile, type UploadItem, type UploadRules, type Uploads } from "./uploads.ts";

/**
 * A queue of uploads for the life of the component, with its files. `send`
 * and the options are read once, when the queue is made; the sendings under
 * way stop when the component leaves.
 */
export function useUploads(
  send: SendFile<File>,
  options?: { readonly rules?: UploadRules; readonly concurrent?: number },
): Uploads<File> & { readonly items: ReadonlyArray<UploadItem> } {
  const [queue] = useState(() => createUploads(send, options));
  const items = useSyncExternalStore(queue.subscribe, queue.getItems);
  useEffect(
    () => () => {
      for (const item of queue.getItems()) queue.cancel(item.id);
    },
    [queue],
  );
  return { ...queue, items };
}
