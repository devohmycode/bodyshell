// A toolbar of glass buttons: related actions share one body of glass that swells as a whole under the
// pointer, and an icon opens into its word while pointed at or focused. Bodies are of inverse, surface or
// clear glass; clear glass turns its text light over a dark picture. Values from the liquid-glass kit.
// GlassButtonGroup.svelte puts this part on its stage and keeps it in step with its properties.

import type { Prim } from '../lens'
import { clamp, COHESION, lerp, smooth } from '../motion'
import { bindPress, Press } from '../press'
import type { Part, Stage } from '../stage'

/** Inverse glass takes the text colour, surface glass the card's, clear glass the stage's tint. */
export type Material = 'inverse' | 'surface' | 'clear'

interface Body {
  readonly element: HTMLElement
  readonly pr: Press
  readonly group: number
  readonly unbind: () => void
  w: number
  h: number
  x: number
  y: number
  applied: [number, number]
  toneKey: string
  toneSource: HTMLCanvasElement | null
}

/** Every body of one toolbar on its stage. */
export class GroupPart implements Part {
  readonly stage: Stage
  readonly toolbar: HTMLElement
  /** Until when the glass follows the bodies' new sizes (an icon opening into its word). */
  followUntil = 0
  onKeep: (keep: boolean) => void = () => {}
  private keep: boolean | null = null
  private readonly bodies = new Map<HTMLElement, Body>()

  constructor(stage: Stage, toolbar: HTMLElement) {
    this.stage = stage
    this.toolbar = toolbar
  }

  dispose(): void {
    for (const body of this.bodies.values()) this.forget(body)
    this.bodies.clear()
  }

  private forget(body: Body): void {
    body.unbind()
    body.element.style.translate = ''
    body.element.style.scale = ''
  }

  /** The bodies in the toolbar now, each with its own press. */
  private sync(): Body[] {
    const found = Array.from(this.toolbar.querySelectorAll<HTMLElement>('[data-glass-body]'))
    for (const [element, body] of this.bodies) {
      if (!found.includes(element)) {
        this.forget(body)
        this.bodies.delete(element)
      }
    }
    return found.map((element) => {
      let body = this.bodies.get(element)
      if (!body) {
        const pr = new Press()
        // The whole body answers, wherever on it the pointer is; hover counts from a mouse only.
        const unbind = bindPress(element, pr, this.stage, { mouseOnly: true, geo: () => pr.g })
        body = {
          element,
          pr,
          group: this.stage.group(),
          unbind,
          w: 1,
          h: 1,
          x: 0,
          y: 0,
          applied: [0, 0],
          toneKey: '',
          toneSource: null,
        }
        this.bodies.set(element, body)
      }
      return body
    })
  }

  resize(width: number): void {
    const keep = width >= 440
    if (keep !== this.keep) {
      this.keep = keep
      this.onKeep(keep)
    }
  }

  step(dt: number): boolean {
    let moving = performance.now() < this.followUntil
    for (const b of this.sync()) {
      b.w = b.element.offsetWidth || 1
      b.h = b.element.offsetHeight || 1
      const rect = this.stage.rectOf(b.element)
      b.x = rect.x + rect.w / 2 - b.applied[0]
      b.y = rect.y + rect.h / 2 - b.applied[1]
      if (b.pr.step(dt, b.w, b.h, b.x, b.y, this.stage.pull)) moving = true
    }
    return moving
  }

  /** Clear glass takes the colour of what lies under it: its text turns light over a dark picture (data-glass-tone). */
  private tone(b: Body): void {
    const s = this.stage
    const source = s.backdrop
    if (b.element.dataset['material'] !== 'clear' || !source || s.state !== 'ready') return
    const key = `${Math.round(b.x / 4)},${Math.round(b.y / 4)},${b.w},${s.lens.tint},${s.dark},${s.texSize.join('x')}`
    if (key === b.toneKey && source === b.toneSource) return
    b.toneKey = key
    b.toneSource = source
    try {
      const k = source.width / s.texSize[0]
      const pixels = source
        .getContext('2d', { willReadFrequently: true })
        ?.getImageData(
          Math.max(0, Math.round((b.x - b.w / 2) * k)),
          Math.round(b.y * k),
          Math.max(1, Math.round(b.w * k)),
          1,
        ).data
      if (!pixels) return
      let sum = 0
      for (let i = 0; i < pixels.length; i += 4) {
        sum +=
          (0.2126 * (pixels[i] ?? 0) +
            0.7152 * (pixels[i + 1] ?? 0) +
            0.0722 * (pixels[i + 2] ?? 0)) /
          255
      }
      const under = sum / (pixels.length / 4)
      const seen = lerp(under, s.dark ? 0 : 1, s.lens.tint * 0.85)
      b.element.dataset['tone'] = seen < 0.45 ? 'light' : 'dark'
    } catch (error) {
      console.warn(error)
    }
  }

  place(): void {
    for (const b of this.bodies.values()) {
      this.tone(b)
      const g = b.pr.geo(b.w, b.h, b.x, b.y)
      b.applied = [b.pr.px.v, b.pr.py.v]
      b.element.style.translate = `${b.pr.px.v.toFixed(2)}px ${b.pr.py.v.toFixed(2)}px`
      b.element.style.scale = `${(b.pr.scale.v * g.sx).toFixed(4)} ${(b.pr.scale.v * g.sy).toFixed(4)}`
    }
  }

  shapes(list: Prim[]): void {
    const k = clamp(COHESION.reach * 40, COHESION.reachMin, COHESION.reachMax)
    const bodies = [...this.bodies.values()]
    for (const b of bodies) {
      const g = b.pr.g
      let join = 0
      for (const o of bodies) {
        if (o === b) continue
        const gap = Math.max(
          Math.abs(o.pr.g.cx - g.cx) - o.pr.g.hx - g.hx,
          Math.abs(o.pr.g.cy - g.cy) - o.pr.g.hy - g.hy,
        )
        join = Math.max(join, smooth(k / 2, 0, gap))
      }
      const material = b.element.dataset['material']
      const tint =
        material === 'inverse'
          ? ([...this.stage.color('hsl(var(--fg))').rgb, 1.1] as const)
          : material === 'surface'
            ? ([...this.stage.color('hsl(var(--panel))').rgb, 1.1] as const)
            : this.stage.tint(this.stage.lens.tint)
      list.push(
        this.stage.prim(g, {
          group: b.group,
          k,
          tint,
          light: b.pr.lightVec(g),
          flash: b.pr.flashVec(g),
          cross: COHESION.light * join,
        }),
      )
    }
  }
}
