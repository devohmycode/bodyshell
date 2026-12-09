// A slider whose thumb is liquid glass: a small pill at rest that opens into a wide lens while held and
// stretches as it moves. Drag it, click the track to jump, or use the arrow keys (a native range input).
// Sizes and optics are the liquid-glass kit's (controls/glass: physics.ts, RangeSlider.tsx).

/** The kit's design unit at this size: the track is 32 units tall in the kit, 12 px here. */
const U = 12 / 32;

class SliderPart {
  stage;
  track;
  input;
  color = "hsl(var(--accent))";
  min = 0;
  max = 100;
  stepSize = 1;
  onValue = () => {};
  target = 0;
  group;
  val = spring();
  press = spring();
  stretch = 0;
  light = light();
  lit = false;
  key = false;
  held = false;
  pid = null;
  startX = 0;
  startFrac = 0;
  moved = false;
  pressVal = 0;
  r = { x: 0, y: 0, w: 1, h: 1 };
  g = { cx: 0, cy: 0, hx: 1, hy: 1, r: 1 };
  off;

  constructor(stage, track, input, fraction) {
    this.stage = stage;
    this.track = track;
    this.input = input;
    this.target = fraction;
    this.val.v = fraction;
    this.group = stage.group();
    const t = listen(track);
    const i = listen(input);
    this.off = () => {
      t.off();
      i.off();
    };
    t.on("pointerdown", (e) => {
      if (e.button !== 0 || this.pid !== null || input.disabled) return;
      track.setPointerCapture(e.pointerId);
      const p = stage.toBox(e);
      this.pid = e.pointerId;
      this.held = true;
      this.moved = false;
      this.pressVal = this.target;
      this.startX = p[0];
      // On the glass the drag is relative; elsewhere on the track the value jumps there first.
      if (Math.abs(p[0] - this.g.cx) > this.g.hx + 8 * U) this.setFrac(this.snap((p[0] - this.r.x) / this.r.w));
      this.startFrac = this.target;
      this.lit = Math.abs(p[0] - this.g.cx) <= this.g.hx && Math.abs(p[1] - this.g.cy) <= this.g.hy;
      if (this.lit) this.light.liAt = [p[0] - this.g.cx, p[1] - this.g.cy];
      input.focus({ preventScroll: true });
      ask();
    });
    t.on("pointermove", (e) => {
      if (this.pid !== e.pointerId) return;
      const dx = stage.toBox(e)[0] - this.startX;
      if (Math.abs(dx) > 3) this.moved = true;
      this.setFrac(this.snap(this.startFrac + dx / this.r.w));
    });
    t.on("pointerup", (e) => {
      if (this.pid !== e.pointerId) return;
      this.pid = null;
      this.held = false;
      ask();
    });
    // A cancel before any move (a touch taken as a scroll) puts the value back.
    t.on("pointercancel", (e) => {
      if (this.pid !== e.pointerId) return;
      this.pid = null;
      this.held = false;
      if (!this.moved) this.setFrac(this.pressVal);
      ask();
    });
    // The keys move the value only (the input's own): the pill glides there and does not open.
    i.on("keydown", (e) => {
      if ((e.key === " " || e.key === "Enter") && !e.repeat) {
        this.key = true;
        this.light.liAt = [0, 0];
        ask();
      }
    });
    i.on("keyup", (e) => {
      if (e.key === " " || e.key === "Enter") {
        this.key = false;
        ask();
      }
    });
    i.on("blur", () => {
      this.key = false;
      ask();
    });
  }

  dispose() {
    this.off();
  }

  snap(fraction) {
    const raw = this.min + clamp(fraction) * (this.max - this.min);
    return (clamp(Math.round(raw / this.stepSize) * this.stepSize, this.min, this.max) - this.min) / (this.max - this.min);
  }

  setFrac(fraction) {
    this.target = fraction;
    this.onValue(this.min + fraction * (this.max - this.min));
    this.stage.repaint = true;
    ask();
  }

