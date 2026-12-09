// A glass button that turns its GlassStage behind a wave of colour. While its action runs the stage leans in
// towards the button (1.5 s at least); when it is done the stage is struck further in, `onTurn` changes what the
// stage shows, and a ring of colour opens from under the button with the new page behind it, bending and
// blurring the picture as it passes and leaving its colour on the edges. Its handle (`use_glass_sweep`, in Rust)
// turns the stage from a side too. Under reduced motion, or without WebGL2, the page simply changes. Values from
// the liquid-glass kit (glass-sweep.ts) and, for the wave, Distortion Waves by Jakub Antalik (MIT; see
// sweep.js).

/**
 * Where a turn starts: under the button, or from a side of the stage.
 * @typedef {"center" | "top" | "bottom" | "left" | "right"} GlassSweepFrom
 */
/**
 * The wave's four colours (any CSS colour or theme token): deep, vivid, light, pale.
 * @typedef {readonly [string, string, string, string]} GlassSweepColors
 */

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const DIRECTIONS = {
  top: [0, 1],
  bottom: [0, -1],
  left: [1, 0],
  right: [-1, 0],
  center: [0, 0],
};

/**
 * @typedef {object} Lean
 * @property {readonly [number, number]} at
 * @property {number} t0
 * @property {number} span
 * @property {number} g
 * @property {number} haze
 * @property {number} t1
 * @property {number} t2
 * @property {number} from
 */

class SweepPart {
  stage;
  element;
  wrap;
  group;
  pr = new Press();
  bw = 1;
  bh = 48;
  brest = [0, 0];
  phase = "idle";
  lean = null;
  wave = null;
  picture = null;
  settled = null;
  pass = new SweepPass();
  unbind;

  constructor(stage, element, wrap) {
    this.stage = stage;
    this.element = element;
    this.wrap = wrap;
    this.group = stage.group();
    this.unbind = bindPress(element, this.pr, stage, {
      keys: true,
      geo: () => this.pr.g,
      can: () => this.phase === "idle" && element.getAttribute("aria-disabled") !== "true" && !element.disabled,
    });
  }

  dispose() {
    this.unbind();
    this.pass.dispose(sharedContext());
    this.settled?.();
    this.element.style.translate = "";
    this.element.style.scale = "";
  }

  get busy() {
    return this.phase !== "idle";
  }

  /** The stage draws its whole picture, so it can lean it and bend the wave's. */
  paint() {}

  /**
   * The work runs while the stage leans in (1.5 s at least), the strike, then `change` (settled once the new
   * page is on the page) and the wave. Resolves once the wave has crossed; rejects, with the stage let go, when
   * the work fails.
   * @param {GlassSweepFrom} from
   * @param {readonly Rgb[] | null} colors
   * @param {() => Promise<void>} change
   * @param {Promise<unknown>} work
   */
  async turn(from, colors, change, work) {
    if (this.phase !== "idle") return;
    if (reduced() || this.stage.state !== "ready") {
      await work;
      await change();
      return;
    }
    const W = this.stage.width;
    const H = this.stage.height;
    const at =
      from === "center"
        ? [this.brest[0], this.brest[1]]
        : from === "top"
          ? [W / 2, 0]
          : from === "bottom"
            ? [W / 2, H]
            : from === "left"
              ? [0, H / 2]
              : [W, H / 2];
    this.phase = "lean";
    const lean = { at, t0: performance.now(), span: Math.min(W, H), g: 0, haze: 0, t1: 0, t2: 0, from: 0 };
    this.lean = lean;
    ask();
    try {
      await Promise.all([work, sleep(1500)]);
    } catch (error) {
      this.phase = "idle";
      this.lean = null;
      ask();
      throw error;
    }
    this.phase = "strike";
    lean.t1 = performance.now();
    lean.from = lean.g;
    await sleep(175);
    const old = this.stage.backdrop;
    await change();
    let picture;
    try {
      picture = await this.stage.picture();
    } catch {
      this.phase = "idle";
      ask();
      return;
    }
    if (!old) {
      this.stage.show(picture);
      this.phase = "idle";
      return;
    }
    const ring = from === "center";
    const tune = ring ? WAVE.ring : WAVE.side;
    const dir = DIRECTIONS[from];
    const k = clamp(Math.sqrt((W * H) / (393 * 852)), 0.6, 2.2);
    const corners = [
      [0, 0],
      [W, 0],
      [0, H],
      [W, H],
    ];
    const reach = ring ? Math.max(...corners.map(([x, y]) => Math.hypot(x - at[0], y - at[1]))) : dir[0] ? W : H;
    this.picture = picture;
    this.wave = {
      t0: performance.now(),
      ring,
      tune,
      dir,
      k,
      at,
      startR: ring ? Math.min(this.bw, this.bh) / 2 : 0,
      crossed: reach + (tune.swell + 60) * k,
      palette: palette(colors),
      old,
      next: picture.canvas,
    };
    this.phase = "wave";
    lean.t2 = performance.now();
    ask();
    await new Promise((resolve) => {
      this.settled = resolve;
    });
  }

