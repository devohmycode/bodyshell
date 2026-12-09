// An accordion of liquid glass on a GlassStage: glass pills that each grow into a card, width and height
// together over 0.45 s, while the others make room. The label leaves at once, the content rises in 150 ms
// later, and the card takes the soft light of a choice as it opens. While one is open, glass buttons step to
// the card before or after it and close it (Escape closes it too). Up to five items; the close button sits
// at the stage's top right, so put the accordion straight in its GlassStage. Values from the liquid-glass kit
// (glass-accordion.tsx).

const EASE = bezier(0.645, 0.045, 0.355, 1);
/**
 * @typedef {"prev" | "next" | "close"} Act
 */

/**
 * @typedef {object} Item
 * @property {HTMLElement} el
 * @property {HTMLElement} pill
 * @property {HTMLButtonElement} label
 * @property {HTMLElement} panel
 * @property {boolean} open
 * @property {{ t: number, from: [number, number], to: [number, number], d: number } | null} tw
 * @property {Light} light
 * @property {boolean} held
 * @property {ChoiceFlash} fl
 * @property {(Geo & { h: number }) | null} g
 */

/**
 * @typedef {object} NavButton
 * @property {HTMLButtonElement} el
 * @property {Act} act
 * @property {Press} pr
 * @property {[number, number]} rest
 * @property {() => void} unbind
 */

class AccordionPart {
  stage;
  root;
  onChange = () => {};
  items;
  buttons;
  groups;
  off;

  constructor(stage, root) {
    this.stage = stage;
    this.root = root;
    this.items = Array.from(root.querySelectorAll("[data-glass-item]")).flatMap((el) => {
      const pill = el.querySelector("[data-glass-pill]");
      const label = el.querySelector("[data-glass-label]");
      const panel = el.querySelector("[role=region]");
      if (!pill || !label || !panel) return [];
      return [
        { el, pill, label, panel, open: el.hasAttribute("data-open"), tw: null, light: light(), held: false, fl: choiceFlash(), g: null },
      ];
    });
    this.buttons = Array.from(root.querySelectorAll("[data-glass-act]")).map((el) => {
      const pr = new Press();
      const act = (el.dataset.glassAct ?? "close");
      const unbind = bindPress(el, pr, stage, { keys: true, geo: () => pr.g, can: () => el.getAttribute("aria-disabled") !== "true" });
      return { el, act, pr, rest: [0, 0], unbind };
    });
    this.groups = [...this.items, ...this.buttons].map(() => stage.group());
    const events = listen(root);
    events.on("pointerdown", (e) => {
      const pill = e.target instanceof Element ? e.target.closest("[data-glass-pill]") : null;
      const item = this.items.find((entry) => entry.pill === pill);
      if (e.button !== 0 || !item?.g) return;
      const p = stage.toBox(e);
      item.held = true;
      item.light.liAt = [p[0] - item.g.cx, p[1] - item.g.cy];
      ask();
    });
    for (const type of ["pointerup", "pointercancel", "pointerleave"]) {
      events.on(type, () => {
        for (const item of this.items) item.held = false;
        ask();
      });
    }
    events.on("click", (e) => {
      const target = e.target instanceof Element ? e.target : null;
      const label = target?.closest("[data-glass-label]");
      const index = this.items.findIndex((entry) => entry.label === label);
      if (index >= 0) this.toggle(index, true);
      const button = this.buttons.find((entry) => entry.el === target?.closest("[data-glass-act]"));
      if (button && !e.defaultPrevented && button.el.getAttribute("aria-disabled") !== "true") this.button(button.act);
    });
    events.on("keydown", (e) => {
      if (e.key === "Escape" && this.current() >= 0) {
        e.preventDefault();
        this.closeAll();
      }
    });
    this.off = () => {
      events.off();
      for (const button of this.buttons) button.unbind();
    };
    this.sync();
  }

  dispose() {
    this.off();
    for (const item of this.items) item.pill.style.width = item.pill.style.height = "";
    for (const button of this.buttons) button.el.style.scale = "";
  }

  current() {
    return this.items.findIndex((item) => item.open);
  }

  /** Opens the item at `index` (closing the one open), or closes them all for -1. */
  select(index) {
    if (index < 0) this.closeAll(false);
    else this.toggle(index, false);
  }

  button(act) {
    const current = this.current();
    if (act === "close") {
      this.closeAll();
      return;
    }
    const to = current + (act === "next" ? 1 : -1);
    if (current >= 0 && to >= 0 && to < this.items.length) this.toggle(to, false);
  }

  closeAll(focus = true) {
    const current = this.current();
    if (current < 0) return;
    this.set(current, false);
    if (focus) this.items[current]?.label.focus({ preventScroll: true });
    this.onChange(-1);
  }

