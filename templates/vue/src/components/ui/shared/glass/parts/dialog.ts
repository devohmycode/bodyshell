// A dialog of liquid glass on a GlassStage: a glass button opens a pane of frosted glass over the stage. The
// pane rises a little past its size, then settles, while the stage dims behind it and the button fades out.
// Escape and a press outside ask to close it; focus stays in the pane while it is open, and goes back to the
// button after. A button marked `data-glass-close` lets in the soft light of a choice where it is pressed.
// The pane and the dim cover the stage: put the dialog straight in its GlassStage. Values from the
// liquid-glass kit (glass-dialog.tsx, the Card's glass).
// GlassDialog.vue puts this part on its stage and keeps it in step with its properties.

import type { Prim } from '../lens'
import {
  cardBend,
  choiceFlash,
  choiceVec,
  landChoice,
  light,
  lightVec,
  reduced,
  stepChoice,
  stepLight,
} from '../motion'
import { bindPress, listen, Press } from '../press'
import { ask, type Part, type Stage } from '../stage'

/** The pane's rise: 0.6 s, a little past its size, then back (the kit's spring as a CSS curve). */
const RISE =
  'linear(0,.094,.303,.54,.752,.914,1.02,1.076,1.094,1.089,1.07,1.048,1.027,1.011,1,.993,.991,.991,.993,.995,1)'
const FOCUSABLE =
  "input:not([disabled]),select:not([disabled]),textarea:not([disabled]),button:not([disabled]),[href],[tabindex]:not([tabindex='-1'])"

interface Parts {
  readonly trigger: HTMLButtonElement
  readonly wrap: HTMLElement
  readonly pane: HTMLElement
  readonly dim: HTMLElement
}

export class DialogPart implements Part {
  readonly stage: Stage
  readonly el: Parts
  open = false
  onClose: () => void = () => {}
  private readonly group: number
  private readonly paneGroup: number
  private readonly pr = new Press()
  private bw = 1
  private bh = 48
  private brest: [number, number] = [0, 0]
  private animUntil = 0
  private alpha = 0
  private pg: { cx: number; cy: number; hx: number; hy: number; k: number } | null = null
  private readonly light = light()
  private held = false
  private readonly fl = choiceFlash()
  private hideTimer = 0
  private readonly off: () => void

