// The file browser in the Electron shell: the main process reads the disk
// (electron/files.ts), through the bridge of the preload script.
import { FILES_BRIDGE, type FilesBridge } from "./bridge.ts";
import { systemCrumbs, systemParent } from "./systemPaths.ts";
import { FileError, type FileErrorCode, type FileSource } from "./types.ts";

/** Images larger than this are not previewed. */
const MAX_IMAGE_BYTES = 16 * 1024 * 1024;

type Host = Partial<Record<typeof FILES_BRIDGE, FilesBridge>>;

/** The bridge, in a window of the Electron shell; undefined elsewhere. */
export const filesBridge = (host: Host = globalThis as never): FilesBridge | undefined => host[FILES_BRIDGE];

// The main process fails with "missing: …", "denied: …" or another message,
// which Electron wraps in its own words.
function asFileError(error: unknown): FileError {
  const text = error instanceof Error ? error.message : String(error);
  const code = /\b(missing|denied): /.exec(text)?.[1] as FileErrorCode | undefined;
  return new FileError(code ?? "unknown", text);
}

async function call<T>(request: (bridge: FilesBridge) => Promise<T>): Promise<T> {
  const bridge = filesBridge();
  if (bridge === undefined) throw new FileError("unknown", "No desktop bridge.");
  try {
    return await request(bridge);
  } catch (error) {
    throw asFileError(error);
  }
}

export const electronSource: FileSource = {
  kind: "system",
  start: () => call((bridge) => bridge.home()),
  places: () => call((bridge) => bridge.places()),
  drives: () => call((bridge) => bridge.drives()),
  list: (path, showHidden) => call((bridge) => bridge.list(path, showHidden)),
  parent: systemParent,
  crumbs: systemCrumbs,
  readText: (path, maxBytes) => call((bridge) => bridge.readText(path, maxBytes)),
  async readImage(path) {
    const bytes = await call((bridge) => bridge.readImage(path, MAX_IMAGE_BYTES));
    return bytes === null ? null : new Blob([bytes as Uint8Array<ArrayBuffer>]);
  },
  open: (path) => call((bridge) => bridge.open(path)),
  reveal: (path) => call((bridge) => bridge.open(path)),
};
