// A glass button's answer to the pointer: it swells while hovered, grows while pressed, follows a held
// pointer a little and swings back (the pull), flashes where it was pressed (GLOW) and keeps a soft light
// there while held (LIGHT). Values from the liquid-glass kit and Glass HQ's liquid-glass (see motion.ts).
import type { Geo, Vec4 } from './lens'
import {
  clamp,
  GLOW,
  GLOW_BRIEF,
  GLOW_SMALL,
  HOVER_GROW,
  HOVER_SCALE,
  lerp,
  LIGHT,
  MAX_GROW_PX,
  PRESS_SCALE,
  PULL,
  reduced,
  rubberBand,
  smooth,
  SPR,
  type Spring,
  spring,
  step,
  TAU,
} from './motion'
import { ask, type Stage } from './stage'

interface Tune {
  reach: number
  spread: number
  riseSpeed: number
  fadeSpeed: number
  spreadSpeed: number
  hold: number
}

/** The flash of a glass of this size: wide glass flashes wide, small glass small and slower. */
function flashTune(width: number, height: number, brief: boolean): Tune {
  const small = 1 - smooth(2, 2.4, width / Math.max(height, 1))
  const tune: Tune = {
    reach: lerp(GLOW.reach, GLOW_SMALL.reach, small),
    spread: lerp(GLOW.spread, GLOW_SMALL.spread, small),
    riseSpeed: lerp(GLOW.riseSpeed, GLOW_SMALL.riseSpeed, small),
    fadeSpeed: GLOW.fadeSpeed,
    spreadSpeed: GLOW.spreadSpeed,
    hold: GLOW.hold,
  }
  return brief ? { ...tune, ...GLOW_BRIEF } : tune
}

/** Where a pressed glass is this frame: centre, half size, stretch, press growth and hover growth. */
export interface PressGeo extends Geo {
  sx: number
  sy: number
  kp: number
  grow: number
  w: number
  h: number
}

/** The pointer that holds the glass: where it went down and where it is now, in stage coordinates. */
interface Holder {
  readonly id: number
  readonly x: number
  readonly y: number
  nowX: number
  nowY: number
}

export class Press {
  readonly press: Spring = spring()
  readonly scale: Spring = spring(1)
  readonly gx: Spring = spring()
  readonly gy: Spring = spring()
  readonly px: Spring = spring()
  readonly py: Spring = spring()
  readonly fl = { glow: spring(), spread: spring(), hold: 0, level: 0, x: 0, y: 0, brief: false }
  readonly li = { glow: spring(), x: 0, y: 0 }
  hovered = false
  pressed = false
  key = false
  by: Holder | null = null
  dragged = false
  suppress = false
  /** Seconds left of a pulse (it swells as if hovered and pressed) and of a nod (as if hovered). */
  downFor = 0
  hoverFor = 0
  readonly g: PressGeo = { cx: 0, cy: 0, hx: 1, hy: 1, sx: 1, sy: 1, kp: 1, grow: 0, w: 1, h: 1 }

  /** A press lands at (x, y) from the glass's centre: the flash comes up there (presses add up) and the light stays there. */
  start(
    x: number,
    y: number,
    { light = true, brief = false }: { light?: boolean; brief?: boolean } = {},
  ): void {
    if (light) {
      this.li.x = x
      this.li.y = y
    }
    if (reduced()) return
    const f = this.fl
    f.x = x
    f.y = y
    f.brief = brief
    f.level = Math.min(Math.max(f.glow.v, 0) + 1, GLOW.stack)
    f.hold = brief ? GLOW_BRIEF.hold : GLOW.hold
  }

