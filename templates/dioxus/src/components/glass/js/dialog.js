// A dialog of liquid glass on a GlassStage: a glass button opens a pane of frosted glass over the stage. The
// pane rises a little past its size, then settles, while the stage dims behind it and the button fades out.
// Escape and a press outside ask to close it; focus stays in the pane while it is open, and goes back to the
// button after. A button marked `data-glass-close` lets in the soft light of a choice where it is pressed.
// The pane and the dim cover the stage: put the dialog straight in its GlassStage. Values from the
// liquid-glass kit (glass-dialog.tsx, the Card's glass).

/** The pane's rise: 0.6 s, a little past its size, then back (the kit's spring as a CSS curve). */
const RISE = "linear(0,.094,.303,.54,.752,.914,1.02,1.076,1.094,1.089,1.07,1.048,1.027,1.011,1,.993,.991,.991,.993,.995,1)";
const FOCUSABLE =
  "input:not([disabled]),select:not([disabled]),textarea:not([disabled]),button:not([disabled]),[href],[tabindex]:not([tabindex='-1'])";

/**
 * @typedef {object} Parts
 * @property {HTMLButtonElement} trigger
 * @property {HTMLElement} wrap
 * @property {HTMLElement} pane
 * @property {HTMLElement} dim
 */

class DialogPart {
  stage;
  el;
  open = false;
  onClose = () => {};
  group;
  paneGroup;
  pr = new Press();
  bw = 1;
  bh = 48;
  brest = [0, 0];
  animUntil = 0;
  alpha = 0;
  pg = null;
  light = light();
  held = false;
  fl = choiceFlash();
  hideTimer = 0;
  off;