  step(dt) {
    let m = false;
    if (step(this.val, this.target, 30, 1, dt, 5e-4)) m = true;
    if (step(this.press, this.held ? 1 : 0, 16, 0.6, dt, 5e-4)) m = true;
    // Moving, the lens stretches along the track and thins across it.
    const goal = reduced() ? 0 : clamp(((this.val.vel * this.r.w) / U) * 9e-5, -0.04, 0.04);
    this.stretch += (goal - this.stretch) * Math.min(1, 18 * dt);
    if (Math.abs(this.stretch) < 1e-4 && goal === 0) this.stretch = 0;
    else m = true;
    if (stepLight(this.light, (this.held && this.lit) || this.key, dt)) m = true;
    if (m) this.stage.repaint = true;
    return m;
  }

  place() {
    this.r = this.stage.rectOf(this.track);
    const p = clamp(this.press.v, -0.12, 1.15);
    const pc = clamp(this.press.v);
    const g = this.g;
    const k = Math.abs(this.stretch);
    const hx = lerp(66, 122.5, p) * U;
    const hy = lerp(34, 60, p) * U;
    // At rest the pill stays inside the track; held, the lens may overhang its ends and sits a little behind the value.
    const inset = hx * (1 - 0.44 * pc);
    const length = this.r.w;
    g.cx = this.r.x + clamp(this.val.v * length - 22 * U * pc, inset, length - inset);
    g.cy = this.r.y + this.r.h / 2;
    g.hx = hx * (1 + k);
    g.hy = hy * (1 - 0.45 * k);
    g.r = Math.min(lerp(33, 59, p) * U, g.hy);
  }

  paint(context) {
    const th = 32 * U;
    const r = this.r;
    const y = r.y + r.h / 2 - th / 2;
    const pill = (width) => {
      context.beginPath();
      context.roundRect(r.x, y, Math.max(width, 0), th, th / 2);
    };
    context.fillStyle = this.stage.color(TRACK_COLOR).css;
    pill(r.w);
    context.fill();
    const end = this.val.v * r.w;
    if (end > 0) {
      context.fillStyle = this.stage.color(this.color).css;
      pill(Math.max(th, end));
      context.fill();
    }
  }

  shapes(list) {
    const pc = clamp(this.press.v);
    const g = this.g;
    list.push(
      this.stage.prim(g, {
        group: this.group,
        r: g.r,
        bevel: lerp(28.56, 62, pc) * U,
        bend: lerp(6, 37, pc) * lerp(0.06, 1, pc) * U,
        mag: 0,
        disp: 0.12 * pc,
        frost: 0,
        tint: this.stage.tint(1.34 * (1 - pc)),
        shadow: pc * lerp(0.55, 1, pc),
        light: [
          g.cx + this.light.liAt[0],
          g.cy + this.light.liAt[1],
          clamp(LIGHT.size * 2 * Math.max(g.hx, g.hy), LIGHT.sizeMin, LIGHT.sizeMax),
          LIGHT.strength * Math.max(0, this.light.li.v),
        ],
      }),
    );
  }
}

// A slider (`[data-slot=glass-slider]`, its track `[data-glass-track]` around a native range input): options
// value, min, max, step and color. A drag sets the input's value and sends its input event, as the keys do.
define("slider", (stage, element, options) => {
  const track = element.querySelector("[data-glass-track]");
  const input = element.querySelector("input[type=range]");
  if (track === null || input === null) return { dispose() {} };
  const fraction = (o) => {
    const min = o.min ?? 0;
    const max = o.max ?? 100;
    return max > min ? (clamp(o.value ?? min, min, max) - min) / (max - min) : 0;
  };
  const part = new SliderPart(stage, track, input, fraction(options));
  part.onValue = (next) => {
    const by = part.stepSize;
    const rounded = Math.round(next / by) * by;
    if (String(rounded) === input.value) return;
    input.value = String(rounded);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  };
  const apply = (o) => {
    Object.assign(part, { min: o.min ?? 0, max: o.max ?? 100, stepSize: o.step ?? 1, color: o.color ?? "hsl(var(--accent))", target: fraction(o) });
    stage.repaint = true;
    stage.mark();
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
