// What the Rust components drive: one global, `Glass`. A component renders its markup, then mounts its part
// by the id of its element (`Glass.mount(kind, id, options)`), passes its props again when they change
// (`Glass.set(id, options)`) and takes it off when it goes (`Glass.unmount(id)`). Each part finds its stage
// with `closest("[data-slot=glass-stage]")` and makes it on first use, so the order in which parent and
// children mount does not matter. What a part decides (a switch turned by a drag, a tab chosen) goes back to
// Rust as an `input` event on the component's hidden input (`<id>-value`), which Dioxus hears.

/**
 * What a kind of part does once mounted: takes new options, and lets go of everything.
 * @typedef {object} Controller
 * @property {(options: object) => void} [set]
 * @property {() => void} dispose
 */

/** The kinds of part, by name: each makes a controller for an element on its stage. */
const kinds = new Map();
/** The controllers mounted, by element id. */
const mounted = new Map();
/** Options given before their part was mounted. */
const waiting = new Map();
/** The stage of each stage element. */
const stageOfHost = new WeakMap();

/**
 * Adds a kind of part.
 * @param {string} kind
 * @param {(stage: Stage, element: HTMLElement, options: object, id: string) => Controller} make
 */
function define(kind, make) {
  kinds.set(kind, make);
}

/** The stage an element lies on (the element itself when it is a stage), made and attached on first use. */
function stageOf(element) {
  const host = element.closest("[data-slot=glass-stage]");
  if (host === null) return null;
  let stage = stageOfHost.get(host);
  if (stage === undefined) {
    stage = new Stage();
    stageOfHost.set(host, stage);
    const canvas = Array.from(host.children).find((child) => child instanceof HTMLCanvasElement);
    if (canvas) stage.attach(host, canvas);
  }
  return stage;
}

/** Tells Rust what a part decided: the value goes to the component's hidden input, as an input event. */
function tell(id, value) {
  const input = document.getElementById(`${id}-value`);
  if (!(input instanceof HTMLInputElement)) return;
  input.value = String(value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

/**
 * The elements of a popup (a select, a menu, a dropdown menu, a popover) under its root, each marked
 * `data-glass-<name>`: trigger, wrap, panel, list and shadow.
 * @returns {PopupElements}
 */
function popupElements(root) {
  const find = (name) => root.querySelector(`[data-glass-${name}]`);
  return { root, trigger: find("trigger"), wrap: find("wrap"), panel: find("panel"), list: find("list"), shadow: find("shadow") };
}

/** The lens settings of a stage: a preset, then the settings laid over it. */
function lensOf(options) {
  const preset = LENS_PRESETS[options.preset] ?? LENS_PRESETS.clear;
  const { bend, mag, disp, frost, tint, bevel } = { ...preset, ...(options.lens ?? {}) };
  return { bend, mag, disp, frost, tint, bevel };
}

define("stage", (stage, host, options) => {
  const apply = (o) => {
    stage.lens = lensOf(o);
    stage.pull = o.pull ?? true;
    stage.mark();
  };
  apply(options);
  return {
    set: apply,
    dispose() {
      stage.detach();
      stageOfHost.delete(host);
    },
  };
});

const Glass = {
  /**
   * Mounts a part of `kind` on the element `id` (once; again only passes the options on).
   * @param {string} kind
   * @param {string} id
   * @param {object} [options]
   */
  mount(kind, id, options = {}) {
    if (mounted.has(id)) {
      Glass.set(id, options);
      return;
    }
    const element = document.getElementById(id);
    const make = kinds.get(kind);
    if (element === null || make === undefined) return;
    const stage = stageOf(element);
    if (stage === null) {
      console.warn(`A glass ${kind} needs a glass stage around it.`);
      return;
    }
    const given = { ...options, ...(waiting.get(id) ?? {}) };
    waiting.delete(id);
    mounted.set(id, make(stage, element, given, id));
  },

  /** Passes new options to a part, or keeps them until it is mounted. */
  set(id, options) {
    const controller = mounted.get(id);
    if (controller) controller.set?.(options);
    else waiting.set(id, { ...(waiting.get(id) ?? {}), ...options });
  },

  /** Takes a part off its stage. */
  unmount(id) {
    waiting.delete(id);
    const controller = mounted.get(id);
    if (controller === undefined) return;
    mounted.delete(id);
    controller.dispose();
  },

  /**
   * A label has come in (GlassSwap): its turning and drawn icons start, and with `play` it enters as the
   * kit's GlassSwap does.
   */
  swap(id, tempo, play) {
    const element = document.getElementById(id);
    if (element === null) return;
    for (const icon of element.querySelectorAll("[data-glass-spin]")) spinElement(icon);
    for (const stroke of element.querySelectorAll("[data-glass-draw]")) drawElement(stroke);
    if (play) enterLabel(element, tempo === "quick" ? "quick" : "default");
  },
};
