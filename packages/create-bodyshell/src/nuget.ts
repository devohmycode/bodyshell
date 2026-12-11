// NuGet packages (.NET), as far as components need them: the packages a project file (`.csproj`) references, the
// versions Directory.Packages.props sets for them under central package management, the packages a component's
// blocks add to both, and the packages a project lacks. Each item is read from one line
// (`<PackageReference Include="Name" Version="1.2.3" />`), which is how templates and `dotnet add package` write them.
// NuGet compares package names without regard to case.

import type { PackageDef } from './manifest.js';

/** The file that sets the versions of a project's packages under central package management. */
export const PACKAGES_PROPS = 'Directory.Packages.props';

const ITEM = /^\s*<(PackageReference|PackageVersion)\b([^>]*?)\/?>\s*(?:<!--.*-->\s*)?$/;

/** A package as one line of a project file names it, with the element that holds it. */
export interface NugetItem {
  element: 'PackageReference' | 'PackageVersion';
  name: string;
  /** Version, or VersionOverride of a reference; none when central package management sets it. */
  version?: string;
}

const attr = (attrs: string, name: string) => new RegExp(`(?:^|\\s)${name}\\s*=\\s*"([^"]*)"`).exec(attrs)?.[1];

/** The package a line holds, or null. */
export function parseNugetLine(line: string): NugetItem | null {
  const m = ITEM.exec(line);
  const name = m ? attr(m[2]!, 'Include') : undefined;
  if (!m || !name) return null;
  const version = attr(m[2]!, 'Version') ?? attr(m[2]!, 'VersionOverride');
  return { element: m[1] as NugetItem['element'], name, ...(version ? { version } : {}) };
}

export const nugetKey = (name: string) => name.toLowerCase();

/** The packages of these elements in a project file or Directory.Packages.props, by their name in lower case. */
export function nugetItems(text: string, element: NugetItem['element']): Map<string, NugetItem> {
  const out = new Map<string, NugetItem>();
  for (const line of text.split(/\r?\n/)) {
    const item = parseNugetLine(line);
    if (item?.element === element) out.set(nugetKey(item.name), item);
  }
  return out;
}

/** Whether Directory.Packages.props turns central package management on. */
export function centrallyManaged(props: string | null): boolean {
  return !!props && /<ManagePackageVersionsCentrally>\s*true\s*<\/ManagePackageVersionsCentrally>/i.test(props);
}

/**
 * A version with the MSBuild properties it names (`$(AvaloniaVersion)`) replaced by their value, as the first of these
 * files that sets them writes it (`<AvaloniaVersion>12.1.4</AvaloniaVersion>`); a property none sets is left as it is.
 */
export function expandProperties(version: string, files: (string | null)[]): string {
  return version.replace(/\$\(([A-Za-z_][A-Za-z0-9_.-]*)\)/g, (whole, name: string) => {
    for (const text of files) {
      const value = text && new RegExp(`<${name.replace(/\./g, '\\.')}(?:\\s[^>]*)?>([^<]*)</${name.replace(/\./g, '\\.')}>`).exec(text)?.[1]?.trim();
      if (value) return value;
    }
    return whole;
  });
}

/**
 * The version a project asks for of a package: its reference's own (Version, VersionOverride), else the one
 * Directory.Packages.props sets, with the MSBuild properties it names read from either file. Undefined when the project
 * does not reference it; null when nothing sets a version.
 */
export function requestedVersion(csproj: string, props: string | null, name: string): string | null | undefined {
  const ref = nugetItems(csproj, 'PackageReference').get(nugetKey(name));
  if (!ref) return undefined;
  const version = ref.version ?? (props ? nugetItems(props, 'PackageVersion').get(nugetKey(name))?.version : undefined);
  return version ? expandProperties(version, [csproj, props]) : null;
}

/** The items of the blocks marked for each component (`@bodyshell:if component:<name>`, the condition alone). */
export function componentNugetItems(text: string): Map<string, NugetItem[]> {
  const out = new Map<string, NugetItem[]>();
  const stack: (string | null)[] = [];
  for (const line of text.split(/\r?\n/)) {
    const open = /@bodyshell:if\s+(.+?)\s*(?:-->)?\s*$/.exec(line);
    if (open) {
      stack.push(/^component:([a-z][a-z0-9-]*)$/.exec(open[1]!)?.[1] ?? null);
      continue;
    }
    if (/@bodyshell:end\b/.test(line)) {
      stack.pop();
      continue;
    }
    if (/@bodyshell:else\b/.test(line)) {
      stack[stack.length - 1] = null;
      continue;
    }
    const owner = stack.at(-1);
    const item = owner ? parseNugetLine(line) : null;
    if (owner && item) out.set(owner, [...(out.get(owner) ?? []), item]);
  }
  return out;
}

