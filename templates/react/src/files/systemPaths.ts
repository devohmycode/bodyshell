// Splitting system paths into their folders, for the path bar and the Up
// button: Windows paths (C:\Users\me, \\server\share\folder) and Unix paths
// (/home/me).
import type { Crumb } from "./types.ts";

interface SplitPath {
  readonly root: string;
  readonly separator: string;
  readonly parts: ReadonlyArray<string>;
}

export function splitPath(path: string): SplitPath {
  if (/^[a-z]:([\\/]|$)/i.test(path) || path.startsWith("\\\\")) {
    const normal = path.replace(/\//g, "\\");
    const unc = /^(\\\\[^\\]+\\[^\\]+)\\?(.*)$/.exec(normal);
    const root = unc ? `${unc[1]}\\` : `${normal.slice(0, 2).toUpperCase()}\\`;
    const rest = unc ? (unc[2] ?? "") : normal.slice(3);
    return { root, separator: "\\", parts: rest.split("\\").filter(Boolean) };
  }
  return { root: "/", separator: "/", parts: path.split("/").filter(Boolean) };
}

export function systemCrumbs(path: string): Array<Crumb> {
  const { root, separator, parts } = splitPath(path);
  return [
    { name: root.length > 1 ? root.replace(/\\$/, "") : root, path: root },
    ...parts.map((name, index) => ({
      name,
      path: root + parts.slice(0, index + 1).join(separator),
    })),
  ];
}

export function systemParent(path: string): string | null {
  const { root, separator, parts } = splitPath(path);
  return parts.length > 0 ? root + parts.slice(0, -1).join(separator) : null;
}
