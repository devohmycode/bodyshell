// The design tokens of a template, read from its theme files: each colour with its value in light and in dark,
// where it is set, and the pairs of a text and what it stands on, whose contrast must stay readable. A template may
// add the edges of its controls, which must be seen, and its badges, written over a wash of their own colour.
//
// `create-bodyshell tokens` writes them into each template as tokens.json (the Design Tokens Community Group
// format, the dark value and the place of each token under $extensions) and docs/tokens.md. A project made
// from the template keeps both; `create-bodyshell verify` reads its theme files again and checks its pairs:
// below 3:1 fails, below 4.5:1 warns, as the gpui-ce template's own server does. An edge only has to reach 3:1.

import { existsSync, readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { TemplateError } from './errors.js';
import type { Manifest } from './manifest.js';
import { localStacks } from './source.js';

// ---------------------------------------------------------------- the manifest's description

export interface TokensDef {
  /** How the theme is written: CSS custom properties, XAML resources (Avalonia or WinUI), JSON with comments, Rust palette functions, or Dart constants. */
  format: 'css' | 'axaml' | 'json' | 'rust' | 'dart';
  /** The theme file (css, axaml, rust, dart). */
  file?: string;
  /** One file per mode (json). */
  files?: { light: string; dark: string };
  /** json: the group that holds the tokens ("tokens"); names and `{references}` are relative to it. */
  root?: string;
  /** css: the light and dark rules (":root", ".dark"); axaml: the theme dictionaries' keys ("Light", "Dark"; WinUI's dark one is "Default"); rust: the palette functions ("light", "dark"); dart: the names of the constants ("light", "dark"). */
  light?: string;
  dark?: string;
  /** What a token is for, by name; tokens without one are listed too. */
  roles?: Record<string, string>;
  /** The names every stack shares (background, surface, text, text-muted, accent, success, warning, danger, border) and the token each one is. */
  common?: Record<string, string>;
  /** A text and what it stands on, by token: their contrast must stay readable. */
  pairs?: [string, string][];
  /** The edge of a control, what the control stands on, and the fill the edge is drawn over when it has one, by token: the edge must be seen there. */
  edges?: ([string, string] | [string, string, string])[];
  /** A badge's ink and what the badge stands on, by token: the ink is read over a wash of itself (`wash`). */
  badges?: [string, string][];
  /** How much of its ink a badge has behind its text, from 0 to 1. */
  wash?: number;
  /** What a translucent background is seen over, in each mode: a token or a colour. */
  over?: { light: string; dark: string };
}

export const FAIL_BELOW = 3;
export const WARN_BELOW = 4.5;
const EXTENSION = 'dev.bodyshell';

// ---------------------------------------------------------------- colours

export interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

const unit = (x: number) => Math.min(1, Math.max(0, x));
const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const number = (s: string, percent?: string) => (percent ? Number(s) / 100 : Number(s));

function hexColor(hex: string, argb: boolean): Rgba | null {
  const h = hex.replace(/^#|^0x/i, '');
  if (!/^[0-9a-f]+$/i.test(h) || ![3, 4, 6, 8].includes(h.length)) return null;
  const full = h.length <= 4 ? [...h].map((c) => c + c).join('') : h;
  const bytes = full.match(/../g)!.map((b) => parseInt(b, 16) / 255);
  if (bytes.length === 3) return { r: bytes[0]!, g: bytes[1]!, b: bytes[2]!, a: 1 };
  return argb ? { r: bytes[1]!, g: bytes[2]!, b: bytes[3]!, a: bytes[0]! } : { r: bytes[0]!, g: bytes[1]!, b: bytes[2]!, a: bytes[3]! };
}

function fromOklch(l: number, c: number, h: number, a: number): Rgba {
  const rad = (h * Math.PI) / 180;
  const A = c * Math.cos(rad);
  const B = c * Math.sin(rad);
  const l_ = (l + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m_ = (l - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s_ = (l - 0.0894841775 * A - 1.291485548 * B) ** 3;
  const lin = [
    4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
    -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
    -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
  ].map((x) => toGamma(unit(x)));
  return { r: lin[0]!, g: lin[1]!, b: lin[2]!, a };
}

function fromHsl(h: number, s: number, l: number, a: number): Rgba {
  const k = (n: number) => (n + h / 30) % 12;
  const f = (n: number) => l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return { r: f(0), g: f(8), b: f(4), a };
}

/** A colour as CSS, XAML (`argb`) or a theme file writes it, or null when it is not one this reads. */
export function parseColor(text: string, o: { argb?: boolean } = {}): Rgba | null {
  const t = text.trim().toLowerCase();
  if (t === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
  if (t.startsWith('#')) return hexColor(t, o.argb === true);
  const alpha = (s?: string, p?: string) => (s === undefined ? 1 : number(s, p));
  let m = /^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)(?:deg)?\s*(?:\/\s*([\d.]+)(%?))?\s*\)$/.exec(t);
  if (m) return fromOklch(number(m[1]!, m[2]), Number(m[3]), Number(m[4]), alpha(m[5], m[6]));
  m = /^hsla?\(\s*([\d.]+)(?:deg)?[\s,]+([\d.]+)%[\s,]+([\d.]+)%\s*(?:[,/]\s*([\d.]+)(%?))?\s*\)$/.exec(t);
  if (m) return fromHsl(Number(m[1]), Number(m[2]) / 100, Number(m[3]) / 100, alpha(m[4], m[5]));
  // A bare triplet, as the Vue template keeps its colours: "220 14% 96%".
  m = /^([\d.]+)\s+([\d.]+)%\s+([\d.]+)%$/.exec(t);
  if (m) return fromHsl(Number(m[1]), Number(m[2]) / 100, Number(m[3]) / 100, 1);
  m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)\s*(?:[,/]\s*([\d.]+)(%?))?\s*\)$/.exec(t);
  if (m) return { r: Number(m[1]) / 255, g: Number(m[2]) / 255, b: Number(m[3]) / 255, a: alpha(m[4], m[5]) };
  return null;
}

export function toHex(c: Rgba): string {
  const b = (x: number) => Math.round(unit(x) * 255).toString(16).padStart(2, '0');
  return `#${b(c.r)}${b(c.g)}${b(c.b)}${c.a < 1 ? b(c.a) : ''}`;
}

/** A colour laid over another, as a screen shows it. */
function over(top: Rgba, bottom: Rgba): Rgba {
  const a = top.a + bottom.a * (1 - top.a);
  if (a === 0) return { r: 0, g: 0, b: 0, a: 0 };
  const mix = (t: number, b: number) => (t * top.a + b * bottom.a * (1 - top.a)) / a;
  return { r: mix(top.r, bottom.r), g: mix(top.g, bottom.g), b: mix(top.b, bottom.b), a };
}

const luminance = (c: Rgba) => 0.2126 * toLinear(c.r) + 0.7152 * toLinear(c.g) + 0.0722 * toLinear(c.b);

/** The WCAG contrast of two opaque colours. */
export function contrast(a: Rgba, b: Rgba): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x! + 0.05) / (y! + 0.05);
}

