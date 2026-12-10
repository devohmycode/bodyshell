// A toolbar of glass buttons: related actions share one body of glass that swells as a whole under the
// pointer, and an icon opens into its word while pointed at or focused. Bodies are of inverse, surface or
// clear glass; clear glass turns its text light over a dark picture. Values from the liquid-glass kit.

/**
 * Inverse glass takes the text colour, surface glass the card's, clear glass the stage's tint.
 * @typedef {"inverse" | "surface" | "clear"} Material
 */

/**
 * @typedef {object} Body
 * @property {HTMLElement} element
 * @property {Press} pr
 * @property {number} group
 * @property {() => void} unbind
 * @property {number} w
 * @property {number} h
 * @property {number} x
 * @property {number} y
 * @property {[number, number]} applied
 * @property {string} toneKey
 * @property {HTMLCanvasElement | null} toneSource
 */

/** Every body of one toolbar on its stage. */
class GroupPart {
  stage;
  toolbar;
  /** Until when the glass follows the bodies' new sizes (an icon opening into its word). */
  followUntil = 0;
  onKeep = () => {};
  keep = null;
  bodies = new Map();

  constructor(stage, toolbar) {
    this.stage = stage;
    this.toolbar = toolbar;
  }

  dispose() {
    for (const body of this.bodies.values()) this.forget(body);
    this.bodies.clear();
  }

  forget(body) {
    body.unbind();
    body.element.style.translate = "";
    body.element.style.scale = "";
  }

  /** The bodies in the toolbar now, each with its own press. */
  sync() {
    const found = Array.from(this.toolbar.querySelectorAll("[data-glass-body]"));
    for (const [element, body] of this.bodies) {
      if (!found.includes(element)) {
        this.forget(body);
        this.bodies.delete(element);
      }
    }
    return found.map((element) => {
      let body = this.bodies.get(element);
      if (!body) {
        const pr = new Press();
        // The whole body answers, wherever on it the pointer is; hover counts from a mouse only.
        const unbind = bindPress(element, pr, this.stage, { mouseOnly: true, geo: () => pr.g });
        body = { element, pr, group: this.stage.group(), unbind, w: 1, h: 1, x: 0, y: 0, applied: [0, 0], toneKey: "", toneSource: null };
        this.bodies.set(element, body);
      }
      return body;
    });
  }

  resize(width) {
    const keep = width >= 440;
    if (keep !== this.keep) {
      this.keep = keep;
      this.onKeep(keep);
    }
  }

  step(dt) {
    let moving = performance.now() < this.followUntil;
    for (const b of this.sync()) {
      b.w = b.element.offsetWidth || 1;
      b.h = b.element.offsetHeight || 1;
      const rect = this.stage.rectOf(b.element);
      b.x = rect.x + rect.w / 2 - b.applied[0];
      b.y = rect.y + rect.h / 2 - b.applied[1];
      if (b.pr.step(dt, b.w, b.h, b.x, b.y, this.stage.pull)) moving = true;
    }
    return moving;
  }

  /** Clear glass takes the colour of what lies under it: its text turns light over a dark picture (data-glass-tone). */
  tone(b) {
    const s = this.stage;
    const source = s.backdrop;
    if (b.element.dataset.material !== "clear" || !source || s.state !== "ready") return;
    const key = `${Math.round(b.x / 4)},${Math.round(b.y / 4)},${b.w},${s.lens.tint},${s.dark},${s.texSize.join("x")}`;
    if (key === b.toneKey && source === b.toneSource) return;
    b.toneKey = key;
    b.toneSource = source;
    try {
      const k = source.width / s.texSize[0];
      const pixels = source
        .getContext("2d", { willReadFrequently: true })
        ?.getImageData(Math.max(0, Math.round((b.x - b.w / 2) * k)), Math.round(b.y * k), Math.max(1, Math.round(b.w * k)), 1).data;
      if (!pixels) return;
      let sum = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        sum += (0.2126 * (pixels[i] ?? 0) + 0.7152 * (pixels[i + 1] ?? 0) + 0.0722 * (pixels[i + 2] ?? 0)) / 255;
      }
      const under = sum / (pixels.length / 4);
      const seen = lerp(under, s.dark ? 0 : 1, s.lens.tint * 0.85);
      b.element.dataset.tone = seen < 0.45 ? "light" : "dark";
    } catch (error) {
      console.warn(error);
    }
  }

  place() {
    for (const b of this.bodies.values()) {
      this.tone(b);
      const g = b.pr.geo(b.w, b.h, b.x, b.y);
      b.applied = [b.pr.px.v, b.pr.py.v];
      b.element.style.translate = `${b.pr.px.v.toFixed(2)}px ${b.pr.py.v.toFixed(2)}px`;
      b.element.style.scale = `${(b.pr.scale.v * g.sx).toFixed(4)} ${(b.pr.scale.v * g.sy).toFixed(4)}`;
    }
  }

  shapes(list) {
    const k = clamp(COHESION.reach * 40, COHESION.reachMin, COHESION.reachMax);
    const bodies = [...this.bodies.values()];
    for (const b of bodies) {
      const g = b.pr.g;
      let join = 0;
      for (const o of bodies) {
        if (o === b) continue;
        const gap = Math.max(Math.abs(o.pr.g.cx - g.cx) - o.pr.g.hx - g.hx, Math.abs(o.pr.g.cy - g.cy) - o.pr.g.hy - g.hy);
        join = Math.max(join, smooth(k / 2, 0, gap));
      }
      const material = b.element.dataset.material;
      const tint =
        material === "inverse"
          ? ([...this.stage.color("hsl(var(--fg))").rgb, 1.1])
          : material === "surface"
            ? ([...this.stage.color("hsl(var(--panel))").rgb, 1.1])
            : this.stage.tint(this.stage.lens.tint);
      list.push(
        this.stage.prim(g, { group: b.group, k, tint, light: b.pr.lightVec(g), flash: b.pr.flashVec(g), cross: COHESION.light * join }),
      );
    }
  }
}