  leanField() {
    const L = this.lean;
    if (!L) return null;
    const now = performance.now();
    if (this.phase === "lean") {
      const p = Math.min(1, (now - L.t0) / 1500);
      L.g = 1.35 * ease3(p) * p;
      L.haze = 0;
    } else if (this.phase === "strike") {
      const k = Math.min(1, (now - L.t1) / (700 * (1 - L.from / 1.8)));
      L.g = L.from + (1.8 - L.from) * (1 - (1 - k) ** 3);
      L.haze = ease3(k);
    } else {
      const s = (now - L.t2) / 240;
      if (s >= 1) {
        this.lean = null;
        return null;
      }
      L.g = 1.8 * (1 - s) ** 2;
      L.haze = (1 - s) ** 2;
    }
    return [L.at[0], L.at[1], L.g, L.haze, 0, 0, 16, L.span];
  }

  /** During the wave the stage bends a picture drawn here: the old and new pages mixed across the front. */
  backTexture(gl, cw, ch, w, h) {
    const V = this.wave;
    if (!V) return null;
    const t = (performance.now() - V.t0) / 1000;
    if (t < V.tune.total) return this.pass.draw(gl, V, t, cw, ch, w, h);
    // The end: the new page becomes the stage's picture from the next frame; this one shows the wave's last.
    this.wave = null;
    this.phase = "idle";
    if (this.picture) this.stage.show(this.picture);
    this.picture = null;
    this.settled?.();
    this.settled = null;
    return this.pass.draw(gl, V, V.tune.total, cw, ch, w, h);
  }

  step(dt) {
    let m = this.phase !== "idle" || this.lean !== null;
    const r = this.stage.rectOf(this.wrap);
    this.bw = r.w;
    this.bh = r.h;
    this.brest = [r.x + r.w / 2, r.y + r.h / 2];
    if (this.pr.step(dt, this.bw, this.bh, this.brest[0], this.brest[1], this.stage.pull && this.phase === "idle")) m = true;
    return m;
  }

  place() {
    const g = this.pr.geo(this.bw, this.bh, this.brest[0], this.brest[1]);
    this.element.style.scale = `${(this.pr.scale.v * g.sx).toFixed(4)} ${(this.pr.scale.v * g.sy).toFixed(4)}`;
    this.element.style.translate = `${this.pr.px.v.toFixed(2)}px ${this.pr.py.v.toFixed(2)}px`;
  }

  shapes(list) {
    const g = this.pr.g;
    list.push(
      this.stage.prim(g, {
        group: this.group,
        k: 1e-3,
        tint: this.stage.tint(0.6),
        light: this.pr.lightVec(g),
        flash: this.pr.flashVec(g),
      }),
    );
  }
}

// A sweep (`[data-slot=glass-sweep]`, a button in a `[data-glass-wrap]`): options colors (four CSS colours, or
// none for the kit's), phase (Rust's answer to the action: success settles the work, idle fails it) and turn
// (`{ n, from, work }`: a turn the handle asked for, once per n). The glass says to Rust "start" when the button
// starts its action, "turn:<from>" when the page is to change (Rust answers with a new `data-turn` on the button,
// in the same render as the change), and "end:<from>" once the wave has crossed ("end:" when the work failed).
define("sweep", (stage, element, options, id) => {
  const part = new SweepPart(stage, element, element.closest("[data-glass-wrap]") ?? element);
  let colors = null;
  let running = null;
  let asked = 0;
  const change = (from) => () =>
    new Promise((done) => {
      const before = element.dataset.turn;
      const watch = new MutationObserver(() => {
        if (element.dataset.turn === before) return;
        watch.disconnect();
        done();
      });
      watch.observe(element, { attributes: true, attributeFilter: ["data-turn"] });
      tell(id, `turn:${from}`);
    });
  /** Whether a turn is under way, from the press to the wave's end. */
  let turning = false;
  const run = (from, work) => {
    if (turning || part.busy) return;
    turning = true;
    const list = colors ? colors.map((color) => stage.color(color).rgb) : null;
    part
      .turn(from, list, change(from), work)
      .then(() => {
        turning = false;
        tell(id, `end:${from}`);
      })
      .catch(() => {
        turning = false;
        tell(id, "end:");
      });
  };
  const click = (e) => {
    if (e.defaultPrevented || turning || part.busy || element.getAttribute("aria-disabled") === "true") return;
    const work = new Promise((resolve, reject) => {
      running = { resolve, reject };
    });
    tell(id, "start");
    run("center", work);
  };
  element.addEventListener("click", click);
  const apply = (o) => {
    colors = Array.isArray(o.colors) && o.colors.length === 4 ? o.colors : null;
    if (running !== null && o.phase === "success") {
      running.resolve();
      running = null;
    } else if (running !== null && o.phase === "idle") {
      running.reject(new Error("The action failed"));
      running = null;
    }
    const turn = o.turn;
    if (turn && typeof turn.n === "number" && turn.n > asked) {
      asked = turn.n;
      run(turn.from ?? "center", sleep(Math.max(0, turn.work ?? 0)));
    }
  };
  // (a turn asked before the glass was there is not played)
  asked = options.turn?.n ?? 0;
  apply(options);
  const remove = stage.add(part);
  return {
    set: apply,
    dispose() {
      element.removeEventListener("click", click);
      remove();
      part.dispose();
    },
  };
});