// ---------------------------------------------------------------- reading theme files

/** A value as the file writes it, and the line where it does. */
interface Written {
  text: string;
  line: number;
}

interface Read {
  /** Names in the order the file gives them. */
  names: string[];
  light: Map<string, Written>;
  dark: Map<string, Written>;
  /** Turns a written value of a mode into a colour, following references; null when it cannot. */
  color: (mode: 'light' | 'dark', name: string) => Rgba | null;
}

const lineAt = (text: string, index: number) => text.slice(0, index).split('\n').length;

/** CSS custom properties of two rules; the dark rule overrides the light one. */
function readCss(text: string, lightSel: string, darkSel: string): Read {
  const rules = new Map<string, Map<string, Written>>();
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    if (text.startsWith('/*', i)) {
      i = text.indexOf('*/', i + 2) + 1 || text.length;
      continue;
    }
    if (text[i] === '{') {
      if (depth === 0) {
        const selector = text.slice(start, i).replace(/\/\*[\s\S]*?\*\//g, '').trim().split(/[;}]/).pop()!.trim();
        const end = (() => {
          let d = 0;
          for (let j = i; j < text.length; j++) {
            if (text[j] === '{') d++;
            else if (text[j] === '}' && --d === 0) return j;
          }
          return text.length;
        })();
        if (selector === lightSel || selector === darkSel) {
          const decls = rules.get(selector) ?? new Map<string, Written>();
          const body = text.slice(i + 1, end);
          for (const m of body.matchAll(/(--[\w-]+)\s*:\s*([^;}]+)/g)) decls.set(m[1]!, { text: m[2]!.trim(), line: lineAt(text, i + 1 + m.index!) });
          rules.set(selector, decls);
        }
        i = end;
        start = end + 1;
        continue;
      }
      depth++;
    }
  }
  const light = rules.get(lightSel) ?? new Map<string, Written>();
  const dark = rules.get(darkSel) ?? new Map<string, Written>();
  const value = (mode: 'light' | 'dark', name: string, seen = new Set<string>()): string | null => {
    const w = (mode === 'dark' ? dark.get(name) : undefined) ?? light.get(name);
    if (!w || seen.has(name)) return null;
    seen.add(name);
    return w.text.replace(/var\(\s*(--[\w-]+)\s*(?:,\s*([^)]*))?\)/g, (_all, ref: string, fallback?: string) => value(mode, ref, seen) ?? fallback ?? '');
  };
  return {
    names: [...new Set([...light.keys(), ...dark.keys()])],
    light,
    dark,
    color: (mode, name) => {
      const v = value(mode, name);
      return v === null ? null : parseColor(v.replace(/^hsl\(\s*([\d.]+\s+[\d.]+%\s+[\d.]+%)\s*\)$/, '$1'));
    },
  };
}