  /** Moves every spring; (rx, ry) is the glass's centre at rest. True while anything moves. */
  step(
    dt: number,
    width: number,
    height: number,
    rx: number,
    ry: number,
    pullable: boolean,
  ): boolean {
    let moving = false
    const size = Math.max(width, height)
    const small = size <= PULL.smallUntil
    const pulsing = this.downFor > 0
    const nodding = this.hoverFor > 0
    if (pulsing || nodding) moving = true
    this.downFor = Math.max(0, this.downFor - dt)
    this.hoverFor = Math.max(0, this.hoverFor - dt)
    const down = this.pressed || this.key || pulsing
    const hover = this.hovered || nodding || pulsing ? 1 : 0
    const most = 1 + (2 * MAX_GROW_PX) / width
    // Press grows the glass and its content; hover swells it on two springs out of phase (a wobbling drop).
    if (step(this.press, down ? 1 : 0, ...SPR.press, dt, 5e-4)) moving = true
    const scaleTo = down ? Math.min(PRESS_SCALE, most) : hover ? Math.min(HOVER_SCALE, most) : 1
    if (step(this.scale, scaleTo, ...SPR.press, dt, 5e-4)) moving = true
    if (step(this.gx, hover, ...SPR.hoverX, dt, 5e-4)) moving = true
    if (step(this.gy, hover, ...SPR.hoverY, dt, 5e-4)) moving = true
    // Pull: small glass follows from the point it was pressed at, larger glass once the pointer is past its edge.
    let tx = 0
    let ty = 0
    const by = this.by
    const pulling = pullable && by !== null && !reduced()
    if (pulling) {
      const dx = small ? by.nowX - by.x : by.nowX - clamp(by.nowX, rx - width / 2, rx + width / 2)
      const dy = small ? by.nowY - by.y : by.nowY - clamp(by.nowY, ry - height / 2, ry + height / 2)
      const limit = small
        ? PULL.smallReach + PULL.smallReachPerPx * size
        : Math.min(PULL.reachMax, PULL.reach + PULL.reachPerPx * size)
      tx = rubberBand(dx, limit, PULL.resistance)
      ty = rubberBand(dy, limit, PULL.resistance)
    }
    const omega = pulling ? TAU / (PULL.follow + PULL.followPerPx * size) : TAU / PULL.release
    const zeta = pulling ? 1 : 1 - PULL.releaseBounce
    if (step(this.px, tx, omega, zeta, dt, 0.01)) moving = true
    if (step(this.py, ty, omega, zeta, dt, 0.01)) moving = true
    if (pulling) moving = true
    // The flash (GLOW): comes up, holds for as long as the press (and `hold` at least), fades as it spreads.
    const f = this.fl
    const tune = flashTune(width, height, f.brief)
    const lit = this.pressed || this.key || f.hold > 0
    const holding = f.hold > 0
    f.hold = Math.max(0, f.hold - dt)
    const rising = step(
      f.glow,
      lit ? f.level : 0,
      lit ? tune.riseSpeed : tune.fadeSpeed,
      1,
      dt,
      0.002,
    )
    const spreading = step(
      f.spread,
      lit || f.glow.v > 0.004 ? 1 : 0,
      tune.spreadSpeed,
      1,
      dt,
      0.002,
    )
    if (holding || rising || (spreading && f.glow.v > 0.004)) moving = true
    // The light (LIGHT): up in about 0.24 s with a little overshoot while held, down in 0.42 s.
    const held = this.pressed || this.key
    const omegaLight = TAU / (held ? LIGHT.rise : LIGHT.fade)
    if (step(this.li.glow, held ? 1 : 0, omegaLight, held ? 1 - LIGHT.riseBounce : 1, dt, 0.002))
      moving = true
    return moving
  }

  /** Where the glass is this frame (centre cx, cy at rest), how large and how stretched. */
  geo(
    width: number,
    height: number,
    cx: number,
    cy: number,
    drift?: readonly [number, number],
  ): PressGeo {
    const size = Math.max(width, height)
    const small = size <= PULL.smallUntil
    const most = small ? PULL.smallStretchMax : PULL.stretchMax
    const along = (pull: Spring, length: number, speed: number) =>
      Math.min(
        most,
        (PULL.stretch * Math.abs(pull.v)) / length +
          PULL.stretchPerSpeed * Math.abs(pull.vel) +
          PULL.stretchPerDrift * Math.abs(speed),
      )
    const still = reduced()
    const kx = still ? 0 : along(this.px, width, drift ? drift[0] : 0)
    const ky = still ? 0 : along(this.py, height, drift ? drift[1] : 0)
    const sx = (1 + kx) / Math.sqrt(1 + ky)
    const sy = (1 + ky) / Math.sqrt(1 + kx)
    const kp = lerp(
      1,
      Math.min(PRESS_SCALE, 1 + (2 * MAX_GROW_PX) / width),
      clamp(this.press.v, -0.12, 1.15),
    )
    const grow = height * HOVER_GROW
    const g = this.g
    g.cx = cx + this.px.v
    g.cy = cy + this.py.v
    g.hx = ((width / 2) * kp + grow * this.gx.v) * sx
    g.hy = ((height / 2) * kp + grow * this.gy.v) * sy
    g.sx = sx
    g.sy = sy
    g.kp = kp
    g.grow = grow
    g.w = width
    g.h = height
    return g
  }

  lightVec(g: PressGeo): Vec4 {
    return [
      g.cx + this.li.x,
      g.cy + this.li.y,
      clamp(LIGHT.size * Math.max(g.w, g.h), LIGHT.sizeMin, LIGHT.sizeMax),
      LIGHT.strength * Math.max(0, this.li.glow.v),
    ]
  }

