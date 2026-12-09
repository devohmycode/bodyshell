// The picture under the glass: a copy of the stage's markup, with the app's stylesheets, its theme
// tokens and its web fonts, inside an SVG foreignObject that the browser paints as an image. The glass
// itself (every element marked data-glass-skip) is left out of the picture but keeps its place, so the
// rest lays out as on the page. Pictures and external images in the stage do not load inside an SVG image.
import { ratio } from "./motion.ts";

const XHTML = "http://www.w3.org/1999/xhtml";
/** The properties an element inherits that change how text and colours look. */
const INHERITED = [
  "color",
  "color-scheme",
  "direction",
  "font-family",
  "font-feature-settings",
  "font-kerning",
  "font-size",
  "font-style",
  "font-variation-settings",
  "font-weight",
  "letter-spacing",
  "line-height",
  "text-rendering",
  "text-transform",
  "word-spacing",
  "-webkit-font-smoothing",
] as const;

const escapeAttribute = (text: string): string =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

interface Sheet {
  readonly rules: CSSRuleList;
  readonly base: string;
}

/** The rules of the document's stylesheets that the page may read (same origin), with their base address. */
function readableSheets(): Sheet[] {
  const sheets: Sheet[] = [];
  const visit = (sheet: CSSStyleSheet) => {
    let rules: CSSRuleList;
    try {
      rules = sheet.cssRules;
    } catch {
      return;
    }
    sheets.push({ rules, base: sheet.href ?? document.baseURI });
    for (const rule of Array.from(rules))
      if (rule instanceof CSSImportRule && rule.styleSheet) visit(rule.styleSheet);
  };
  for (const sheet of Array.from(document.styleSheets)) visit(sheet);
  return sheets;
}

let cssKey = "";
let cssText = "";
let cssVariables: string[] = [];

/**
 * The text of the app's stylesheets, without their imports and font faces (an SVG image loads neither),
 * and the custom properties they declare. Kept until the stylesheets change.
 */
function appStyles(): { readonly text: string; readonly variables: readonly string[] } {
  const sheets = readableSheets();
  const key = `${sheets.length}:${sheets.reduce((sum, sheet) => sum + sheet.rules.length, 0)}`;
  if (key === cssKey) return { text: cssText, variables: cssVariables };
  const parts: string[] = [];
  for (const sheet of sheets) {
    for (const rule of Array.from(sheet.rules)) {
      if (rule instanceof CSSImportRule || rule instanceof CSSFontFaceRule) continue;
      parts.push(rule.cssText);
    }
  }
  cssText = parts.join("\n").replace(/]]>/g, "]]]]><![CDATA[>");
  cssVariables = [...new Set(cssText.match(/--[\w-]+(?=\s*:)/g) ?? [])].filter(
    (name) => !name.startsWith("--tw-"),
  );
  cssKey = key;
  return { text: cssText, variables: cssVariables };
}

const fontKey = (family: string, style: string, range: string): string =>
  [
    family.replace(/["']/g, "").trim().toLowerCase(),
    style || "normal",
    (range || "U+0-10FFFF").replace(/\s/g, "").toUpperCase(),
  ].join("|");

const dataUrl = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error("The font could not be read"));
    reader.readAsDataURL(blob);
  });