/**
 * Brushes and colours of a XAML file, Avalonia's or WinUI's: those of the light and dark theme dictionaries, and those
 * outside any theme dictionary for both. Another theme's dictionary (WinUI's HighContrast) is left out.
 */
function readAxaml(text: string, lightKey: string, darkKey: string): Read {
  const themes = [...text.matchAll(/<ResourceDictionary\s+x:Key="([\w.]+)"\s*>/g)].map((m) => ({ key: m[1]!, start: m.index!, end: text.indexOf('</ResourceDictionary>', m.index!) }));
  const themeAt = (at: number) => themes.find((t) => at > t.start && at < t.end)?.key;
  const light = new Map<string, Written>();
  const dark = new Map<string, Written>();
  const names: string[] = [];
  const add = (map: Map<string, Written>, name: string, w: Written) => {
    map.set(name, w);
    if (!names.includes(name)) names.push(name);
  };
  const attr = (attrs: string, name: string) => new RegExp(`(?:^|\\s)${name}="([^"]*)"`).exec(attrs)?.[1];
  const resources = [
    ...[...text.matchAll(/<SolidColorBrush\b([^>]*?)\/>/g)].map((m) => ({ at: m.index!, key: attr(m[1]!, 'x:Key'), color: attr(m[1]!, 'Color'), opacity: attr(m[1]!, 'Opacity') })),
    ...[...text.matchAll(/<Color\s+x:Key="([\w.]+)"\s*>\s*([^<\s]+)\s*<\/Color>/g)].map((m) => ({ at: m.index!, key: m[1], color: m[2], opacity: undefined })),
  ].sort((a, b) => a.at - b.at);
  for (const { at, key, color, opacity } of resources) {
    if (!key || !color) continue;
    const w = { text: opacity ? `${color} @${opacity}` : color, line: lineAt(text, at) };
    const theme = themeAt(at);
    if (theme === lightKey) add(light, key, w);
    else if (theme === darkKey) add(dark, key, w);
    else if (theme === undefined) {
      add(light, key, w);
      if (!dark.has(key)) dark.set(key, w);
    }
  }
  const color = (mode: 'light' | 'dark', name: string, seen = new Set<string>()): Rgba | null => {
    const w = (mode === 'dark' ? dark : light).get(name) ?? light.get(name);
    if (!w || seen.has(name)) return null;
    seen.add(name);
    const [value, opacity] = w.text.split(' @');
    const ref = /^\{(?:Static|Dynamic|Theme)Resource\s+([\w.]+)\}$/.exec(value!.trim());
    const c = ref ? color(mode, ref[1]!, seen) : parseColor(value!, { argb: true });
    return c && opacity ? { ...c, a: c.a * Number(opacity) } : c;
  };
  return { names, light, dark, color };
}