  flashVec(g: PressGeo): Vec4 {
    const f = this.fl
    const tune = flashTune(g.w, g.h, f.brief)
    return [
      g.cx + f.x,
      g.cy + f.y,
      g.h * (tune.reach + tune.spread * clamp(f.spread.v)),
      (f.glow.v > 0.004 ? f.glow.v : 0) * GLOW.amount,
    ]
  }
}

/** How a glass host answers: where its glass is, whether it answers now, and what a drag or a click does. */
export interface PressOptions {
  readonly geo: () => Geo
  readonly can?: () => boolean
  /** Hover counts from a mouse only (else from anything but touch). */
  readonly mouseOnly?: boolean
  /** Space and Enter light it as a press does. */
  readonly keys?: boolean
  readonly down?: (point: [number, number]) => void
  readonly move?: (point: [number, number], press: Press) => void
}

/**
 * Pointer and keys on a glass host. A click after letting go outside the glass, or after carrying it, is
 * stopped before it reaches the page. The function returned takes every listener off.
 */
export function bindPress(
  element: HTMLElement,
  pr: Press,
  stage: Stage,
  o: PressOptions,
): () => void {
  const can = () => !o.can || o.can()
  const { on, off } = listen(element)
  on('pointerenter', (event) => {
    if (can() && (o.mouseOnly ? event.pointerType === 'mouse' : event.pointerType !== 'touch')) {
      pr.hovered = true
      ask()
    }
  })
  on('pointerleave', () => {
    pr.hovered = false
    ask()
  })
  on('pointerdown', (event) => {
    if (event.button !== 0 || !can()) return
    element.setPointerCapture(event.pointerId)
    const point = stage.toBox(event)
    const g = o.geo()
    pr.pressed = true
    pr.dragged = false
    pr.suppress = false
    pr.by = { id: event.pointerId, x: point[0], y: point[1], nowX: point[0], nowY: point[1] }
    pr.start(clamp(point[0] - g.cx, -g.hx, g.hx), clamp(point[1] - g.cy, -g.hy, g.hy))
    o.down?.(point)
    ask()
  })
  on('pointermove', (event) => {
    if (!pr.by || event.pointerId !== pr.by.id) return
    const point = stage.toBox(event)
    pr.by.nowX = point[0]
    pr.by.nowY = point[1]
    o.move?.(point, pr)
    ask()
  })
  const end = (event: PointerEvent, cancelled: boolean) => {
    if (!pr.by || event.pointerId !== pr.by.id) return
    const point = stage.toBox(event)
    const g = o.geo()
    // Let go outside the glass (or after carrying it) and nothing is clicked.
    if (
      cancelled ||
      pr.dragged ||
      Math.abs(point[0] - g.cx) > g.hx ||
      Math.abs(point[1] - g.cy) > g.hy
    )
      pr.suppress = true
    pr.pressed = false
    pr.by = null
    ask()
  }
  on('pointerup', (event) => end(event, false))
  on('pointercancel', (event) => end(event, true))
  // Svelte hears a component's clicks on the root of the app, and a listener bound on the element itself
  // may come before this one: the click is stopped as it comes down, so that none of them hears it.
  on(
    'click',
    (event) => {
      if (!pr.suppress) return
      pr.suppress = false
      event.preventDefault()
      event.stopImmediatePropagation()
    },
    { capture: true },
  )
  if (o.keys) {
    on('keydown', (event) => {
      if ((event.key === ' ' || event.key === 'Enter') && !event.repeat && can()) {
        pr.key = true
        pr.start(0, 0)
        ask()
      }
    })
    on('keyup', (event) => {
      if (event.key === ' ' || event.key === 'Enter') {
        pr.key = false
        ask()
      }
    })
    on('blur', () => {
      pr.key = false
      ask()
    })
  }
  return off
}

/**
 * Listens on an element until the function returned is called: the parts of the other components bind
 * their pointer and keys with it.
 */
export function listen(target: EventTarget): {
  on: <K extends keyof HTMLElementEventMap>(
    type: K,
    listener: (event: HTMLElementEventMap[K]) => void,
    options?: AddEventListenerOptions,
  ) => void
  off: () => void
} {
  const listeners: [string, (event: Event) => void, boolean][] = []
  return {
    on(type, listener, options) {
      target.addEventListener(type, listener as (event: Event) => void, options)
      listeners.push([type, listener as (event: Event) => void, options?.capture ?? false])
    },
    off() {
      for (const [type, listener, capture] of listeners)
        target.removeEventListener(type, listener, capture)
      listeners.length = 0
    },
  }
}
