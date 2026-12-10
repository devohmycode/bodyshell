// The kind of a file by its extension, and the icon of each kind. Add an
// extension to its kind here.
import {
  FileArchiveIcon,
  FileCodeIcon,
  FileCogIcon,
  FileIcon,
  FileImageIcon,
  FileMusicIcon,
  FileSpreadsheetIcon,
  FileTextIcon,
  FileVideoCameraIcon,
  FolderIcon,
  type LucideIcon,
  PresentationIcon,
} from "lucide-react";

import type { FileEntry, FileKind } from "./types.ts";

const EXTENSIONS: Readonly<Record<Exclude<FileKind, "folder" | "other">, ReadonlyArray<string>>> = {
  image: ["png", "jpg", "jpeg", "gif", "webp", "bmp", "svg", "ico", "tif", "tiff", "heic", "avif"],
  video: ["mp4", "mkv", "mov", "avi", "webm", "wmv", "m4v", "mpg", "mpeg"],
  audio: ["mp3", "wav", "flac", "ogg", "m4a", "aac", "wma", "opus"],
  archive: ["zip", "rar", "7z", "tar", "gz", "bz2", "xz", "tgz", "zst", "iso"],
  code: [
    "js",
    "ts",
    "tsx",
    "jsx",
    "mjs",
    "cjs",
    "vue",
    "rs",
    "cs",
    "py",
    "go",
    "java",
    "kt",
    "c",
    "h",
    "cpp",
    "hpp",
    "swift",
    "rb",
    "php",
    "lua",
    "luau",
    "sh",
    "ps1",
    "bat",
    "css",
    "scss",
    "html",
    "xml",
    "json",
    "yaml",
    "yml",
    "toml",
    "sql",
    "axaml",
    "xaml",
    "csproj",
    "sln",
    "slnx",
  ],
  text: ["txt", "md", "markdown", "log", "ini", "cfg", "conf", "csv", "tsv", "env", "rtf"],
  document: ["doc", "docx", "odt", "pages"],
  spreadsheet: ["xls", "xlsx", "ods", "numbers"],
  presentation: ["ppt", "pptx", "odp", "key"],
  pdf: ["pdf"],
  program: ["exe", "msi", "app", "dmg", "deb", "rpm", "appimage", "apk", "dll", "so", "dylib"],
};

const BY_EXTENSION = new Map<string, FileKind>(
  Object.entries(EXTENSIONS).flatMap(([kind, list]) => list.map((extension) => [extension, kind as FileKind] as const)),
);

export function extensionOf(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : "";
}

export function kindOf(entry: Pick<FileEntry, "name" | "isFolder">): FileKind {
  return entry.isFolder ? "folder" : (BY_EXTENSION.get(extensionOf(entry.name)) ?? "other");
}

/** Kinds whose first lines the preview shows. */
export const isTextual = (kind: FileKind): boolean => kind === "text" || kind === "code";

const ICONS: Readonly<Record<FileKind, LucideIcon>> = {
  folder: FolderIcon,
  image: FileImageIcon,
  video: FileVideoCameraIcon,
  audio: FileMusicIcon,
  archive: FileArchiveIcon,
  code: FileCodeIcon,
  text: FileTextIcon,
  document: FileTextIcon,
  spreadsheet: FileSpreadsheetIcon,
  presentation: PresentationIcon,
  pdf: FileTextIcon,
  program: FileCogIcon,
  other: FileIcon,
};

export const iconOf = (kind: FileKind): LucideIcon => ICONS[kind];