/** The font faces the page has loaded, as data addresses, so the picture shows the app's own fonts. */
async function collectFonts(): Promise<string> {
  await document.fonts.ready;
  const loaded = new Set<string>();
  document.fonts.forEach((face) => {
    if (face.status === "loaded") loaded.add(fontKey(face.family, face.style, face.unicodeRange));
  });
  const faces: Promise<string>[] = [];
  for (const sheet of readableSheets()) {
    for (const rule of Array.from(sheet.rules)) {
      if (!(rule instanceof CSSFontFaceRule)) continue;
      const style = rule.style;
      const family = style.getPropertyValue("font-family");
      const range = style.getPropertyValue("unicode-range");
      if (!loaded.has(fontKey(family, style.getPropertyValue("font-style"), range))) continue;
      const source = /url\(\s*(["']?)([^"')]+)\1\s*\)/.exec(style.getPropertyValue("src"))?.[2];
      if (source === undefined) continue;
      const address = new URL(source, sheet.base).href;
      faces.push(
        fetch(address)
          .then((response) =>
            response.ok ? response.blob() : Promise.reject(new Error(response.statusText)),
          )
          .then(dataUrl)
          .then((url) =>
            [
              `@font-face{font-family:${family}`,
              `font-style:${style.getPropertyValue("font-style") || "normal"}`,
              `font-weight:${style.getPropertyValue("font-weight") || "normal"}`,
              "font-display:block",
              range ? `unicode-range:${range}` : "",
              `src:url(${url})}`,
            ]
              .filter(Boolean)
              .join(";"),
          )
          .catch(() => ""),
      );
    }
  }
  return (await Promise.all(faces)).join("\n");
}

let fonts: Promise<string> | undefined;
/** The page's loaded font faces as CSS, read once. */
export function fontStyles(): Promise<string> {
  fonts ??= collectFonts().catch(() => "");
  return fonts;
}

/** What the stage's copy needs from the page around it: its theme tokens, its text style, the root's classes. */
function context(
  host: HTMLElement,
  variables: readonly string[],
): { readonly style: string; readonly className: string } {
  const computed = getComputedStyle(host);
  const inherited = getComputedStyle(host.parentElement ?? host);
  const names = new Set<string>(variables);
  for (let index = 0; index < computed.length; index++) {
    const name = computed.item(index);
    if (name.startsWith("--") && !name.startsWith("--tw-")) names.add(name);
  }
  const declarations: string[] = [];
  for (const name of names) {
    const value = computed.getPropertyValue(name).trim();
    if (value) declarations.push(`${name}:${value}`);
  }
  for (const name of INHERITED) {
    const value = inherited.getPropertyValue(name).trim();
    if (value) declarations.push(`${name}:${value}`);
  }
  return { style: declarations.join(";"), className: document.documentElement.className };
}

/** A picture of the stage: what lies under its glass, drawn at the screen's pixel ratio. */
export interface Picture {
  readonly canvas: HTMLCanvasElement;
  readonly width: number;
  readonly height: number;
}

/** Paints the stage's markup, without its glass, into a canvas. */
export async function takePicture(host: HTMLElement): Promise<Picture> {
  const fontText = await fontStyles();
  const width = host.clientWidth;
  const height = host.clientHeight;
  const scale = ratio();
  const styles = appStyles();
  const around = context(host, styles.variables);
  const clone = host.cloneNode(true) as HTMLElement;
  // The picture is of the stage with its glass drawn; the glass and the canvas keep their place but show nothing.
  clone.dataset["glass"] = "ready";
  for (const node of Array.from(clone.querySelectorAll<HTMLElement>("[data-glass-skip]"))) {
    node.style.setProperty("visibility", "hidden", "important");
  }
  // The copy's padding box lies where the picture starts, as the stage's does on the page.
  const place: Record<string, string> = {
    position: "absolute",
    left: `${-host.clientLeft}px`,
    top: `${-host.clientTop}px`,
    width: `${host.offsetWidth}px`,
    height: `${host.offsetHeight}px`,
    margin: "0",
    transform: "none",
    translate: "none",
    scale: "none",
    rotate: "none",
    "box-sizing": "border-box",
  };
  for (const [name, value] of Object.entries(place))
    clone.style.setProperty(name, value, "important");
  const body = new XMLSerializer().serializeToString(clone);
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width * scale}" height="${height * scale}" viewBox="0 0 ${width} ${height}">` +
    `<foreignObject x="0" y="0" width="${width}" height="${height}">` +
    `<div xmlns="${XHTML}" class="${escapeAttribute(around.className)}" style="${escapeAttribute(
      `position:relative;width:${width}px;height:${height}px;margin:0;overflow:hidden;${around.style}`,
    )}">` +
    `<style><![CDATA[${styles.text}\n${fontText}]]></style>${body}</div></foreignObject></svg>`;
  const image = new Image();
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error("The picture of the stage did not load"));
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context2d = canvas.getContext("2d", { willReadFrequently: true });
  if (context2d === null) throw new Error("No 2D canvas");
  context2d.drawImage(image, 0, 0, canvas.width, canvas.height);
  return { canvas, width, height };
}