/** A JSON file with comments and trailing commas, flattened to dotted names, with the line of each. */
function readJsonc(text: string): Map<string, Written> {
  const out = new Map<string, Written>();
  let i = 0;
  const skip = () => {
    for (;;) {
      while (i < text.length && /\s|,/.test(text[i]!)) i++;
      if (text.startsWith('//', i)) i = text.indexOf('\n', i) < 0 ? text.length : text.indexOf('\n', i);
      else if (text.startsWith('/*', i)) i = text.indexOf('*/', i) + 2;
      else return;
    }
  };
  const string = () => {
    const start = i;
    i++;
    while (i < text.length && text[i] !== '"') i += text[i] === '\\' ? 2 : 1;
    i++;
    return JSON.parse(text.slice(start, i)) as string;
  };
  const value = (path: string) => {
    skip();
    if (text[i] === '{') {
      i++;
      for (;;) {
        skip();
        if (text[i] === '}') {
          i++;
          return;
        }
        const line = lineAt(text, i);
        const key = string();
        skip();
        i++; // the colon
        skip();
        const name = path ? `${path}.${key}` : key;
        if (text[i] === '"') out.set(name, { text: string(), line });
        else if (text[i] === '{' || text[i] === '[') value(name);
        else {
          const m = /^[^,}\]\s]+/.exec(text.slice(i))!;
          out.set(name, { text: m[0], line });
          i += m[0].length;
        }
      }
    }
    if (text[i] === '[') {
      let depth = 0;
      for (; i < text.length; i++) {
        if (text[i] === '[') depth++;
        else if (text[i] === ']' && --depth === 0) {
          i++;
          return;
        }
      }
    }
  };
  value('');
  return out;
}

/** Two JSON themes, one per mode, whose values are colours, `{other.token}` or `alpha({other.token}, 0.5)`. */
function readJson(lightText: string, darkText: string, root?: string): Read {
  const within = (all: Map<string, Written>) =>
    root ? new Map([...all].filter(([k]) => k.startsWith(`${root}.`)).map(([k, v]) => [k.slice(root.length + 1), v])) : all;
  const light = within(readJsonc(lightText));
  const dark = within(readJsonc(darkText));
  const color = (mode: 'light' | 'dark', name: string, seen = new Set<string>()): Rgba | null => {
    const map = mode === 'dark' ? dark : light;
    const w = map.get(name);
    if (!w || seen.has(name)) return null;
    seen.add(name);
    const solve = (expr: string): Rgba | null => {
      const e = expr.trim();
      const ref = /^\{([\w.-]+)\}$/.exec(e);
      if (ref) return color(mode, ref[1]!, seen);
      const alpha = /^alpha\((.+),\s*([\d.]+)\)$/.exec(e);
      if (alpha) {
        const c = solve(alpha[1]!);
        return c && { ...c, a: Number(alpha[2]) };
      }
      return parseColor(e);
    };
    return solve(w.text);
  };
  return { names: [...new Set([...light.keys(), ...dark.keys()])], light, dark, color };
}

