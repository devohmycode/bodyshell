import {
  components,
  resolveComponentStyle,
  spacing,
  type ComponentName,
  type ComponentStyle,
  type Pair,
  type StyleLayers,
} from "./componentStyles.ts";

// The selectors also match menus mounted in a portal. Keep metrics local to each size.
interface Surface {
  box: string;
  metrics: [number, number, number];
  gap?: string;
  focus?: string;
  secondary?: string;
  inset?: string;
  variants?: [string, number, number][];
}
const surfaces: Record<ComponentName, Surface> = {
  button: {
    box: "[data-slot=button]",
    metrics: [10, 0, 6],
    variants: [
      ["[data-size=xs]", 8, 4],
      ["[data-size=sm]", 10, 4],
      ["[data-size^=icon]", 0, 0],
    ],
  },
  "text-field": {
    box: "[data-slot=input]",
    metrics: [10, 4, 4],
    gap: "[data-slot=text-field]",
    secondary: "[data-slot=input]::placeholder",
  },
  "dropdown-menu": {
    box: ":is([data-slot=dropdown-menu-content],[data-slot=context-menu-content])",
    metrics: [4, 4, 6],
    gap: "& [role^=menuitem]",
    focus: "& [role^=menuitem]:is(:focus-visible,[data-highlighted])",
    secondary: '& :is([data-slot$="-shortcut"],[data-slot$="-label"])',
  },
  card: {
    box: "[data-slot=card]",
    metrics: [16, 16, 16],
    inset: "& > :is([data-slot=card-header],[data-slot=card-content],[data-slot=card-footer])",
    secondary: "& > [data-slot=card-header] > [data-slot=card-description]",
  },
};

const pairs: Record<Pair, [string, string]> = {
  background: ["--background", "--foreground"],
  surface: ["--card", "--card-foreground"],
  field: ["--background", "--foreground"],
  popup: ["--popover", "--popover-foreground"],
  accent: ["--primary", "--primary-foreground"],
};
const roles = {
  border: "--border",
  "field-border": "--input",
  text: "--foreground",
  "text-muted": "--muted-foreground",
  focus: "--ring",
  accent: "--primary",
};
const color = (variable: string) => "var(" + variable + ")";
const shadow = { none: "none", low: "var(--shadow-sm)", raised: "var(--shadow-lg)" };
const neutral = ":not([data-variant=destructive],[aria-invalid=true])";
const buttonState = ":not(:disabled,[aria-pressed=true],[aria-expanded=true],[data-variant=destructive])";

// Resolve the active palette in the browser's own colour space, including alpha over the page.
function paletteContrast(root: HTMLElement) {
  const values = getComputedStyle(root);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  const cache = new Map<string, number>();
  function luminance(key: string, background?: string) {
    if (!context) return undefined;
    const id = key + "/" + (background ?? "");
    if (cache.has(id)) return cache.get(id);
    context.clearRect(0, 0, 1, 1);
    for (const token of [pairs.background[0], background, key]) {
      if (!token) continue;
      const value = values.getPropertyValue(token).trim();
      const css = value;
      if (!value || !CSS.supports("color", css)) return undefined;
      context.fillStyle = css;
      context.fillRect(0, 0, 1, 1);
    }
    const pixel = context.getImageData(0, 0, 1, 1).data;
    function linear(channel: number) {
      const c = channel / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    }
    const result = 0.2126 * linear(pixel[0]!) + 0.7152 * linear(pixel[1]!) + 0.0722 * linear(pixel[2]!);
    cache.set(id, result);
    return result;
  }
  return (pair: Pair, ink = pairs[pair][1]) => {
    const fill = pairs[pair][0];
    const a = luminance(fill);
    const b = luminance(ink, fill);
    return a !== undefined && b !== undefined && (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) >= 3;
  };
}

// The preview uses the same palette and inherited metrics as the control, without
// touching the app stylesheet or writing a pending edit to storage.
export function previewStyle(name: ComponentName, layers: StyleLayers) {
  const readable = paletteContrast(document.documentElement);
  const style = resolveComponentStyle(name, layers, {
    readable,
    highContrast: matchMedia("(forced-colors: active), (prefers-contrast: more)").matches,
  });
  const [x, y, gap] = surfaces[name].metrics;
  const pair =
    style.palette ??
    (name === "button" ? "accent" : name === "card" ? "surface" : name === "text-field" ? "field" : "popup");
  const [fill, text] = pairs[pair];
  const secondary = roles[style.secondaryRole ?? "text-muted"];
  return {
    "--sample-fill": color(fill),
    "--sample-ink": color(text),
    "--sample-muted": color(readable(pair, secondary) ? secondary : text),
    "--sample-focus": color(roles[style.focusRole ?? "focus"]),
    "--sample-edge": color(roles[style.borderRole ?? (name === "text-field" ? "field-border" : "border")]),
    "--sample-focus-width": (style.focusWidth ?? 2) + "px",
    "--sample-offset": (style.focusOffset ?? 2) + "px",
    borderWidth: (style.borderWidth ?? 1) + "px",
    borderRadius:
      style.radius === undefined ? (name === "card" ? "var(--radius-xl)" : "var(--radius-lg)") : style.radius + "px",
    boxShadow: shadow[style.shadow ?? (name === "dropdown-menu" ? "raised" : "none")],
    paddingInline: (spacing(style, "paddingInline", x) ?? x) + "px",
    paddingBlock: (spacing(style, "paddingBlock", y) ?? y) + "px",
    gap: (spacing(style, "gap", gap) ?? gap) + "px",
  };
}

