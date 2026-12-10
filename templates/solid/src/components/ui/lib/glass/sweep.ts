// Sweep: the stage turns behind a wave of colour. While the work runs the stage leans in, is struck further in
// when it is done, and a wave crosses it, bending and blurring the picture as it passes, the new page behind it
// and its colour left on the edges (the liquid-glass kit's glass-sweep.ts, see motion.ts; the wave after
// Distortion Waves 0.1.0 by Jakub Antalik, https://libraries.dev/waves,
// https://github.com/Jakubantalik/Libraries.dev, whose timeline, constants and shader this ports as formulas):
//
// MIT License. Copyright (c) 2026 Jakub Antalik.
// Permission is hereby granted, free of charge, to any person obtaining a copy of this software and
// associated documentation files (the "Software"), to deal in the Software without restriction,
// including without limitation the rights to use, copy, modify, merge, publish, distribute,
// sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is
// furnished to do so, subject to the following conditions: The above copyright notice and this
// permission notice shall be included in all copies or substantial portions of the Software.
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT
// NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
// NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM,
// DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
// OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
import { makeProgram, newTexture, type Program, type Rgb } from "./lens.ts";
import { bezier, clamp, lerp, smooth, TAU } from "./motion.ts";

export const SWEEP_FRAG = `#version 300 es
precision highp float;
uniform vec2 uSize, uTexSize;
uniform float uDpr, uRing, uRadius, uStartR, uEnergy, uGlow, uTime, uRim, uCleared, uK, uSwell;
uniform vec2 uO, uDir;
uniform vec4 uC1, uC2, uC3;
uniform vec3 uPal[7];
uniform vec3 uAhead, uBehind;
uniform sampler2D uOld, uNew;
out vec4 o;
vec3 pic(sampler2D t, vec2 p, float lod){ vec2 uv = vec2(p.x / uTexSize.x, 1.0 - p.y / uTexSize.y); return textureLod(t, clamp(uv, vec2(0.001), vec2(0.999)), lod).rgb; }
vec3 pal(float f){ f = fract(f) * 7.0; int i = int(floor(f)); float t = smoothstep(0.0, 1.0, fract(f)); return mix(uPal[i], uPal[(i + 1) % 7], t); }
void main(){
  vec2 px = vec2(gl_FragCoord.x, uSize.y * uDpr - gl_FragCoord.y) / uDpr;
  float K = uK;
  vec2 q = px - uO, side = vec2(-uDir.y, uDir.x);
  float l, along, ang = atan(q.y, q.x); vec2 n;
  if (uRing > 0.5) { l = length(q); n = q / max(l, 1e-3); along = ang / 6.2831853; }
  else { l = dot(q, uDir); n = uDir; along = dot(q, side) * 0.00136 / K; }
  float bend = uRing > 0.5 ? 0.62 * sin(2.0 * ang + 1.1 * uTime) + 0.38 * sin(3.0 * ang - 1.5 * uTime + 1.7)
    : 0.62 * sin(dot(q, side) / K * 0.0058 + 1.1 * uTime) + 0.38 * sin(2.1 * dot(q, side) / K * 0.0058 - 1.5 * uTime + 1.7);
  float dk = ((l - uRadius) + uSwell * bend) / K;
  float held = uRing > 0.5 ? smoothstep(0.9 * uStartR, 1.8 * uStartR, length(q)) : 1.0;
  // The lens of the front: the picture pushed along the front's normal, blurred around it, its colours split.
  float u = dk / (uC1.y * (dk > 0.0 ? 0.85 : 1.5));
  vec2 off = n * uEnergy * uC1.x * K * exp(-u * u) * held;
  float sig = uEnergy * max(uC2.x, 7.0) * exp(-pow(dk / (dk > 0.0 ? uC2.y : uC2.z), 2.0)) * held * K;
  float lod = sig < 0.5 ? 0.0 : max(0.0, log2(sig * uDpr * 0.8));
  vec2 sp = px - off, ab = off * uC1.z * 0.5;
  vec3 oldC = vec3(pic(uOld, sp + ab, lod).r, pic(uOld, sp, lod).g, pic(uOld, sp - ab, lod).b);
  vec3 newC = vec3(pic(uNew, sp + ab, lod).r, pic(uNew, sp, lod).g, pic(uNew, sp - ab, lod).b);
  vec3 col = mix(newC, oldC, uCleared > 0.5 ? 0.0 : smoothstep(-60.0, 60.0, dk));
  // The colour on the front: ahead a short smooth rise, behind a long tail.
  float a = 0.0;
  if (dk >= 0.0 && dk < uC2.w) { float k = 1.0 - dk / uC2.w; a = k * k * k * (k * (6.0 * k - 15.0) + 10.0); }
  else if (dk < 0.0) a = pow(1.0 - clamp(-dk / (uC3.x * 0.95), 0.0, 1.0), 2.3);
  float inset = min(min(px.x, px.y), min(uSize.x - px.x, uSize.y - px.y)) / K;
  a *= uGlow * uC3.y * mix(0.6, 1.0, exp(-inset / 140.0));
  vec3 band = pal(0.62 + along + 0.13 * uTime + 0.0015 * dk);
  band = mix(band, uAhead, 0.5 * exp(-pow((dk - 30.0) / 50.0, 2.0)));
  band = mix(band, uBehind, 0.5 * exp(-pow((dk + 84.0) / 72.0, 2.0)));
  band = mix(band, vec3(0.99), 0.7 * exp(-pow((dk + 8.0) / 26.0, 2.0)));
  col = mix(col, band, clamp(a, 0.0, 1.0));
  // The colour it leaves on the edges, where the front has passed, and a hairline on the very edge.
  float passed = 1.0 - smoothstep(-91.0, 65.0, dk);
  vec3 rimC = pal(atan(px.y - uSize.y * 0.5, px.x - uSize.x * 0.5) / 6.2831853 + uTime * 0.27 + inset * 0.0012);
  col = mix(col, rimC, clamp(exp(-pow(inset / 14.0, 2.0)) * passed * uRim, 0.0, 1.0));
  col = mix(col, mix(rimC, vec3(1.0), 0.6), clamp((1.0 - smoothstep(0.5, 1.5, inset)) * 0.9 * uRim * passed, 0.0, 1.0));
  o = vec4(col, 1.0);
}`;

