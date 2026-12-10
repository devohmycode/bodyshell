// A button of liquid glass on a GlassStage: it swells under the pointer, grows when pressed, follows a held
// pointer a little and swings back. It flashes where it was pressed and keeps a soft light there while
// held. Two glass buttons pulled together melt into one body, and a little of their light crosses over.
// GlassButton.svelte puts this part on its stage and keeps it in step with its properties.

import type { Prim } from '../lens'
import { clamp, COHESION, smooth } from '../motion'
import { bindPress, Press } from '../press'
import type { Part, Stage } from '../stage'

/** One glass button on its stage: measures where the button lies, moves its springs, draws its glass. */
export class ButtonPart implements Part {
  readonly stage: Stage
  readonly element: HTMLButtonElement
  readonly pr = new Press()
  readonly group: number
  pull = true
  /** How much of the stage's tint covers the glass, when not the stage's lens setting. */
  cover: number | undefined = undefined
  width = 1
  height = 1
  private rest: [number, number] = [0, 0]
  private applied: [number, number] = [0, 0]
  /** How fast the button's place at rest moves (it is carried by what holds it), in pixels a second. */
  private drift: [number, number] = [0, 0]
  private stepped = 0
  private readonly unbind: () => void

  constructor(stage: Stage, element: HTMLButtonElement) {
    this.stage = stage
    this.element = element
    this.group = stage.group()
    this.unbind = bindPress(element, this.pr, stage, {
      keys: true,
      geo: () => this.pr.g,
      can: () => !element.disabled,
    })
  }

  dispose(): void {
    this.unbind()
    this.element.style.translate = ''
    this.element.style.scale = ''
  }

  /** The button's size and its centre at rest, in the stage's coordinates (what is applied taken off). */
  private measure(): void {
    this.width = this.element.offsetWidth || 1
    this.height = this.element.offsetHeight || 1
    const rect = this.stage.rectOf(this.element)
    this.rest = [rect.x + rect.w / 2 - this.applied[0], rect.y + rect.h / 2 - this.applied[1]]
  }

  step(dt: number): boolean {
    const [x, y] = this.rest
    this.measure()
    // Carried along between two frames in a row, the glass stretches with the motion; a jump of the
    // layout, or the first frame after a still spell, is not a motion.
    const now = performance.now()
    const dx = this.rest[0] - x
    const dy = this.rest[1] - y
    this.drift = now - this.stepped < 50 && Math.hypot(dx, dy) < 48 ? [dx / dt, dy / dt] : [0, 0]
    this.stepped = now
    return this.pr.step(
      dt,
      this.width,
      this.height,
      this.rest[0],
      this.rest[1],
      this.pull && this.stage.pull && !this.element.disabled,
    )
  }

  place(): void {
    const pr = this.pr
    const g = pr.geo(this.width, this.height, this.rest[0], this.rest[1], this.drift)
    this.applied = [g.cx - this.rest[0], g.cy - this.rest[1]]
    this.element.style.translate = `${this.applied[0].toFixed(2)}px ${this.applied[1].toFixed(2)}px`
    this.element.style.scale = `${(pr.scale.v * g.sx).toFixed(4)} ${(pr.scale.v * g.sy).toFixed(4)}`
  }

  shapes(list: Prim[]): void {
    const g = this.pr.g
    // Melted into another glass button, a little of each one's light crosses the bridge.
    let k = clamp(COHESION.reach * this.height, COHESION.reachMin, COHESION.reachMax)
    let cross = 0
    for (const other of this.stage.parts) {
      if (!(other instanceof ButtonPart) || other === this) continue
      const o = other.pr.g
      const reach = clamp(
        COHESION.reach * Math.min(this.height, other.height),
        COHESION.reachMin,
        COHESION.reachMax,
      )
      const gap = Math.max(Math.abs(o.cx - g.cx) - o.hx - g.hx, Math.abs(o.cy - g.cy) - o.hy - g.hy)
      cross = Math.max(cross, COHESION.light * smooth(reach / 2, 0, gap))
      k = Math.min(k, reach)
    }
    const tint = this.cover === undefined ? {} : { tint: this.stage.tint(this.cover) }
    list.push(
      this.stage.prim(g, {
        group: this.group,
        k,
        ...tint,
        light: this.pr.lightVec(g),
        flash: this.pr.flashVec(g),
        cross,
      }),
    )
  }
}