/** The fields of two Rust functions that build a palette: `field: hex(0xRRGGBB)`, `hexa(0xRRGGBB, 0.5)` or `hex8(0xRRGGBBAA)`. */
function readRust(text: string, lightFn: string, darkFn: string): Read {
  const fields = (fn: string) => {
    const map = new Map<string, Written>();
    const start = text.search(new RegExp(`fn\\s+${fn}\\s*\\(\\s*\\)\\s*->\\s*Self\\s*\\{`));
    if (start < 0) return map;
    let depth = 0;
    let end = start;
    for (let j = text.indexOf('{', start); j < text.length; j++) {
      if (text[j] === '{') depth++;
      else if (text[j] === '}' && --depth === 0) {
        end = j;
        break;
      }
    }
    const body = text.slice(start, end);
    for (const m of body.matchAll(/\b(\w+):\s*(hex8?|hexa)\((0x[0-9A-Fa-f_]+)(?:\s*,\s*([\d.]+))?\)/g)) {
      map.set(m[1]!, { text: m[0].slice(m[0].indexOf(':') + 1).trim(), line: lineAt(text, start + m.index!) });
    }
    return map;
  };
  const light = fields(lightFn);
  const dark = fields(darkFn);
  const color = (mode: 'light' | 'dark', name: string): Rgba | null => {
    const w = (mode === 'dark' ? dark : light).get(name);
    const m = w && /^(hex8?|hexa)\((0x[0-9A-Fa-f_]+)(?:\s*,\s*([\d.]+))?\)$/.exec(w.text);
    if (!m) return null;
    const hex = m[2]!.replace(/_/g, '');
    const c = hexColor(hex, false);
    return c && m[1] === 'hexa' ? { ...c, a: Number(m[3]) } : c;
  };
  return { names: [...new Set([...light.keys(), ...dark.keys()])], light, dark, color };
}

/**
 * The `name: Color(0xAARRGGBB)` arguments of every Dart constant named after a mode, such as
 * `static const ColorScheme light = ColorScheme(…)` and `static const StatusColors light = StatusColors(…)`.
 */
function readDart(text: string, lightName: string, darkName: string): Read {
  const fields = (name: string) => {
    const map = new Map<string, Written>();
    for (const m of text.matchAll(new RegExp(`\\bconst\\s+(?:[\\w<>]+\\s+)?${name}\\s*=\\s*(?:const\\s+)?[\\w.]+\\s*\\(`, 'g'))) {
      const open = m.index! + m[0].length - 1;
      let depth = 0;
      let end = text.length;
      for (let j = open; j < text.length; j++) {
        if (text[j] === '(') depth++;
        else if (text[j] === ')' && --depth === 0) {
          end = j;
          break;
        }
      }
      for (const f of text.slice(open, end).matchAll(/\b(\w+):\s*(?:const\s+)?Color\(\s*(0x[0-9A-Fa-f]{8})\s*\)/g)) {
        map.set(f[1]!, { text: `Color(${f[2]!})`, line: lineAt(text, open + f.index!) });
      }
    }
    return map;
  };
  const light = fields(lightName);
  const dark = fields(darkName);
  const color = (mode: 'light' | 'dark', name: string): Rgba | null => {
    const m = /^Color\((0x[0-9A-Fa-f]{8})\)$/.exec((mode === 'dark' ? dark : light).get(name)?.text ?? '');
    return m ? hexColor(m[1]!, true) : null;
  };
  return { names: [...new Set([...light.keys(), ...dark.keys()])], light, dark, color };
}

const SKIPPED = new Set(['node_modules', 'dist', 'target', 'bin', 'obj', '.git']);

/** A theme file of a project: where the template has it, or a file of the same name and folder elsewhere (a renamed project folder). */
function locate(root: string, path: string): string | null {
  if (existsSync(join(root, path))) return join(root, path);
  const tail = path.split('/').slice(-2).join('/');
  const walk = (dir: string): string | null => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (SKIPPED.has(e.name)) continue;
      const full = join(dir, e.name);
      if (e.isDirectory()) {
        const found = walk(full);
        if (found) return found;
      } else if (relative(root, full).split(sep).join('/').endsWith(tail)) return full;
    }
    return null;
  };
  return walk(root);
}