const SWEEP_UNIFORMS = [
  "uSize",
  "uTexSize",
  "uDpr",
  "uRing",
  "uRadius",
  "uStartR",
  "uEnergy",
  "uGlow",
  "uTime",
  "uRim",
  "uCleared",
  "uK",
  "uSwell",
  "uO",
  "uDir",
  "uC1",
  "uC2",
  "uC3",
  "uPal",
  "uAhead",
  "uBehind",
  "uOld",
  "uNew",
] as const;
type SweepUniform = (typeof SWEEP_UNIFORMS)[number];

/** The wave from a side and the ring from a point: sizes in pixels, times in seconds. */
export const WAVE = {
  side: {
    amp: 34,
    lens: 150,
    ab: 0.78,
    swell: 22,
    blur: 18,
    ahead: 90,
    behind: 240,
    lead: 130,
    tail: 300,
    strength: 0.92,
    rim: 0.82,
    travel: 2.28,
    total: 3.12,
  },
  ring: {
    amp: 20.4,
    lens: 90,
    ab: 0,
    swell: 13.2,
    blur: 10.8,
    ahead: 54,
    behind: 144,
    lead: 78,
    tail: 180,
    strength: 0.6,
    rim: 0.6,
    travel: 3.43,
    total: 3.93,
  },
} as const;
export type WaveTune = (typeof WAVE)[keyof typeof WAVE];
export const WAVE_EASE = bezier(0.22, 1, 0.36, 1);

/** The wave's colours: seven stops around the front, a lighter one ahead and a deeper one behind. */
export interface Palette {
  readonly stops: readonly Rgb[];
  readonly ahead: Rgb;
  readonly behind: Rgb;
}

const mix3 = (a: Rgb, b: Rgb, t: number): Rgb => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
];

/** The kit's palette (a cosine palette, sampled seven times), or four colours of your own: deep, vivid, light, pale. */
export function palette(colors: readonly [Rgb, Rgb, Rgb, Rgb] | null): Palette {
  if (!colors) {
    const base = [0.3868, 0.4775, 0.9051];
    const amp = [0.3987, 0.2431, 0.0931];
    const phase = [0.4333, 0.0268, 0.7671];
    const at = (t: number): Rgb => {
      const c = [0, 1, 2].map((i) =>
        clamp((base[i] ?? 0) + (amp[i] ?? 0) * Math.cos(TAU * (0.5 * t + (phase[i] ?? 0)))),
      );
      return [c[0] ?? 0, c[1] ?? 0, c[2] ?? 0];
    };
    return {
      stops: Array.from({ length: 7 }, (_, i) => at(i / 7)),
      ahead: mix3(at(0.2), [1, 1, 1], 0.45),
      behind: mix3(at(0.7), [0, 0, 0], 0.3),
    };
  }
  const [deep, vivid, light, pale] = colors;
  return {
    stops: [vivid, light, deep, pale, vivid, mix3(light, pale, 0.5), mix3(vivid, deep, 0.5)],
    ahead: pale,
    behind: deep,
  };
}

/** One crossing of the wave: where it starts, how it goes, and the pages on either side of it. */
export interface Wave {
  readonly t0: number;
  readonly ring: boolean;
  readonly tune: WaveTune;
  readonly dir: readonly [number, number];
  /** The wave's scale: 1 on a phone-sized stage. */
  readonly k: number;
  readonly at: readonly [number, number];
  readonly startR: number;
  /** How far the front goes before the whole stage is behind it. */
  readonly crossed: number;
  readonly palette: Palette;
  readonly old: HTMLCanvasElement;
  readonly next: HTMLCanvasElement;
}

