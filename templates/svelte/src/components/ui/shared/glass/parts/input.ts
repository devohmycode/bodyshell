// A text field of liquid glass on a GlassStage. Type and its clear button pinches off its end as a droplet;
// clear it and the droplet melts back. When the browser finds the value invalid (a form's submit), the field
// shakes and the message rises under it, then floats away. Values from the liquid-glass kit (glass-input.tsx,
// DROPLET_GAP and the droplet springs of engine.ts).
// GlassInput.svelte puts this part on its stage and keeps it in step with its properties.

import type { Prim } from '../lens'
import {
  clamp,
  DROPLET_GAP,
  lerp,
  light,
  lightVec,
  reduced,
  smooth,
  SPR,
  spring,
  springEasing,
  step,
  stepLight,
  TAU,
} from '../motion'
import { listen } from '../press'
import { ask, type Part, type Stage } from '../stage'

/** The shake: ±2 px, in five 40 ms legs. */
const SHAKE = [0, -2, 2, -2, 2, 0] as const
/** How a message comes up: a spring of 0.24 s. */
const PILL_IN = springEasing(TAU / 0.24, 0.8)
/** The class of a message's pill (GlassInput.svelte styles it). */
const PILL = 'glass-input__pill'

interface Parts {
  readonly root: HTMLElement
  readonly field: HTMLElement
  readonly input: HTMLInputElement
  readonly clear: HTMLButtonElement
  readonly pills: HTMLElement
  readonly message: HTMLElement
}

export class InputPart implements Part {
  readonly stage: Stage
  readonly el: Parts
  /** The message for a value the browser finds invalid. */
  invalidMessage: ((validity: ValidityState) => string) | undefined = undefined
  private readonly group: number
  private readonly t = spring()
  private closing = 0
  private readonly light = light()
  private held = false
  private shakeAt = -1
  private shift = 0
  private busyUntil = 0
  private pillTimer = 0
  private width = 1
  private body: { cx: number; cy: number; hx: number; hy: number } | null = null
  private drop: { cx: number; cy: number; hx: number; hy: number; k: number } | null = null
  private readonly off: () => void

  constructor(stage: Stage, el: Parts) {
    this.stage = stage
    this.el = el
    this.group = stage.group()
    const field = listen(el.field)
    field.on('pointerdown', (e) => {
      const p = stage.toBox(e)
      const r = stage.rectOf(el.field)
      this.held = true
      this.light.liAt = [p[0] - (r.x + r.w / 2), p[1] - (r.y + r.h / 2)]
      ask()
    })
    for (const type of ['pointerup', 'pointercancel', 'pointerleave'] as const) {
      field.on(type, () => {
        this.held = false
        ask()
      })
    }
    const input = listen(el.input)
    input.on('input', () => {
      this.sync()
      // The message leaves once the value is valid again.
      if (el.input.validity.valid) this.unflag()
    })
    input.on('invalid', (e) => {
      const text = this.invalidMessage?.(el.input.validity)
      if (text === undefined) return
      e.preventDefault()
      this.flag(text)
    })
    const clear = listen(el.clear)
    clear.on('click', () => {
      // Through the value's own setter and an input event, so a controlled field hears it too.
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(el.input, '')
      el.input.dispatchEvent(new Event('input', { bubbles: true }))
      el.input.focus()
    })
    this.off = () => {
      field.off()
      input.off()
      clear.off()
    }
    this.sync()
  }

  dispose(): void {
    this.off()
    clearTimeout(this.pillTimer)
    this.el.root.style.translate = ''
  }

  /** Out while there is text: the field makes room and the clear button comes in. */
  sync(): void {
    const out = this.el.input.value !== ''
    this.el.field.toggleAttribute('data-out', out)
    this.el.clear.tabIndex = out ? 0 : -1
    this.el.clear.setAttribute('aria-hidden', String(!out))
    this.busyUntil = performance.now() + 360
    ask()
  }