function readTheme(def: TokensDef, root: string): Read {
  const load = (path: string | undefined) => {
    const found = path ? locate(root, path) : null;
    if (!found) throw new TokensError(`theme file "${path ?? '?'}" not found`);
    return readFileSync(found, 'utf8');
  };
  switch (def.format) {
    case 'css':
      return readCss(load(def.file), def.light ?? ':root', def.dark ?? '.dark');
    case 'axaml':
      return readAxaml(load(def.file), def.light ?? 'Light', def.dark ?? 'Dark');
    case 'json':
      return readJson(load(def.files?.light), load(def.files?.dark), def.root);
    case 'rust':
      return readRust(load(def.file), def.light ?? 'light', def.dark ?? 'dark');
    case 'dart':
      return readDart(load(def.file), def.light ?? 'light', def.dark ?? 'dark');
    default:
      throw new TokensError(`unknown theme format "${String(def.format)}"`);
  }
}

export class TokensError extends TemplateError {}

// ---------------------------------------------------------------- the contract

export interface PairReport {
  text: string;
  on: string;
  /** What it is when it is not a text: the edge of a control, or a badge. */
  kind?: 'edge' | 'badge';
  light: number | null;
  dark: number | null;
}

/** The contrast of each pair, edge and badge in each mode, a translucent colour laid over what is under it. */
function pairs(def: TokensDef, read: Read): PairReport[] {
  const base = (mode: 'light' | 'dark'): Rgba => {
    const ref = def.over?.[mode];
    return (ref && (read.color(mode, ref) ?? parseColor(ref))) || (mode === 'dark' ? { r: 0, g: 0, b: 0, a: 1 } : { r: 1, g: 1, b: 1, a: 1 });
  };
  const { wash } = def;
  if (def.badges?.length && wash === undefined) throw new TokensError('"badges" needs "wash": how much of its ink a badge has behind its text');
  const ratio = (mode: 'light' | 'dark', text: string, on: string, kind?: PairReport['kind'], fill?: string) => {
    const bg = read.color(mode, on);
    const fg = read.color(mode, text);
    const inside = fill === undefined ? undefined : read.color(mode, fill);
    if (!bg || !fg || inside === null) return null;
    const ground = over(bg, base(mode));
    // An edge is drawn over the fill of its own control and seen against what the control stands on.
    const under = inside ? over(inside, ground) : kind === 'badge' ? over({ ...fg, a: fg.a * wash! }, ground) : ground;
    const raw = contrast(over(fg, under), kind === 'edge' ? ground : under);
    const rounded = Math.round(raw * 100) / 100;
    // Keep extra precision when rounding would turn a failure into a warning or a warning into a pass.
    return (raw < FAIL_BELOW && rounded >= FAIL_BELOW) || (raw < WARN_BELOW && rounded >= WARN_BELOW) ? raw : rounded;
  };
  const report = (text: string, on: string, kind?: PairReport['kind'], fill?: string): PairReport => ({
    text,
    on,
    ...(kind ? { kind } : {}),
    light: ratio('light', text, on, kind, fill),
    dark: ratio('dark', text, on, kind, fill),
  });
  return [
    ...(def.pairs ?? []).map(([text, on]) => report(text, on)),
    ...(def.edges ?? []).map(([edge, on, fill]) => report(edge, on, 'edge', fill)),
    ...(def.badges ?? []).map(([ink, on]) => report(ink, on, 'badge')),
  ];
}

const dtcgName = (name: string) => name.replace(/^--/, '').replace(/\./g, '-');
const dtcgColor = (c: Rgba) => ({ colorSpace: 'srgb', components: [c.r, c.g, c.b].map((x) => Math.round(unit(x) * 10000) / 10000), alpha: Math.round(c.a * 1000) / 1000, hex: toHex(c).slice(0, 7) });

interface Contract {
  json: string;
  page: string;
  report: PairReport[];
}

function files(def: TokensDef): string {
  return def.files ? `${def.files.light} and ${def.files.dark}` : (def.file ?? '');
}

