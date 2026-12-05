// The preload script of the app's windows, in their sandbox: it exposes one
// function per IPC channel, as `window.bodyshellDesktop`, and nothing else of
// Electron or Node. The main process checks each request.
import { contextBridge, ipcRenderer } from "electron";

import {
  DESKTOP_BRIDGE,
  DESKTOP_CHANNELS,
  type DesktopBridge,
} from "../src/desktopBridge.ts";
// @bodyshell:if files
import { FILES_BRIDGE, FILES_CHANNELS, type FilesBridge } from "../src/files/bridge.ts";
// @bodyshell:end

const bridge: DesktopBridge = {
  getInfo: () => ipcRenderer.invoke(DESKTOP_CHANNELS.getInfo),
  setTheme: (theme) => ipcRenderer.invoke(DESKTOP_CHANNELS.setTheme, theme),
};

contextBridge.exposeInMainWorld(DESKTOP_BRIDGE, bridge);
// @bodyshell:if files

// The file browser's requests (electron/files.ts), as `window.bodyshellFiles`.
const files: FilesBridge = {
  home: () => ipcRenderer.invoke(FILES_CHANNELS.home),
  places: () => ipcRenderer.invoke(FILES_CHANNELS.places),
  drives: () => ipcRenderer.invoke(FILES_CHANNELS.drives),
  list: (path, showHidden) => ipcRenderer.invoke(FILES_CHANNELS.list, path, showHidden),
  readText: (path, maxBytes) => ipcRenderer.invoke(FILES_CHANNELS.readText, path, maxBytes),
  readImage: (path, maxBytes) => ipcRenderer.invoke(FILES_CHANNELS.readImage, path, maxBytes),
  open: (path) => ipcRenderer.invoke(FILES_CHANNELS.open, path),
};

contextBridge.exposeInMainWorld(FILES_BRIDGE, files);
// @bodyshell:end