/**
 * The packages each component's blocks add, from its blocks of the project files (references) and of
 * Directory.Packages.props (versions): a reference takes its version from its own line, else from the component's
 * PackageVersion. A version with no reference is a package too, so that `check` names it.
 */
export function componentNugetPackages(projects: string[], props: string[]): Map<string, PackageDef[]> {
  const refs = new Map<string, NugetItem[]>();
  const versions = new Map<string, NugetItem[]>();
  const gather = (into: Map<string, NugetItem[]>, texts: string[]) => {
    for (const text of texts) for (const [c, items] of componentNugetItems(text)) into.set(c, [...(into.get(c) ?? []), ...items]);
  };
  gather(refs, projects);
  gather(versions, props);
  const out = new Map<string, PackageDef[]>();
  for (const c of new Set([...refs.keys(), ...versions.keys()])) {
    const set = new Map((versions.get(c) ?? []).filter((i) => i.element === 'PackageVersion').map((i) => [nugetKey(i.name), i]));
    const deps: PackageDef[] = [];
    for (const r of (refs.get(c) ?? []).filter((i) => i.element === 'PackageReference')) {
      deps.push({ name: r.name, version: r.version ?? set.get(nugetKey(r.name))?.version ?? '' });
      set.delete(nugetKey(r.name));
    }
    for (const v of set.values()) deps.push({ name: v.name, version: v.version ?? '' });
    out.set(c, deps);
  }
  return out;
}

/** A package as `check` names it. */
export function nugetLine(dep: PackageDef): string {
  return dep.version ? `${dep.name} ${dep.version}` : `${dep.name} (no version)`;
}

/** Whether two packages are the same name at the same version. */
export function sameNuget(a: PackageDef, b: PackageDef): boolean {
  return nugetKey(a.name) === nugetKey(b.name) && a.version.replace(/\s+/g, '') === b.version.replace(/\s+/g, '');
}

/**
 * A line added after the last line of this element, with its indentation, or in an ItemGroup of its own before
 * `</Project>`. Null when the file has no `</Project>`.
 */
function insert(text: string, element: NugetItem['element'], lines: string[]): string | null {
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const all = text.split(/\r?\n/);
  const last = all.reduce((at, l, i) => (parseNugetLine(l)?.element === element ? i : at), -1);
  if (last >= 0) {
    const indent = /^\s*/.exec(all[last]!)![0];
    all.splice(last + 1, 0, ...lines.map((l) => indent + l));
    return all.join(eol);
  }
  const close = all.findLastIndex((l) => /^\s*<\/Project>/.test(l));
  if (close < 0) return null;
  const unit = /^([ \t]+)</m.exec(text)?.[1] ?? '  ';
  const before = close > 0 && all[close - 1]!.trim() ? [''] : [];
  all.splice(close, 0, ...before, `${unit}<ItemGroup>`, ...lines.map((l) => unit + unit + l), `${unit}</ItemGroup>`);
  return all.join(eol);
}

const escapeXml = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/**
 * A project file, and Directory.Packages.props when it manages the versions, with the packages they lack: a
 * PackageReference in the project file, its Version there, or a PackageVersion in Directory.Packages.props when that
 * file manages them (one it already sets is left as it is). A package the project already references is left alone.
 * Null when a file has no `</Project>` to add to.
 */
export function addNugetPackages(csproj: string, props: string | null, deps: PackageDef[]): { csproj: string; props: string | null; added: string[] } | null {
  const central = centrallyManaged(props);
  const refs = nugetItems(csproj, 'PackageReference');
  const missing = deps.filter((d) => !refs.has(nugetKey(d.name)));
  if (!missing.length) return { csproj, props, added: [] };
  const line = (d: PackageDef) => `<PackageReference Include="${escapeXml(d.name)}"${central ? '' : ` Version="${escapeXml(d.version)}"`} />`;
  const project = insert(csproj, 'PackageReference', missing.map(line));
  if (project === null) return null;
  let central2 = props;
  if (central && props !== null) {
    const set = nugetItems(props, 'PackageVersion');
    const unset = missing.filter((d) => !set.has(nugetKey(d.name)));
    if (unset.length) {
      central2 = insert(props, 'PackageVersion', unset.map((d) => `<PackageVersion Include="${escapeXml(d.name)}" Version="${escapeXml(d.version)}" />`));
      if (central2 === null) return null;
    }
  }
  return { csproj: project, props: central2, added: missing.map((d) => d.name) };
}