/** tokens.json and docs/tokens.md of a template. */
export function buildContract(manifest: Manifest, templateDir: string): Contract {
  const def = manifest.tokens!;
  const read = readTheme(def, templateDir);
  const report = pairs(def, read);
  const commonOf = new Map(Object.entries(def.common ?? {}).map(([k, v]) => [v, k]));
  const colors: Record<string, unknown> = {};
  const rows: string[] = [];
  // No line numbers: a generated project loses the template's marker lines, so they would point elsewhere there.
  for (const name of read.names) {
    const light = read.color('light', name);
    const dark = read.color('dark', name);
    if (!light && !dark) continue;
    const lw = read.light.get(name);
    const dw = read.dark.get(name) ?? lw;
    const role = def.roles?.[name];
    const common = commonOf.get(name);
    colors[dtcgName(name)] = {
      $type: 'color',
      $value: dtcgColor((light ?? dark)!),
      ...(role ? { $description: role } : {}),
      $extensions: {
        [EXTENSION]: {
          name,
          ...(common ? { common } : {}),
          light: { written: lw?.text ?? null },
          dark: { written: dw?.text ?? null, ...(dark ? { value: dtcgColor(dark) } : {}) },
        },
      },
    };
    const swatch = (c: Rgba | null, w: Written | undefined) => (c ? `\`${toHex(c)}\`${w && w.text.toLowerCase() !== toHex(c) ? ` (\`${w.text.replace(/\|/g, '\\|')}\`)` : ''}` : '');
    rows.push(`| \`${name}\` | ${(role ?? '').replace(/\|/g, '\\|')} | ${swatch(light, lw)} | ${swatch(dark, dw)} |`);
  }
  const json = {
    $description: `The colours of the Bodyshell ${manifest.stack} template, as ${files(def)} sets them: the light value in $value, the dark one and where each is written under $extensions. Generated by create-bodyshell tokens.`,
    $extensions: { [EXTENSION]: { theme: def } },
    color: colors,
  };
  const status = (r: number | null, kind?: PairReport['kind']) =>
    r === null ? 'cannot tell' : r < FAIL_BELOW ? `${r}:1 ✗` : r < WARN_BELOW && kind !== 'edge' ? `${r}:1 (low)` : `${r}:1`;
  const table = (title: string, head: string, kind?: PairReport['kind'], note?: string) => {
    const found = report.filter((p) => p.kind === kind);
    if (!found.length) return [];
    const lines = found.map((p) => `| \`${p.text}\` | \`${p.on}\` | ${status(p.light, kind)} | ${status(p.dark, kind)} |`);
    return [`## ${title}`, '', ...(note ? [note, ''] : []), `| ${head} | On | Light | Dark |`, '| --- | --- | --- | --- |', ...lines, ''];
  };
  const page = [
    '# Design tokens',
    '',
    `The colours of this app, in light and in dark, as \`${files(def)}\` sets them. Change them there; \`tokens.json\``,
    'holds the same in the Design Tokens Community Group format. `npx create-bodyshell verify` reads the theme again',
    `and checks the pairs below: a text below ${FAIL_BELOW}:1 on what it stands on fails, below ${WARN_BELOW}:1 it warns.`,
    '',
    ...(def.common
      ? ['## Common names', '', 'The names all the templates share, and the token each one is here.', '', '| Name | Token |', '| --- | --- |', ...Object.entries(def.common).map(([k, v]) => `| ${k} | \`${v}\` |`), '']
      : []),
    '## Tokens',
    '',
    `As \`${files(def)}\` sets them, light then dark: find a token there by its name, and change both values.`,
    '',
    '| Token | Role | Light | Dark |',
    '| --- | --- | --- | --- |',
    ...rows,
    '',
    ...table('Readable pairs', 'Text'),
    ...table('Edges of the controls', 'Edge', 'edge', `What tells a control from what it stands on: below ${FAIL_BELOW}:1 it fails.`),
    ...table('Badges', 'Ink', 'badge', `A badge writes in a colour over ${Math.round((def.wash ?? 0) * 100)} % of the same colour. It is judged as a text.`),
  ].join('\n');
  return { json: `${JSON.stringify(json, null, 2)}\n`, page, report };
}