  flag(text: string): void {
    const { input, message, pills } = this.el
    message.textContent = text
    input.setAttribute('aria-invalid', 'true')
    input.focus()
    // The shake restarts unless one began under 60 ms ago.
    const now = performance.now()
    if (!reduced() && (this.shakeAt < 0 || now - this.shakeAt >= 60)) this.shakeAt = now
    for (const old of Array.from(pills.children)) this.leave(old as HTMLElement)
    const pill = document.createElement('span')
    pill.className = PILL
    pill.textContent = text
    pills.append(pill)
    if (typeof pill.animate === 'function') {
      if (reduced())
        pill.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, easing: 'ease-out' })
      else
        pill.animate(
          [
            { opacity: 0, transform: 'translateY(20px) scale(.9)', filter: 'blur(4px)' },
            { opacity: 1, transform: 'none', filter: 'blur(0)' },
          ],
          { duration: PILL_IN.ms, easing: PILL_IN.easing },
        )
    }
    clearTimeout(this.pillTimer)
    this.pillTimer = window.setTimeout(() => this.leave(pill), 2000)
    ask()
  }

  unflag(): void {
    this.el.input.removeAttribute('aria-invalid')
    this.el.message.textContent = ''
    for (const pill of Array.from(this.el.pills.children)) this.leave(pill as HTMLElement)
  }

  private leave(pill: HTMLElement): void {
    if (pill.dataset['leaving']) return
    pill.dataset['leaving'] = '1'
    if (typeof pill.animate !== 'function') {
      pill.remove()
      return
    }
    const still = reduced()
    const animation = pill.animate(
      still
        ? [{ opacity: 1 }, { opacity: 0 }]
        : [{}, { opacity: 0, transform: 'translateY(-20px) scale(1.4)', filter: 'blur(12px)' }],
      still
        ? { duration: 150, easing: 'ease-out', fill: 'forwards' }
        : { duration: 300, easing: 'cubic-bezier(0,0,.58,1)', fill: 'forwards' },
    )
    animation.onfinish = () => pill.remove()
  }

  step(dt: number): boolean {
    let m = performance.now() < this.busyUntil
    const w = this.el.field.offsetWidth
    if (Math.abs(w - this.width) > 0.01) {
      this.width = w
      m = true
    }
    const out = this.el.input.value !== ''
    if (this.el.field.hasAttribute('data-out') !== out) this.sync()
    const [omega, zeta] = out ? SPR.dropOut : SPR.dropIn
    if (step(this.t, out ? 1 : 0, omega, zeta, dt, 5e-4)) m = true
    const closing = clamp(this.closing + (out ? -1 : 1) * dt * 12)
    if (closing !== this.closing) {
      this.closing = closing
      m = true
    }
    if (stepLight(this.light, this.held, dt)) m = true
    // The shake: five 40 ms legs, each eased in.
    this.shift = 0
    if (this.shakeAt >= 0) {
      const t = (performance.now() - this.shakeAt) / 40
      if (t >= 5) this.shakeAt = -1
      else {
        const i = Math.floor(t)
        this.shift = lerp(SHAKE[i] ?? 0, SHAKE[i + 1] ?? 0, Math.pow(t - i, 1.7))
        m = true
      }
    }
    return m
  }

  place(): void {
    this.el.root.style.translate = this.shift ? `${this.shift.toFixed(2)}px 0` : ''
    const r = this.stage.rectOf(this.el.field)
    const { w, h } = r
    const cx = r.x + w / 2
    const cy = r.y + h / 2
    const t = clamp(this.t.v, 0, 1.06)
    const pull = h * (1 + DROPLET_GAP) * t
    const hy = h / 2
    this.body = { cx: cx - pull / 2, cy, hx: w / 2 - pull / 2, hy }
    const bridge = 0.34 * h * smooth(0, 0.15, t) * (1 - smooth(0.8, 1, t))
    const dip = Math.hypot(hy, pull / 2) - hy
    this.drop =
      t > 0.001
        ? {
            cx: cx + w / 2 - h / 2,
            cy,
            hx: hy,
            hy,
            k: lerp(bridge, Math.min(bridge, 4 * dip), this.closing),
          }
        : null
  }

  shapes(list: Prim[]): void {
    const body = this.body
    if (!body) return
    const h = body.hy * 2
    const look = {
      group: this.group,
      bend: (44 * h) / 120,
      bevel: (50.4 * h) / 120,
      mag: 0,
      disp: 0.12,
      frost: 0,
      tint: this.stage.tint(0.6),
      shadow: 0.45,
    }
    list.push(this.stage.prim(body, { ...look, light: lightVec(this.light, body) }))
    if (this.drop)
      list.push(
        this.stage.prim(this.drop, { ...look, k: Math.max(this.drop.k, 1e-3), r: this.drop.hy }),
      )
  }
}