  constructor(stage, el) {
    this.stage = stage;
    this.el = el;
    this.group = stage.group();
    this.paneGroup = stage.group();
    const unbind = bindPress(el.trigger, this.pr, stage, { keys: true, geo: () => this.pr.g });
    const pane = listen(el.pane);
    // A press on the pane lights it there; a press on a closing button also lets in the soft light of a choice.
    pane.on("pointerdown", (e) => {
      if (e.button !== 0 || !this.pg) return;
      const p = stage.toBox(e);
      this.held = true;
      this.light.liAt = [p[0] - this.pg.cx, p[1] - this.pg.cy];
      if (e.target instanceof Element && e.target.closest("[data-glass-close]"))
        landChoice(this.fl, this.light.liAt[0], this.light.liAt[1]);
      ask();
    });
    for (const type of ["pointerup", "pointercancel", "pointerleave"]) {
      pane.on(type, () => {
        this.held = false;
        ask();
      });
    }
    pane.on("keydown", (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        this.onClose();
        return;
      }
      if ((e.key === " " || e.key === "Enter") && e.target instanceof Element && e.target.closest("[data-glass-close]") && this.pg) {
        const r = stage.rectOf(e.target);
        landChoice(this.fl, r.x + r.w / 2 - this.pg.cx, r.y + r.h / 2 - this.pg.cy);
        ask();
      }
      if (e.key !== "Tab") return;
      // Focus stays in the pane.
      const focusable = Array.from(el.pane.querySelectorAll(FOCUSABLE));
      const index = focusable.indexOf(document.activeElement);
      e.preventDefault();
      focusable[(index + (e.shiftKey ? -1 : 1) + focusable.length) % focusable.length]?.focus();
    });
    const dim = listen(el.dim);
    dim.on("pointerdown", () => this.onClose());
    this.off = () => {
      unbind();
      pane.off();
      dim.off();
    };
  }

  dispose() {
    this.off();
    clearTimeout(this.hideTimer);
    this.el.trigger.style.translate = "";
    this.el.trigger.style.scale = "";
    this.el.wrap.style.opacity = "";
  }

  show() {
    if (this.open) return;
    this.open = true;
    clearTimeout(this.hideTimer);
    const { pane, dim } = this.el;
    pane.hidden = false;
    dim.hidden = false;
    for (const a of [...pane.getAnimations(), ...dim.getAnimations()]) a.cancel();
    if (typeof pane.animate === "function") {
      if (reduced()) pane.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: "ease-out", fill: "both" });
      else {
        pane.animate([{ scale: 0.92 }, { scale: 1 }], { duration: 600, easing: RISE, fill: "both" });
        pane.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: "ease-out", fill: "both" });
      }
      dim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: "ease-out", fill: "both" });
    }
    this.animUntil = performance.now() + 650;
    // The first field takes the focus, its text selected; else the first control.
    const first = pane.querySelector("input,textarea") ?? pane.querySelector(FOCUSABLE);
    first?.focus({ preventScroll: true });
    if (first instanceof HTMLInputElement || first instanceof HTMLTextAreaElement) first.select();
    ask();
  }

  hide() {
    if (!this.open) return;
    this.open = false;
    const { pane, dim } = this.el;
    for (const a of [...pane.getAnimations(), ...dim.getAnimations()]) a.cancel();
    if (typeof pane.animate === "function") {
      pane.animate(
        reduced()
          ? [{ opacity: 1 }, { opacity: 0 }]
          : [
              { scale: 1, opacity: 1 },
              { scale: 0.97, opacity: 0 },
            ],
        {
          duration: 150,
          easing: "cubic-bezier(.23,1,.32,1)",
          fill: "both",
        },
      );
      dim.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, easing: "ease-out", fill: "both" });
    }
    this.animUntil = performance.now() + 220;
    this.hideTimer = window.setTimeout(() => {
      if (this.open) return;
      pane.hidden = true;
      dim.hidden = true;
      ask();
    }, 170);
    this.el.trigger.focus({ preventScroll: true });
    ask();
  }

  step(dt) {
    let m = performance.now() < this.animUntil;
    const r = this.stage.rectOf(this.el.wrap);
    this.bw = r.w;
    this.bh = r.h;
    this.brest = [r.x + r.w / 2, r.y + r.h / 2];
    if (this.pr.step(dt, this.bw, this.bh, this.brest[0], this.brest[1], this.stage.pull)) m = true;
    if (stepLight(this.light, this.held, dt)) m = true;
    if (stepChoice(this.fl, dt, this.held)) m = true;
    return m;
  }

  place() {
    const g = this.pr.geo(this.bw, this.bh, this.brest[0], this.brest[1]);
    const { trigger, pane, wrap } = this.el;
    trigger.style.translate = `${this.pr.px.v.toFixed(2)}px ${this.pr.py.v.toFixed(2)}px`;
    trigger.style.scale = `${(this.pr.scale.v * g.sx).toFixed(4)} ${(this.pr.scale.v * g.sy).toFixed(4)}`;
    if (pane.hidden) {
      this.pg = null;
      this.alpha = 0;
    } else {
      const r = this.stage.rectOf(pane);
      const k = r.w / Math.max(pane.offsetWidth, 1);
      this.pg = { cx: r.x + r.w / 2, cy: r.y + r.h / 2, hx: r.w / 2, hy: r.h / 2, k };
      this.alpha = Number(getComputedStyle(pane).opacity);
    }
    // The trigger fades out under the pane.
    wrap.style.opacity = (1 - this.alpha).toFixed(3);
  }

  shapes(list) {
    const g = this.pr.g;
    const tint = this.stage.tint(0.6);
    list.push(
      this.stage.prim(g, {
        group: this.group,
        k: 1e-3,
        tint,
        alpha: 1 - this.alpha,
        light: this.pr.lightVec(g),
        flash: this.pr.flashVec(g),
      }),
    );
    const p = this.pg;
    if (!p || this.alpha < 0.002) return;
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
    );
  }
}

// A dialog (a box with no layout of its own around `[data-slot=glass-dialog-trigger]`, the dim and the pane
// `[data-slot=glass-dialog]`): option open. Escape and a press outside go back to Rust as "false". It opens or
// closes on the next frame, once the pane holds what Rust has just put in it.
define("dialog", (stage, root, options, id) => {
  const part = new DialogPart(stage, {
    trigger: root.querySelector("[data-slot=glass-dialog-trigger]"),
    wrap: root.querySelector("[data-glass-wrap]"),
    pane: root.querySelector("[data-slot=glass-dialog]"),
    dim: root.querySelector("[data-glass-dim]"),
  });
  part.onClose = () => tell(id, false);
  let open = false;
  const apply = (o) => {
    open = o.open === true;
    requestAnimationFrame(() => (open ? part.show() : part.hide()));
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
