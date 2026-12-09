// A glass button that runs an action: its arrow floats apart as a droplet, melts back in while held or
// while the action runs, and splits off again once it is done. Its label changes letter by letter (idle,
// pending, done) and a screen reader hears each state. Values from the liquid-glass kit (see motion.js).

/**
 * @typedef {"idle" | "pending" | "success"} ActionState
 */

/**
 * @typedef {Geo & object} DropGeo
 * @property {number} k
 */

/** The button's glass: a body whose right end pulls back while idle, and a droplet at its right cap. */
class ActionPart {
  stage;
  element;
  pr = new Press();
  group;
  state = "idle";
  label = null;
  drop = null;
  t = spring(0);
  closing = 0;
  wasIdle = null;
  nodDue = false;
  bend = 0;
  bendFrom = 0;
  busyUntil = 0;
  width = 1;
  height = 48;
  rest = [0, 0];
  applied = [0, 0];
  body = null;
  dropGeo = null;
  hit = { cx: 0, cy: 0, hx: 1, hy: 1 };
  unbind;

  constructor(stage, element) {
    this.stage = stage;
    this.element = element;
    this.group = stage.group();
    this.unbind = bindPress(element, this.pr, stage, { keys: true, geo: () => this.hit, can: () => this.state === "idle" });
  }

  dispose() {
    this.unbind();
    this.element.style.translate = "";
    this.element.style.scale = "";
  }

  setState(state) {
    if (state === this.state) return;
    this.state = state;
    if (state !== "idle") this.pr.hovered = false;
    this.busyUntil = performance.now() + 360;
    if (state === "success") {
      // The pulse: it swells as if hovered and pressed, and lights at its centre as if pressed there once.
      const entrance = 0.25 + 0.01 * ((this.element.dataset.done ?? "").length - 1);
      if (!reduced()) {
        this.pr.downFor = Math.max(entrance, 0.54) + 0.6;
        if (this.pr.hovered) {
          this.pr.gx.vel += 24;
          this.pr.gy.vel += 20;
        }
      }
      this.pr.start(0, 0, { light: false });
    }
    ask();
  }

  nod() {
    if (reduced()) return;
    if (this.pr.hovered) {
      this.pr.gx.vel += 24;
      this.pr.gy.vel += 20;
    } else this.pr.hoverFor = PULSE;
  }

  step(dt) {
    let moving = performance.now() < this.busyUntil;
    const width = this.element.offsetWidth || 1;
    this.height = this.element.offsetHeight || 48;
    if (Math.abs(width - this.width) > 0.01) {
      this.width = width;
      moving = true;
    }
    const rect = this.stage.rectOf(this.element);
    this.rest = [rect.x + rect.w / 2 - this.applied[0], rect.y + rect.h / 2 - this.applied[1]];
    const idle = this.state === "idle";
    if (this.pr.step(dt, width, this.height, this.rest[0], this.rest[1], this.stage.pull && idle)) moving = true;
    // Apart while idle and on screen; a press melts it in for as long as it is held.
    const apart = idle && this.stage.visible && !this.pr.pressed && !this.pr.key;
    if (idle !== this.wasIdle) {
      if (this.wasIdle !== null) {
        if (idle) this.nod();
        else this.nodDue = true;
      }
      this.wasIdle = idle;
    }
    const [omega, zeta] = apart ? SPR.dropOut : SPR.dropIn;
    if (step(this.t, apart ? 1 : 0, omega, zeta, dt, 5e-4)) moving = true;
    const closing = clamp(this.closing + (apart ? -1 : 1) * dt * 12);
    if (closing !== this.closing) {
      this.closing = closing;
      moving = true;
    }
    if (this.nodDue && (idle || this.t.v < NOD_AT)) {
      this.nodDue = false;
      this.nod();
      moving = true;
    }
    // The label and the droplet lean with the pulse (PULSE_BEND).
    const greeting = this.pr.downFor > 0;
    this.bend = clamp(this.bend + ((greeting ? 1 : 0) - this.bend) * Math.min(1, dt * (greeting ? 30 : 5)));
    if (!greeting && this.bend < 0.004) this.bend = 0;
    const hover = this.pr.hovered || this.pr.hoverFor > 0 || greeting ? 1 : 0;
    this.bendFrom = clamp(this.bendFrom + (hover - this.bendFrom) * Math.min(1, dt * (hover > this.bendFrom ? 4 : 12)));
    if (this.bend > 0) moving = true;
    return moving;
  }

