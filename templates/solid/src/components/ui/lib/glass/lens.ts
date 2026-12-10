// The lens of liquid glass: one fragment shader that draws up to eight rounded boxes melted into one
// field, each with its own look, over a picture of what lies under the glass. Ported from a prototype
// built on the liquid-glass kit (MIT, Copyright (c) 2026 Bilal Abdullah Gürşen,
// https://github.com/bilalgursen/liquid-glass) and Glass HQ's liquid-glass (MIT, Copyright (c) 2026
// Glass HQ, https://github.com/Glass-HQ/liquid-glass); THIRD_PARTY_NOTICES.md holds both notices.

export type Vec4 = readonly [number, number, number, number];
export type Rgb = readonly [number, number, number];

/** How many glasses one stage draws at most. */
export const MAXP = 8;

export const VERT = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }`;

export const FRAG = `#version 300 es
precision highp float;
#define MAXP 8
uniform vec2 uSize, uTexSize;
uniform float uDpr, uKc, uOpaque;
uniform int uN;
// Per glass: centre and half size; corner radius, bridge softness, group, bevel; bend, magnify,
// colour split, frost; tint colour and cover; press light; press flash; light crossing, halo, shadow;
// rim light, saturation, opacity.
uniform vec4 uBox[MAXP], uShape[MAXP], uOpt[MAXP], uTintC[MAXP], uLight[MAXP], uFlash[MAXP], uExtra[MAXP], uLook[MAXP], uCorner[MAXP];
// The page's lean (the kit's glass-gather.ts): point, pull, haze; ripple front, ripple strength, ring blur, span.
uniform vec4 uField, uField2;
uniform sampler2D uBack;
out vec4 o;
const vec3 W = vec3(0.2126, 0.7152, 0.0722);
float box(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
float melt(float a, float b, float k){ float h = clamp(0.5 + 0.5 * (a - b) / k, 0.0, 1.0); return mix(a, b, h) - k * h * (1.0 - h); }
float part(int i, vec2 p){
  vec2 q = p - uBox[i].xy;
  // A radius of its own in each corner (top left, top right, bottom right, bottom left) when given.
  float r = uCorner[i].x < 0.0 ? uShape[i].x : (q.x < 0.0 ? (q.y < 0.0 ? uCorner[i].x : uCorner[i].w) : (q.y < 0.0 ? uCorner[i].y : uCorner[i].z));
  return box(q, uBox[i].zw, min(r, min(uBox[i].z, uBox[i].w)));
}
// A neck: the bridge's softness falls off from x over a width w (uLook.w, uExtra.w), so it thins into a thread.
float kAt(int i, vec2 p){
  float k = max(uShape[i].y, 1e-3);
  if (uExtra[i].w > 0.0) { float n = (p.x - uLook[i].w) / uExtra[i].w; k *= exp(0.2 - sqrt(n * n + 0.04)); }
  return max(k, 1e-3);
}
float sdf(vec2 p){
  float s = part(0, p);
  for (int i = 1; i < MAXP; i++) { if (i >= uN) break; s = melt(s, part(i, p), kAt(i, p)); }
  return s;
}
vec3 back(vec2 p, float lod){
  vec2 uv = vec2(p.x / uTexSize.x, 1.0 - p.y / uTexSize.y);
  return textureLod(uBack, clamp(uv, vec2(0.001), vec2(0.999)), lod).rgb;
}
vec3 split(vec2 p, vec2 off, float k, float lod){
  return vec3(back(p + off * (1.0 + k), lod).r, back(p + off, lod).g, back(p + off * (1.0 - k), lod).b);
}
// Brightens what is there, keeping its colour: luminance Y becomes Y^(1 / (1 + a)).
vec3 lift(vec3 c, float a){ if (a <= 0.001) return c; float Y = max(dot(c, W), 1e-4); return c * pow(Y, 1.0 / (1.0 + a)) / Y; }
// The stage's own picture, leaned towards uField.xy and rippled (glass-gather.ts, as formulas).
vec3 underAt(vec2 px){
  if (uField.z <= 0.0 && uField.w <= 0.0 && uField2.y <= 0.0) return back(px, 0.0);
  vec2 d = px - uField.xy; float dist = max(length(d), 1e-3); vec2 dir = d / dist;
  float span = max(uField2.w, 1.0), reach = 1.15 * span, scale = clamp(span / 600.0, 0.25, 1.0);
  float within = 1.0 - smoothstep(0.6 * reach, reach, dist);
  float near = exp(-dist / (0.45 * span));
  vec2 move = d * uField.z * 0.16 * near;
  float blur = uField.w * uField2.z * scale * near * near * smoothstep(48.0, 48.0 + 0.22 * span, dist);
  float u = (dist - uField2.x) / (0.5 * reach / sqrt(28.0));
  float crest = exp(-u * u), trough = exp(-pow((u + 2.6) / 1.4, 2.0));
  move -= dir * (crest * 22.0 - trough * 8.0) * uField2.y * scale;
  blur += 14.0 * scale * uField2.y * exp(-pow((0.5 * u + 0.2) / 0.9, 2.0));
  move *= within; blur *= within;
  float lod = blur < 0.4 ? 0.0 : max(0.0, log2(blur * uDpr / 2.0));
  vec3 c = back(px + move, lod);
  float split = crest * uField2.y * 2.0 * scale * within;
  if (split > 0.3) { c.r = back(px + move + dir * split, lod).r; c.b = back(px + move - dir * split, lod).b; }
  return c;
}
float flashAt(int i, vec2 p){ vec2 g = (p - uFlash[i].xy) / max(uFlash[i].z, 1.0); return uFlash[i].w * exp(-dot(g, g)); }
void main(){
  vec2 px = vec2(gl_FragCoord.x, uSize.y * uDpr - gl_FragCoord.y) / uDpr;
  float d = sdf(px);
  float sh = 0.16 * (1.0 - smoothstep(-3.0, 9.0, sdf(px - vec2(0.0, 5.0))))
           + 0.12 * (1.0 - smoothstep(-6.0, 28.0, sdf(px - vec2(0.0, 12.0))));
  float di[MAXP];
  float dmin = 1e9;
  for (int i = 0; i < MAXP; i++) { di[i] = 1e9; if (i < uN) { di[i] = part(i, px); dmin = min(dmin, di[i]); } }
  // Each glass casts as much of the shadow as it says (a control's knob casts none at rest).
  float shw = 0.0, shs = 0.0;
  for (int i = 0; i < MAXP; i++) { if (i >= uN) break; float w = exp(-(di[i] - dmin) / max(uKc, 1.0)); shw += w * uExtra[i].z; shs += w; }
  sh *= shw / max(shs, 1e-6);
  float aa = 0.8 / uDpr;
  float mask = 1.0 - smoothstep(-aa, aa, d);
  vec3 under = vec3(0.0);
  if (uOpaque > 0.5) {
    // An opaque stage draws the picture itself, with the shadow and the halo of a flash around the glass.
    float halo = 0.0;
    for (int i = 0; i < MAXP; i++) { if (i >= uN) break; if (uExtra[i].y > 0.0) halo += flashAt(i, px) * uExtra[i].y * exp(-max(part(i, px), 0.0) / 28.0); }
    under = lift(underAt(px), halo) * (1.0 - min(sh, 0.85));
  }
  if (mask <= 0.0) { o = uOpaque > 0.5 ? vec4(under, 1.0) : vec4(0.0, 0.0, 0.0, sh); return; }
  // The look of the nearest glass, blended across a bridge.
  vec2 c = vec2(0.0); float ws = 0.0, bev = 0.0; vec4 opt = vec4(0.0), tint = vec4(0.0), look = vec4(0.0);
  for (int i = 0; i < MAXP; i++) {
    if (i >= uN) break;
    float w = exp(-(di[i] - dmin) / max(uKc, 1.0));
    c += w * uBox[i].xy; bev += w * uShape[i].w; opt += w * uOpt[i]; tint += w * uTintC[i]; look += w * uLook[i]; ws += w;
  }
  c /= ws; bev = max(bev / ws, 1.0); opt /= ws; tint /= ws; look /= ws;
  float e = 0.5;
  vec2 n = normalize(vec2(sdf(px + vec2(e, 0.0)) - sdf(px - vec2(e, 0.0)), sdf(px + vec2(0.0, e)) - sdf(px - vec2(0.0, e))) + 1e-6);
  float r = clamp(-d / bev, 0.0, 1.0);
  float h = sqrt(1.0 - (1.0 - r) * (1.0 - r));
  vec2 at = c + (px - c) / (1.0 + opt.y * h);
  vec2 off = -n * opt.x * (1.0 - r) * (1.0 - r);
  float k = opt.z * 0.35;
  float frost = opt.w;
  vec3 col;
  if (frost > 0.25) {
    float l = max(log2(frost * uDpr * 0.8) - 0.5, 0.0);
    vec3 sum = vec3(0.0); float tw = 0.0;
    for (int i = 0; i < 24; i++) {
      float f = float(i) + 0.5;
      float rr = sqrt(f / 24.0) * 2.2 * frost;
      float ang = f * 2.39996323;
      float w = exp(-0.5 * rr * rr / (frost * frost));
      sum += split(at + rr * vec2(cos(ang), sin(ang)), off, k, l) * w;
      tw += w;
    }
    col = sum / tw;
  } else {
    col = split(at, off, k, 0.0);
  }
  col = max(mix(vec3(dot(col, W)), col, look.y), 0.0);
  col = mix(col, tint.rgb, clamp(tint.a * (0.75 + 0.25 * h), 0.0, 1.0));
  vec2 L = normalize(vec2(-0.5, -1.0));
  float facing = dot(n, L);
  float band = pow(1.0 - r, 3.0);
  col *= 1.0 - 0.06 * band * look.x;
  col += band * look.x * (0.45 * max(facing, 0.0) + 0.18 * max(-facing, 0.0));
  float line = 1.0 - smoothstep(0.0, 1.2, abs(d + 0.7));
  col = mix(col, vec3(1.0), line * look.x * (0.3 + 0.4 * max(facing, 0.0)));
  // Each glass keeps its own light; melted into another, a little of it crosses the bridge.
  float lit = 0.0, amt = 0.0;
  for (int i = 0; i < MAXP; i++) {
    if (i >= uN) break;
    if (uLight[i].w <= 0.0 && uFlash[i].w <= 0.0) continue;
    float dG = 1e9, dO = 1e9;
    for (int j = 0; j < MAXP; j++) {
      if (j >= uN) break;
      if (abs(uShape[j].z - uShape[i].z) < 0.5) dG = min(dG, di[j]); else dO = min(dO, di[j]);
    }
    float own = clamp(0.5 + 0.5 * (dO - dG) / max(uKc, 1.0), 0.0, 1.0);
    float f = own + (1.0 - own) * uExtra[i].x;
    lit += uLight[i].w * max(1.0 - length(px - uLight[i].xy) / max(uLight[i].z, 1.0), 0.0) * f;
    amt += flashAt(i, px) * f;
  }
  col = mix(col, vec3(1.0), clamp(lit, 0.0, 1.0));
  col = clamp(lift(col, amt), 0.0, 1.0);
  float a = mask * look.z;
  if (uOpaque > 0.5) o = vec4(col * a + under * (1.0 - a), 1.0);
  else o = vec4(col * a, a + sh * (1.0 - mask));
}`;

const UNIFORMS = [
  "uSize",
  "uTexSize",
  "uDpr",
  "uKc",
  "uOpaque",
  "uN",
  "uBox",
  "uShape",
  "uOpt",
  "uTintC",
  "uLight",
  "uFlash",
  "uExtra",
  "uLook",
  "uCorner",
  "uField",
  "uField2",
  "uBack",
] as const;
export type UniformName = (typeof UNIFORMS)[number];

export interface LensProgram {
  readonly program: WebGLProgram;
  readonly uniforms: Readonly<Record<UniformName, WebGLUniformLocation | null>>;
}

/** A compiled program over the covering triangle, and where its uniforms are. */
export interface Program<Name extends string> {
  readonly program: WebGLProgram;
  readonly uniforms: Readonly<Record<Name, WebGLUniformLocation | null>>;
}

/** Compiles a fragment shader over the covering triangle; null when it does not compile. */
export function makeProgram<Name extends string>(
  gl: WebGL2RenderingContext,
  source: string,
  names: readonly Name[],
): Program<Name> | null {
  const compile = (type: number, text: string): WebGLShader | null => {
    const shader = gl.createShader(type);
    if (shader === null) return null;
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.error(gl.getShaderInfoLog(shader));
      return null;
    }
    return shader;
  };
  const vertex = compile(gl.VERTEX_SHADER, VERT);
  const fragment = compile(gl.FRAGMENT_SHADER, source);
  if (vertex === null || fragment === null) return null;
  const program = gl.createProgram();
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.bindAttribLocation(program, 0, "a");
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error(gl.getProgramInfoLog(program));
    return null;
  }
  const uniforms = Object.fromEntries(
    names.map((name) => [name, gl.getUniformLocation(program, name)]),
  ) as Record<Name, WebGLUniformLocation | null>;
  return { program, uniforms };
}

/** Compiles the lens and sets up the one triangle that covers the canvas; null when it does not compile. */
export function makeLens(gl: WebGL2RenderingContext): LensProgram | null {
  const made = makeProgram(gl, FRAG, UNIFORMS);
  if (made === null) return null;
  const { program, uniforms } = made;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.uniform1i(uniforms.uBack, 0);
  return { program, uniforms };
}

/** A texture for a picture, mipmapped so frost can read it blurred. */
export function newTexture(gl: WebGL2RenderingContext): WebGLTexture {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return texture;
}

/** The look of a stage's glass where a part does not say otherwise. */
export interface LensSettings {
  /** How far the rim bends the picture, in pixels. */
  readonly bend: number;
  /** How much the middle magnifies (0.18: 1.18 times). */
  readonly mag: number;
  /** How far the colours split at the rim, 0 to 1. */
  readonly disp: number;
  /** The frost's blur radius in pixels; 0 for clear glass. */
  readonly frost: number;
  /** How much of the glass's tint covers the picture, 0 to 1. */
  readonly tint: number;
  /** The width of the bevel, in pixels. */
  readonly bevel: number;
}

export const LENS_PRESETS = {
  clear: { bend: 22, mag: 0.18, disp: 0.45, frost: 0, tint: 0.14, bevel: 18 },
  frosted: { bend: 12, mag: 0.06, disp: 0.15, frost: 7, tint: 0.34, bevel: 14 },
  thick: { bend: 34, mag: 0.34, disp: 0.8, frost: 0, tint: 0.06, bevel: 30 },
} as const satisfies Record<string, LensSettings>;
export type LensPreset = keyof typeof LENS_PRESETS;

/** Where a glass is: its centre and half size, in pixels from the stage's top left. */
export interface Geo {
  cx: number;
  cy: number;
  hx: number;
  hy: number;
}

/** What a part may say about the look of one glass; the stage's lens settings fill in the rest. */
export interface Look {
  /** Corner radius; half the shorter side by default. */
  r?: number;
  /** Bridge softness: how far this glass melts into the ones drawn before it. */
  k?: number;
  /** Glasses of one group share their light. */
  group?: number;
  bevel?: number;
  bend?: number;
  mag?: number;
  disp?: number;
  frost?: number;
  /** Tint colour (0 to 1) and how much of it covers the picture. */
  tint?: Vec4;
  /** The press light: centre, size, strength. */
  light?: Vec4;
  /** The press flash: centre, size, strength. */
  flash?: Vec4;
  /** How much light crosses a bridge into another group. */
  cross?: number;
  /** How much a flash lifts the picture around the glass (opaque stages). */
  halo?: number;
  /** How much shadow the glass casts. */
  shadow?: number;
  /** The rim light. */
  shine?: number;
  /** Saturation of the picture through the glass. */
  sat?: number;
  /** Opacity. */
  alpha?: number;
  /** A neck: where the bridge starts to thin (x) and over what width. */
  neck?: readonly [number, number];
  /** A radius of its own in each corner (top left, top right, bottom right, bottom left), or -1. */
  corners?: Vec4;
}

/** One glass as the shader takes it. */
export interface Prim {
  x: number;
  y: number;
  hx: number;
  hy: number;
  r: number;
  k: number;
  group: number;
  bevel: number;
  bend: number;
  mag: number;
  disp: number;
  frost: number;
  tint: Vec4;
  light: Vec4;
  flash: Vec4;
  cross: number;
  halo: number;
  shadow: number;
  shine: number;
  sat: number;
  alpha: number;
  neck: readonly [number, number];
  corners: Vec4;
}

/** One glass for the shader: its place and size, its look, the lens settings and tint colour by default. */
export function prim(g: Geo, o: Look, lens: LensSettings, tint: Rgb): Prim {
  return {
    x: g.cx,
    y: g.cy,
    hx: g.hx,
    hy: g.hy,
    r: o.r ?? Math.min(g.hx, g.hy),
    k: o.k ?? 1e-3,
    group: o.group ?? 0,
    bevel: Math.min(o.bevel ?? lens.bevel, g.hy * 0.95),
    bend: o.bend ?? lens.bend,
    mag: o.mag ?? lens.mag,
    disp: o.disp ?? lens.disp,
    frost: o.frost ?? lens.frost,
    tint: o.tint ?? [tint[0], tint[1], tint[2], lens.tint],
    light: o.light ?? [0, 0, 1, 0],
    flash: o.flash ?? [0, 0, 1, 0],
    cross: o.cross ?? 0,
    halo: o.halo ?? 0,
    shadow: o.shadow ?? 1,
    shine: o.shine ?? 1,
    sat: o.sat ?? 1.12,
    alpha: o.alpha ?? 1,
    neck: o.neck ?? [0, 0],
    corners: o.corners ?? [-1, -1, -1, -1],
  };
}

/** The glass of a popup's trigger `h` pixels tall: the kit's Button (its tint is the stage's, 0.6). */
export const buttonLook = (h: number): Look => ({
  bend: (44 * h) / 120,
  bevel: 0.42 * h,
  disp: 0.12,
  mag: 0,
  frost: 0,
});

/** The glass of a popup's surface: the kit's Card glass, frosted and saturated, no rim light, a CSS shadow. */
export const surfaceLook = (h: number): Look => ({
  bend: (44 * h) / 120,
  bevel: 6,
  disp: 0,
  mag: 0,
  frost: 10.25,
  sat: 1.5,
  shine: 0,
  shadow: 0,
});

/** The glass of a pane that content sits on (an accordion's card, a toast). */
export const PANE_LOOK: Look = {
  frost: 10.25,
  sat: 1.5,
  shine: 0,
  shadow: 0,
  mag: 0,
  disp: 0,
  bevel: 12,
};

/** A look between `a` and `b`, `t` of the way. */
export function mixLook(a: Look, b: Look, t: number): Look {
  const at = (from: number | undefined, to: number | undefined, fallback: number) =>
    (from ?? fallback) + ((to ?? fallback) - (from ?? fallback)) * t;
  return {
    bend: at(a.bend, b.bend, 0),
    bevel: at(a.bevel, b.bevel, 0),
    disp: at(a.disp, b.disp, 0),
    mag: at(a.mag, b.mag, 0),
    frost: at(a.frost, b.frost, 0),
    sat: at(a.sat, b.sat, 1.12),
    shine: at(a.shine, b.shine, 1),
    shadow: at(a.shadow, b.shadow, 1),
  };
}

/** A glass far off the stage, for the shader's unused slots. */
export const FAR: Prim = prim(
  { cx: -1e4, cy: -1e4, hx: 1, hy: 1 },
  { group: 99 },
  LENS_PRESETS.clear,
  [1, 1, 1],
);