// The toolbar (`[data-slot=glass-button-group]`), its bodies (`[data-glass-body]`) and items
// (`[data-glass-item]`, `data-reveal` and `data-keep` as their props say, the word in `[data-glass-word]`).
// One tab stop: the first item, then the one last focused; the arrows, Home and End move between them. An item
// that reveals opens into its word while pointed at or focused from the keyboard, and one marked keep stays
// open while the stage is wide enough; the glass follows the body's new size for a moment.
define("group", (stage, toolbar) => {
  const part = new GroupPart(stage, toolbar);
  const items = () => Array.from(toolbar.querySelectorAll("[data-glass-item]"));
  const pointed = new Set();
  const later = new Map();
  const bound = new Map();
  const follow = () => {
    part.followUntil = performance.now() + 570;
    ask();
  };
  // An icon opens into its word and back in 320 ms; the body's glass follows its new size.
  const update = () => {
    for (const item of items()) {
      const word = item.querySelector("[data-glass-word]");
      if (word === null) continue;
      const open = item.hasAttribute("data-reveal") && (pointed.has(item) || (item.hasAttribute("data-keep") && part.keep === true));
      item.toggleAttribute("data-open", open);
      word.setAttribute("aria-hidden", String(!open));
      word.style.width = open ? `${word.firstElementChild?.offsetWidth ?? 0}px` : "0px";
    }
    follow();
  };
  const point = (item, on) => {
    clearTimeout(later.get(item));
    if (on) pointed.add(item);
    else pointed.delete(item);
    update();
  };
  const bind = () => {
    for (const item of items()) {
      if (bound.has(item)) continue;
      const { on, off } = listen(item);
      on("pointerenter", () => point(item, true));
      on("pointerleave", (event) => {
        clearTimeout(later.get(item));
        if (event.pointerType === "touch") later.set(item, window.setTimeout(() => point(item, false), 1200));
        else point(item, false);
      });
      on("focus", () => {
        if (item.matches(":focus-visible")) point(item, true);
      });
      on("blur", () => point(item, false));
      bound.set(item, off);
    }
    // One tab stop: the first item, then the one last focused.
    items().forEach((item, index) => {
      if (!item.hasAttribute("data-roved")) item.tabIndex = index === 0 ? 0 : -1;
    });
  };
  const { on, off } = listen(toolbar);
  on("keydown", (event) => {
    const list = items();
    const index = list.indexOf(document.activeElement);
    if (index < 0) return;
    const to = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: list.length - 1 }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    list[(to + list.length) % list.length]?.focus();
  });
  on("focusin", (event) => {
    const list = items();
    if (!list.includes(event.target)) return;
    list.forEach((item) => {
      item.tabIndex = item === event.target ? 0 : -1;
      item.setAttribute("data-roved", "");
    });
  });
  part.onKeep = update;
  const remove = stage.add(part);
  bind();
  update();
  return {
    // New props (a label in another language): the words are measured again.
    set() {
      bind();
      update();
    },
    dispose() {
      off();
      for (const unbind of bound.values()) unbind();
      for (const timer of later.values()) clearTimeout(timer);
      remove();
      part.dispose();
    },
  };
});