function rules(name: ComponentName, style: ComponentStyle, readable: ReturnType<typeof paletteContrast>) {
  const surface = surfaces[name];
  const [x, y, gap] = surface.metrics;
  const box = ":root " + surface.box;
  const target = (selector: string) => (selector.includes("&") ? selector.replace("&", box) : ":root " + selector);
  const css: string[] = [];
  function set(selector: string, key: string, value: string | number | undefined) {
    if (value !== undefined)
      css.push(selector + "{" + key + ":" + value + (typeof value === "number" ? "px" : "") + "}");
  }
  const block = spacing(style, "paddingBlock", y);
  const inline = spacing(style, "paddingInline", x);
  set(box, "border-radius", style.radius);
  set(box + neutral, "border-width", style.borderWidth);
  if (style.borderWidth) set(box + neutral, "border-style", "solid");
  if (style.borderRole) set(box + neutral, "border-color", color(roles[style.borderRole]));
  if (style.shadow) set(box + ":not(:focus-within,[aria-invalid=true])", "box-shadow", shadow[style.shadow]);
  set(surface.inset ? target(surface.inset) : box, "padding-inline", inline);
  set(box, "padding-block", block);
  set(target(surface.gap ?? "&"), "gap", spacing(style, "gap", gap));
  for (const [selector, inset, distance] of surface.variants ?? []) {
    set(box + selector, "padding-inline", spacing(style, "paddingInline", inset));
    set(box + selector, "gap", spacing(style, "gap", distance));
  }
  if (
    (name === "button" || name === "text-field") &&
    (block !== undefined || inline !== undefined || style.borderWidth !== undefined)
  ) {
    set(box, "min-height", "max(24px,calc(1lh + " + 2 * ((block ?? y) + (style.borderWidth ?? 1)) + "px))");
    if (name === "button") set(box, "min-width", "min-content");
  }
  if (name === "card" && block !== undefined) {
    const footer = box + " > [data-slot=card-footer]";
    set(footer, "padding-block", block);
    set(footer, "margin-block-end", -block);
  }
  if (style.palette) {
    const [fill, ink] = pairs[style.palette];
    const painted = name === "button" ? box + buttonState + ":not(:hover,:active)" : box;
    set(painted, "background-color", color(fill));
    set(painted, "color", color(ink));
    if (name === "card") set(box + " > [data-slot=card-footer]", "background-color", color(fill));
  }
  if (surface.secondary && (style.secondaryRole || style.palette)) {
    const ink = roles[style.secondaryRole ?? "text-muted"];
    const pair = style.palette ?? (name === "card" ? "surface" : name === "text-field" ? "field" : "popup");
    set(target(surface.secondary), "color", color(readable(pair, ink) ? ink : pairs[pair][1]));
    if (name === "text-field" && style.secondaryRole) {
      set(
        ":root [data-slot=text-field] > [data-slot=field-description]",
        "color",
        color(readable("background", ink) ? ink : roles.text),
      );
    }
  }
  if (style.focusWidth || style.focusRole || style.focusOffset !== undefined) {
    const focus = target(surface.focus ?? "&:focus-visible");
    set(focus, "outline", (style.focusWidth ?? 2) + "px solid " + color(roles[style.focusRole ?? "focus"]));
    const offset = style.focusOffset ?? 2;
    set(focus, "outline-offset", name === "dropdown-menu" ? -offset - (style.focusWidth ?? 2) : offset);
  }
  // Keep the preferred spacing, but restore an opaque, paired surface when transparency is reduced.
  if (name !== "button" && !style.palette && Object.keys(style).length) {
    const [fill, ink] = pairs[name === "card" ? "surface" : name === "text-field" ? "field" : "popup"];
    css.push(`@media (prefers-reduced-transparency: reduce), (prefers-contrast: more) {
      ${box} {background-color:${color(fill)};color:${color(ink)}}
    }`);
  }
  return css.join("\n");
}

// Scope the sheet to this app document. Only validated numbers and fixed CSS tokens reach it.
export function componentStyleSheet(root: HTMLElement) {
  const contrast = window.matchMedia("(forced-colors: active), (prefers-contrast: more)");
  let sheet: HTMLStyleElement | undefined;
  let previous = "";
  let current: StyleLayers = {};
  function update(layers: StyleLayers, themeKey: string) {
    current = layers;
    const key = JSON.stringify([themeKey, contrast.matches, layers]);
    if (key === previous) return;
    previous = key;
    if (!components.some((name) => Object.keys(resolveComponentStyle(name, layers)).length)) {
      sheet?.remove();
      sheet = undefined;
      return;
    }
    const readable = paletteContrast(root);
    const css = components
      .map((name) =>
        rules(name, resolveComponentStyle(name, layers, { highContrast: contrast.matches, readable }), readable),
      )
      .join("\n");
    if (!sheet) {
      sheet = document.createElement("style");
      sheet.dataset["componentStyles"] = "";
      document.head.append(sheet);
    }
    sheet.textContent = css;
  }
  contrast.addEventListener("change", () => update(current, ""));
  return update;
}