/** Problems of a contrast report: unreadable pairs and edges that cannot be seen, low pairs, and those whose colours could not be read. */
export function judge(report: PairReport[]): { failures: string[]; warnings: string[] } {
  const failures: string[] = [];
  const warnings: string[] = [];
  for (const p of report) {
    for (const mode of ['light', 'dark'] as const) {
      const r = p[mode];
      const what = `${p.text}${p.kind ? ` (${p.kind})` : ''} on ${p.on} (${mode})`;
      if (r === null) warnings.push(`${what}: cannot tell, a colour is not one this reads`);
      else if (r < FAIL_BELOW) failures.push(`${what}: ${r}:1, below ${FAIL_BELOW}:1`);
      else if (r < WARN_BELOW && p.kind !== 'edge') warnings.push(`${what}: ${r}:1, below ${WARN_BELOW}:1`);
    }
  }
  return { failures, warnings };
}

/** The contrast of a project's pairs, from its own theme files and the description its tokens.json carries. */
export function projectContrast(projectDir: string): { failures: string[]; warnings: string[] } | null {
  const path = join(projectDir, 'tokens.json');
  if (!existsSync(path)) return null;
  const def = (JSON.parse(readFileSync(path, 'utf8')) as { $extensions?: Record<string, { theme?: TokensDef }> }).$extensions?.[EXTENSION]?.theme;
  if (!def) return null;
  return judge(pairs(def, readTheme(def, projectDir)));
}

/**
 * Writes tokens.json and docs/tokens.md into every template whose manifest describes its tokens, or with
 * `check`, compares them with what is there (for CI). A template whose own pairs fail is refused.
 */
export function buildTokens(o: { repoRoot: string; stack?: string; check: boolean; log: (msg: string) => void }): boolean {
  let ok = true;
  const manifests = localStacks(o.repoRoot).filter((m) => m.tokens && (!o.stack || m.stack === o.stack));
  if (!manifests.length) {
    o.log('No template describes its tokens.');
    return false;
  }
  for (const m of manifests) {
    const dir = join(o.repoRoot, 'templates', m.stack);
    let contract: Contract;
    try {
      contract = buildContract(m, dir);
    } catch (e) {
      o.log(`  ✗ ${m.stack}: ${(e as Error).message}`);
      ok = false;
      continue;
    }
    const { failures, warnings } = judge(contract.report);
    for (const w of warnings) o.log(`  ! ${m.stack}: ${w}`);
    for (const f of failures) o.log(`  ✗ ${m.stack}: ${f}`);
    if (failures.length) ok = false;
    const outputs: [string, string][] = [
      ['tokens.json', contract.json],
      ['docs/tokens.md', contract.page],
    ];
    const count = Object.keys((JSON.parse(contract.json) as { color: object }).color).length;
    const of = (kind: PairReport['kind'], name: string) => {
      const n = contract.report.filter((p) => p.kind === kind).length;
      return n || !kind ? `, ${n} ${name}` : '';
    };
    const counted = `${count} tokens${of(undefined, 'pairs')}${of('edge', 'edges')}${of('badge', 'badges')}`;
    if (o.check) {
      const stale = outputs.filter(([f, text]) => !existsSync(join(dir, f)) || readFileSync(join(dir, f), 'utf8') !== text).map(([f]) => f);
      if (stale.length) {
        ok = false;
        o.log(`  ✗ ${m.stack}: ${stale.join(' and ')} out of date. Run "node dist/cli.js tokens --source ../.." in packages/create-bodyshell.`);
      } else o.log(`  ✓ ${m.stack}: ${counted}, up to date`);
      continue;
    }
    for (const [f, text] of outputs) {
      mkdirSync(dirname(join(dir, f)), { recursive: true });
      writeFileSync(join(dir, f), text);
    }
    o.log(`  ✓ ${m.stack}: ${counted} written`);
  }
  return ok;
}