  toggle(index, fromLabel) {
    const item = this.items[index];
    if (!item || item.open) return;
    const current = this.current();
    if (current >= 0) this.set(current, false);
    this.set(index, true);
    if (fromLabel) item.panel.focus({ preventScroll: true });
    this.onChange(index);
  }

  /** Width and height run together from the size it has to the size it is going to. */
  set(index, open) {
    const item = this.items[index];
    if (!item) return;
    const from = item.pill.getBoundingClientRect();
    item.open = open;
    item.el.toggleAttribute("data-open", open);
    item.label.setAttribute("aria-expanded", String(open));
    const cardW = this.cardWidth();
    item.panel.style.width = `${cardW}px`;
    const to = open ? [cardW, item.panel.scrollHeight] : [item.label.offsetWidth, 56];
    item.tw = { t: 0, from: [from.width, from.height], to, d: reduced() ? 0 : 0.45 };
    if (open) landChoice(item.fl);
    this.sync();
    ask();
  }

  /** A card's width: 400 px at most, room left for the buttons on either side. */
  cardWidth() {
    return Math.max(160, Math.min(400, this.stage.width - 80 - 76));
  }

  /** An item open from the start, or on a stage that changed size, takes the card's width at once. */
  resize() {
    for (const item of this.items) {
      if (!item.open || item.tw) continue;
      const cardW = this.cardWidth();
      item.panel.style.width = item.pill.style.width = `${cardW}px`;
    }
  }

  sync() {
    const current = this.current();
    this.root.toggleAttribute("data-on", current >= 0);
    for (const button of this.buttons) {
      const wrap = button.el.parentElement;
      if (wrap) wrap.inert = current < 0;
      const off = current < 0 || (button.act === "prev" && current === 0) || (button.act === "next" && current === this.items.length - 1);
      button.el.setAttribute("aria-disabled", String(off));
    }
  }

  step(dt) {
    let m = false;
    for (const item of this.items) {
      const tw = item.tw;
      if (tw) {
        tw.t += dt;
        const k = tw.d ? EASE(clamp(tw.t / tw.d)) : 1;
        if (k >= 1) {
          item.pill.style.width = item.open ? `${tw.to[0]}px` : "";
          item.pill.style.height = "";
          item.tw = null;
        } else {
          item.pill.style.width = `${lerp(tw.from[0], tw.to[0], k).toFixed(2)}px`;
          item.pill.style.height = `${lerp(tw.from[1], tw.to[1], k).toFixed(2)}px`;
        }
        m = true;
      }
      if (stepLight(item.light, item.held, dt)) m = true;
      if (stepChoice(item.fl, dt)) m = true;
    }
    for (const button of this.buttons) {
      const r = this.stage.rectOf(button.el.parentElement ?? button.el);
      button.rest = [r.x + r.w / 2, r.y + r.h / 2];
      if (button.pr.step(dt, 36, 36, button.rest[0], button.rest[1], false)) m = true;
    }
    return m;
  }

  place() {
    for (const item of this.items) {
      const r = this.stage.rectOf(item.pill);
      item.g = { cx: r.x + r.w / 2, cy: r.y + r.h / 2, hx: r.w / 2, hy: r.h / 2, h: r.h };
    }
    for (const button of this.buttons) {
      const g = button.pr.geo(36, 36, button.rest[0], button.rest[1]);
      button.el.style.scale = `${(button.pr.scale.v * g.sx).toFixed(4)} ${(button.pr.scale.v * g.sy).toFixed(4)}`;
    }
  }

  shapes(list) {
    const tint = this.stage.tint(0.6);
    this.items.forEach((item, i) => {
      const g = item.g;
      if (!g) return;
      list.push(
        this.stage.prim(g, {
          group: this.groups[i] ?? 0,
          k: 1e-3,
          r: Math.min(28, g.hy),
          ...PANE_LOOK,
          tint,
          light: lightVec(item.light, g),
          flash: choiceVec(item.fl, g, g.h),
        }),
      );
    });
    this.buttons.forEach((button, i) => {
      const alpha = Number(getComputedStyle(button.el.parentElement ?? button.el).opacity);
      if (alpha <= 0.002) return;
      const g = button.pr.g;
      list.push(
        this.stage.prim(g, {
          group: this.groups[this.items.length + i] ?? 0,
          k: 1e-3,
          tint,
          alpha,
          light: button.pr.lightVec(g),
          flash: button.pr.flashVec(g),
        }),
      );
    });
  }
}

// An accordion (`[data-slot=glass-accordion]`): option index, the open item (-1: none). The items are read once,
// kept by their place; the item a click, a button or Escape opens goes back to Rust as its index.
define("accordion", (stage, root, options, id) => {
  const part = new AccordionPart(stage, root);
  part.onChange = (index) => tell(id, index);
  const apply = (o) => {
    const index = typeof o.index === "number" ? o.index : -1;
    if (part.current() !== index) part.select(index);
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