/** The wave's own picture: the old and the new pages mixed across its front, drawn into a texture. */
export class SweepPass {
  private program: Program<SweepUniform> | null = null;
  private fbo: WebGLFramebuffer | null = null;
  private target: WebGLTexture | null = null;
  private size: [number, number] = [0, 0];
  private oldTexture: WebGLTexture | null = null;
  private newTexture: WebGLTexture | null = null;
  private loaded: Wave | null = null;

  /** Draws the wave at `t` seconds into its texture (the canvas's pixel size, the stage's CSS size); null if it cannot. */
  draw(
    gl: WebGL2RenderingContext,
    wave: Wave,
    t: number,
    cw: number,
    ch: number,
    w: number,
    h: number,
  ): WebGLTexture | null {
    // A context lost and restored drops every object: they are made again.
    if (this.program && !gl.isProgram(this.program.program)) {
      this.program = null;
      this.fbo = this.target = this.oldTexture = this.newTexture = null;
      this.loaded = null;
      this.size = [0, 0];
    }
    this.program ??= makeProgram(gl, SWEEP_FRAG, SWEEP_UNIFORMS);
    const program = this.program;
    if (!program) return null;
    if (this.loaded !== wave) {
      this.oldTexture = upload(gl, (this.oldTexture ??= newTexture(gl)), wave.old);
      this.newTexture = upload(gl, (this.newTexture ??= newTexture(gl)), wave.next);
      this.loaded = wave;
    }
    if (!this.fbo || !this.target || this.size[0] !== cw || this.size[1] !== ch) {
      this.target ??= gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, this.target);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, cw, ch, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      this.fbo ??= gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.target, 0);
      this.size = [cw, ch];
    }
    const C = wave.tune;
    const x = clamp(t / C.travel);
    const moved = WAVE_EASE(x);
    const radius = wave.startR + (wave.crossed + 100 * wave.k - wave.startR) * moved;
    const settling = 1 - smooth(0.2, 0.55, x);
    const u = program.uniforms;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.viewport(0, 0, cw, ch);
    gl.useProgram(program.program);
    gl.uniform2f(u.uSize, w, h);
    gl.uniform2f(u.uTexSize, w, h);
    gl.uniform1f(u.uDpr, cw / w);
    gl.uniform1f(u.uRing, wave.ring ? 1 : 0);
    gl.uniform1f(u.uRadius, radius);
    gl.uniform1f(u.uStartR, wave.startR);
    gl.uniform1f(u.uEnergy, smooth(0, 0.05, x) * settling);
    gl.uniform1f(u.uGlow, smooth(0, 0.07, x) * settling);
    gl.uniform1f(u.uTime, t);
    gl.uniform1f(u.uK, wave.k);
    gl.uniform1f(u.uSwell, C.swell * wave.k * smooth(0, 0.3, moved));
    gl.uniform1f(u.uRim, C.rim * smooth(0, 0.1, x) * (1 - smooth(0.6, 1, t / C.total)));
    gl.uniform1f(u.uCleared, radius > wave.crossed ? 1 : 0);
    gl.uniform2f(u.uO, wave.at[0], wave.at[1]);
    gl.uniform2f(u.uDir, wave.dir[0], wave.dir[1]);
    gl.uniform4f(u.uC1, C.amp, C.lens, C.ab, C.swell);
    gl.uniform4f(u.uC2, C.blur, C.ahead, C.behind, C.lead);
    gl.uniform4f(u.uC3, C.tail, C.strength, C.rim, 0);
    gl.uniform3fv(u.uPal, wave.palette.stops.flat());
    gl.uniform3fv(u.uAhead, [...wave.palette.ahead]);
    gl.uniform3fv(u.uBehind, [...wave.palette.behind]);
    gl.uniform1i(u.uOld, 0);
    gl.uniform1i(u.uNew, 1);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.oldTexture);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.newTexture);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.target);
    gl.generateMipmap(gl.TEXTURE_2D);
    return this.target;
  }

  /** Lets go of every object it holds. */
  dispose(gl: WebGL2RenderingContext | null): void {
    if (gl && this.program && gl.isProgram(this.program.program)) {
      gl.deleteProgram(this.program.program);
      gl.deleteFramebuffer(this.fbo);
      for (const texture of [this.target, this.oldTexture, this.newTexture])
        gl.deleteTexture(texture);
    }
    this.program = null;
    this.fbo = this.target = this.oldTexture = this.newTexture = null;
    this.loaded = null;
  }
}

function upload(
  gl: WebGL2RenderingContext,
  texture: WebGLTexture,
  source: HTMLCanvasElement,
): WebGLTexture {
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  gl.generateMipmap(gl.TEXTURE_2D);
  return texture;
}