  place() {
    const width = this.width;
    const height = this.height;
    const [cx, cy] = this.rest;
    const pr = this.pr;
    const g = pr.geo(width, height, cx, cy);
    const t = clamp(this.t.v, 0, 1.06);
    const { kp, sx, sy, grow } = g;
    const gx = pr.gx.v;
    const gy = pr.gy.v;
    // The body's right end pulls back by pull; the droplet stays at the right cap, as round as the body is tall.
    const pull = height * (1 + DROPLET_GAP) * t;
    const hy = ((height / 2) * kp + grow * gy) * sy;
    this.body = {
      ...g,
      cx: g.cx - (pull / 2) * kp * sx,
      hx: ((width / 2 - pull / 2) * kp + grow * gx) * sx,
      hy,
    };
    const dropX = ((width / 2 - height / 2) * kp + grow * lerp(gx - gy, 0.5 * gx, smooth(0, 0.15, t))) * sx;
    const bridge = 0.34 * height * smooth(0, 0.15, t) * (1 - smooth(0.8, 1, t));
    const dip = Math.hypot(hy, (pull * kp) / 2) - hy;
    this.dropGeo = t > 0.001 ? { cx: g.cx + dropX, cy: g.cy, hx: hy, hy, k: lerp(bridge, Math.min(bridge, 4 * dip), this.closing) } : null;
    this.hit = { cx: g.cx, cy: g.cy, hx: (width / 2) * kp * sx, hy: (height / 2) * kp * sy };
    this.applied = [pr.px.v, pr.py.v];
    this.element.style.translate = `${pr.px.v.toFixed(2)}px ${pr.py.v.toFixed(2)}px`;
    this.element.style.scale = `${(pr.scale.v * sx).toFixed(4)} ${(pr.scale.v * sy).toFixed(4)}`;
    const by = this.bend * 0.08;
    const lean = this.bend
      ? `${(1 + (by * (gx - this.bendFrom) * height) / Math.max(width, 1)).toFixed(4)} ${(1 + by * (gy - this.bendFrom)).toFixed(4)}`
      : "";
    if (this.label) this.label.style.scale = lean;
    if (this.drop) this.drop.style.scale = lean;
  }

  shapes(list) {
    if (!this.body) return;
    list.push(this.stage.prim(this.body, { group: this.group, light: this.pr.lightVec(this.body), flash: this.pr.flashVec(this.body) }));
    if (this.dropGeo) list.push(this.stage.prim(this.dropGeo, { group: this.group, k: Math.max(this.dropGeo.k, 1e-3), r: this.dropGeo.hy }));
  }
}

// An action button (`[data-slot=glass-action-button]`, its label box `[data-glass-label]` around the word
// `[data-glass-word]`, its droplet `[data-glass-drop]`): options state (idle, pending, success) and text. Rust
// holds the state and runs the action; the label's box follows the width of each new word.
define("action", (stage, element, options) => {
  const part = new ActionPart(stage, element);
  part.label = element.querySelector("[data-glass-label]");
  part.drop = element.querySelector("[data-glass-drop]");
  const word = element.querySelector("[data-glass-word]");
  const apply = (o) => {
    if (part.label && word) part.label.style.width = `${word.offsetWidth}px`;
    part.setState(o.state ?? "idle");
  };
  apply(options);
  const remove = stage.add(part);
  return {
    set: apply,
    dispose() {
      remove();
      part.dispose();
    },
  };
});