  constructor(stage: Stage, el: Parts) {
    this.stage = stage
    this.el = el
    this.group = stage.group()
    this.paneGroup = stage.group()
    const unbind = bindPress(el.trigger, this.pr, stage, { keys: true, geo: () => this.pr.g })
    const pane = listen(el.pane)
    // A press on the pane lights it there; a press on a closing button also lets in the soft light of a choice.
    pane.on('pointerdown', (e) => {
      if (e.button !== 0 || !this.pg) return
      const p = stage.toBox(e)
      this.held = true
      this.light.liAt = [p[0] - this.pg.cx, p[1] - this.pg.cy]
      if (e.target instanceof Element && e.target.closest('[data-glass-close]'))
        landChoice(this.fl, this.light.liAt[0], this.light.liAt[1])
      ask()
    })
    for (const type of ['pointerup', 'pointercancel', 'pointerleave'] as const) {
      pane.on(type, () => {
        this.held = false
        ask()
      })
    }
    pane.on('keydown', (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        this.onClose()
        return
      }
      if (
        (e.key === ' ' || e.key === 'Enter') &&
        e.target instanceof Element &&
        e.target.closest('[data-glass-close]') &&
        this.pg
      ) {
        const r = stage.rectOf(e.target)
        landChoice(this.fl, r.x + r.w / 2 - this.pg.cx, r.y + r.h / 2 - this.pg.cy)
        ask()
      }
      if (e.key !== 'Tab') return
      // Focus stays in the pane.
      const focusable = Array.from(el.pane.querySelectorAll<HTMLElement>(FOCUSABLE))
      const index = focusable.indexOf(document.activeElement as HTMLElement)
      e.preventDefault()
      focusable[(index + (e.shiftKey ? -1 : 1) + focusable.length) % focusable.length]?.focus()
    })
    const dim = listen(el.dim)
    dim.on('pointerdown', () => this.onClose())
    this.off = () => {
      unbind()
      pane.off()
      dim.off()
    }
  }

  dispose(): void {
    this.off()
    clearTimeout(this.hideTimer)
    this.el.trigger.style.translate = ''
    this.el.trigger.style.scale = ''
    this.el.wrap.style.opacity = ''
  }

  show(): void {
    if (this.open) return
    this.open = true
    clearTimeout(this.hideTimer)
    const { pane, dim } = this.el
    pane.hidden = false
    dim.hidden = false
    for (const a of [...pane.getAnimations(), ...dim.getAnimations()]) a.cancel()
    pane.inert = dim.inert = false
    this.animUntil = 0
    if (!reduced() && typeof pane.animate === 'function') {
      pane.animate([{ scale: 0.92 }, { scale: 1 }], { id: 'ui-motion', duration: 600, easing: RISE, fill: 'both' })
      for (const layer of [pane, dim])
        layer.animate([{ opacity: 0 }, { opacity: 1 }], {
          id: 'ui-motion',
          duration: 200,
          easing: 'ease-out',
          fill: 'both',
        })
      this.animUntil = performance.now() + 650
    }
    // The first field takes the focus, its text selected; else the first control.
    const first = pane.querySelector<HTMLElement>('input,textarea') ?? pane.querySelector<HTMLElement>(FOCUSABLE)
    first?.focus({ preventScroll: true })
    if (first instanceof HTMLInputElement || first instanceof HTMLTextAreaElement) first.select()
    ask()
  }

  hide(): void {
    if (!this.open) return
    this.open = false
    const { pane, dim } = this.el
    for (const a of [...pane.getAnimations(), ...dim.getAnimations()]) a.cancel()
    pane.inert = dim.inert = true
    if (!reduced() && typeof pane.animate === 'function') {
      pane.animate(
        [
          { scale: 1, opacity: 1 },
          { scale: 0.97, opacity: 0 },
        ],
        {
          id: 'ui-motion',
          duration: 150,
          easing: 'cubic-bezier(.23,1,.32,1)',
          fill: 'both',
        },
      )
      dim.animate([{ opacity: 1 }, { opacity: 0 }], {
        id: 'ui-motion',
        duration: 150,
        easing: 'ease-out',
        fill: 'both',
      })
      this.animUntil = performance.now() + 220
      this.hideTimer = window.setTimeout(() => {
        if (this.open) return
        pane.hidden = dim.hidden = true
        ask()
      }, 170)
    } else {
      this.animUntil = 0
      pane.hidden = dim.hidden = true
    }
    this.el.trigger.focus({ preventScroll: true })
    ask()
  }

  step(dt: number): boolean {
    if (this.animUntil && reduced()) {
      this.animUntil = 0
      clearTimeout(this.hideTimer)
      if (!this.open) this.el.pane.hidden = this.el.dim.hidden = true
    }
    let m = performance.now() < this.animUntil
    const r = this.stage.rectOf(this.el.wrap)
    this.bw = r.w
    this.bh = r.h
    this.brest = [r.x + r.w / 2, r.y + r.h / 2]
    if (this.pr.step(dt, this.bw, this.bh, this.brest[0], this.brest[1], this.stage.pull)) m = true
    if (stepLight(this.light, this.held, dt)) m = true
    if (stepChoice(this.fl, dt, this.held)) m = true
    return m
  }

  place(): void {
    const g = this.pr.geo(this.bw, this.bh, this.brest[0], this.brest[1])
    const { trigger, pane, wrap } = this.el
    trigger.style.translate = `${this.pr.px.v.toFixed(2)}px ${this.pr.py.v.toFixed(2)}px`
    trigger.style.scale = `${(this.pr.scale.v * g.sx).toFixed(4)} ${(this.pr.scale.v * g.sy).toFixed(4)}`
    if (pane.hidden) {
      this.pg = null
      this.alpha = 0
    } else {
      const r = this.stage.rectOf(pane)
      const k = r.w / Math.max(pane.offsetWidth, 1)
      this.pg = { cx: r.x + r.w / 2, cy: r.y + r.h / 2, hx: r.w / 2, hy: r.h / 2, k }
      this.alpha = Number(getComputedStyle(pane).opacity)
    }
    // The trigger fades out under the pane.
    wrap.style.opacity = (1 - this.alpha).toFixed(3)
  }

  shapes(list: Prim[]): void {
    const g = this.pr.g
    const tint = this.stage.tint(0.6)
    list.push(
      this.stage.prim(g, {
        group: this.group,
        k: 1e-3,
        tint,
        alpha: 1 - this.alpha,
        light: this.pr.lightVec(g),
        flash: this.pr.flashVec(g),
      }),
    )
    const p = this.pg
    if (!p || this.alpha < 0.002) return
    list.push(
      this.stage.prim(p, {
        group: this.paneGroup,
        k: 1e-3,
        r: 38 * p.k,
        bevel: 12 * p.k,
        bend: cardBend() * p.k,
        mag: 0,
        disp: 0,
        frost: 10.25 * p.k,
        tint,
        sat: 1.5,
        shine: 0,
        shadow: 0,
        alpha: this.alpha,
        light: lightVec(this.light, p),
        flash: choiceVec(this.fl, p, 48),
      }),
    )
  }
}
