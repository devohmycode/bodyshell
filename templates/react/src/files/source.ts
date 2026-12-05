// Where the file browser reads folders: the disk, in the Electron shell; a
// folder the user picks, in a Chromium browser; nowhere, in other browsers.
import { browserSource } from "./browserSource.ts";
// @bodyshell:if desktop
import { electronSource, filesBridge } from "./electronSource.ts";
// @bodyshell:end
import type { FileSource } from "./types.ts";

export function fileSource(): FileSource | null {
  // @bodyshell:if desktop
  if (filesBridge() !== undefined) return electronSource;
  // @bodyshell:end
  return browserSource.available ? browserSource : null;
}
