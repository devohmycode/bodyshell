import { components, readStylePreferences, type StylePreferences } from "./componentStyles.ts";

// A file of component styles that another app can read, whatever its stack. The shared
// vocabulary travels in `styles`. A stack's own settings travel in `stack` and only an app
// of that stack applies them. Every value is checked against a list: none is ever read as
// CSS, a file, a URL or code.
export const EXCHANGE_FORMAT = "component-styles";
export const EXCHANGE_VERSION = 1;
/** Larger files are refused before they are parsed. */
export const EXCHANGE_LIMIT = 64 * 1024;

export type StackSettings = Record<string, string | null>;
export type ExchangeError = "size" | "syntax" | "format" | "version" | "unsafe";
export interface ExchangeImport<S extends StackSettings = StackSettings> {
  styles: StylePreferences;
  /** This stack's settings, each one valid here. */
  settings: S;
  /** Where each discarded entry was, as `styles.components.button.radius`. */
  ignored: string[];
  /** Settings of another stack, never applied here. Its name is null when unreadable. */
  foreign?: { stack: string | null; keys: string[] };
}

const STACK = /^[a-z][a-z0-9-]{0,31}$/;
// Code or a reference to another resource, anywhere in the file, refuses the whole file.
const UNSAFE = /<\s*script|javascript:|vbscript:|url\s*\(|@import|expression\s*\(|https?:|data:|file:|\/\//i;
// Property names that only scripts use.
const SCRIPT_KEY = /^(?:script|javascript|expression|import|on[a-z]+)$/i;
// The deepest a valid file goes: file, styles, components, a component, a value.
const DEPTH = 5;
const TOP = ["format", "version", "styles", "stack"];

function record(value: unknown): Record<string, unknown> | undefined {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

// Stops at the limit, so a deeply nested file never exhausts the stack.
function deeper(value: unknown, limit: number): boolean {
  if (typeof value !== "object" || value === null) return false;
  if (limit === 0) return true;
  return Object.values(value).some((item) => deeper(item, limit - 1));
}

function unsafe(value: unknown): boolean {
  if (typeof value === "string") return UNSAFE.test(value);
  if (typeof value !== "object" || value === null) return false;
  return Object.entries(value).some(([key, item]) => UNSAFE.test(key) || SCRIPT_KEY.test(key) || unsafe(item));
}

// A key from the file is shown as text only, shortened.
const short = (key: string) => (key.length > 40 ? key.slice(0, 39) + "…" : key);

function dropped(raw: unknown, kept: object | undefined, path: string): string[] {
  if (raw === undefined) return [];
  const entries = record(raw);
  if (!entries) return [path];
  return Object.keys(entries)
    .filter((key) => !kept || !Object.hasOwn(kept, key))
    .map((key) => path + "." + short(key));
}

export function exportStyles(styles: StylePreferences, stack: string, settings: StackSettings): string {
  const file = {
    format: EXCHANGE_FORMAT,
    version: EXCHANGE_VERSION,
    styles: readStylePreferences(styles),
    stack: { name: stack, settings },
  };
  return JSON.stringify(file, null, 2) + "\n";
}

/** Reads a file made by any stack. `readSettings` keeps the valid settings of this stack only. */
export function importStyles<S extends StackSettings>(
  text: string,
  stack: string,
  readSettings: (raw: Record<string, unknown>) => S,
): ExchangeImport<S | Record<string, never>> | { error: ExchangeError } {
  if (text.length > EXCHANGE_LIMIT) return { error: "size" };
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { error: "syntax" };
  }
  const file = record(parsed);
  const version = file?.["version"];
  if (!file || file["format"] !== EXCHANGE_FORMAT || typeof version !== "number" || !Number.isInteger(version))
    return { error: "format" };
  if (version > EXCHANGE_VERSION) return { error: "version" };
  if (version < 1) return { error: "format" };
  // The styles, their two levels and each known component are objects; a file without them is refused
  // rather than read as "no customisation".
  const raw = record(file["styles"]);
  const known: readonly string[] = components;
  const rawComponents = raw?.["components"];
  const levels = [raw?.["global"], rawComponents, file["stack"]];
  if (
    !raw ||
    levels.some((level) => level !== undefined && !record(level)) ||
    Object.entries(record(rawComponents) ?? {}).some(([name, style]) => known.includes(name) && !record(style))
  )
    return { error: "format" };
  if (deeper(file, DEPTH)) return { error: "format" };
  if (unsafe(file)) return { error: "unsafe" };

  const ignored = Object.keys(file)
    .filter((key) => !TOP.includes(key))
    .map(short);
  const styles = readStylePreferences(raw);
  for (const key of Object.keys(raw))
    if (key !== "global" && key !== "components") ignored.push("styles." + short(key));
  ignored.push(...dropped(raw["global"], styles.global, "styles.global"));
  for (const [name, style] of Object.entries(record(rawComponents) ?? {})) {
    const path = "styles.components." + short(name);
    if (!known.includes(name)) ignored.push(path);
    else ignored.push(...dropped(style, styles.components?.[name as keyof typeof styles.components], path));
  }

  const section = record(file["stack"]);
  const rawSettings = record(section?.["settings"]) ?? {};
  const result: ExchangeImport<S | Record<string, never>> = { styles, settings: {}, ignored };
  if (section?.["name"] === stack) {
    result.settings = readSettings(rawSettings);
    ignored.push(...dropped(rawSettings, result.settings, "stack.settings"));
  } else if (section) {
    const name = section["name"];
    result.foreign = {
      stack: typeof name === "string" && STACK.test(name) ? name : null,
      keys: Object.keys(rawSettings).map(short),
    };
  }
  return result;
}
