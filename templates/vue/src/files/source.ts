// Which source reads the folders: the desktop shell's commands when the app runs in Tauri, else the browser's File
// System Access API when the browser has it, else none (the page says so).

// @bodyshell:if desktop
import { isTauri } from '@/platform/window'
import { tauriSource } from './tauriSource'
// @bodyshell:end
import { browserSource } from './browserSource'
import type { FileSource } from './types'

export function fileSource(): FileSource | null {
  // @bodyshell:if desktop
  if (isTauri) return tauriSource
  // @bodyshell:end
  return browserSource.available ? browserSource : null
}
