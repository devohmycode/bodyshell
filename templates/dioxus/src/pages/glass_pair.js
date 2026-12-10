// The Glass page's pair mover (part of the gallery): read into the glass script by src/components/glass/mod.rs.
//
// Carries the pair of buttons over its stage, on a spring, as the kit's demo does: dragged when "Move the pair" is
// on, or sent by the arrow keys (Shift for longer steps). It steps before the buttons, so their glass follows them in
// the same frame.
class PairPart {
  stage;
  element = null;
  x = spring();
  y = spring();
  /** Where the pair goes: how far from where the layout puts it. */
  goal = [0, 0];

  constructor(stage) {
    this.stage = stage;
  }

  /** Sends the pair towards an offset from its place in the layout, kept inside the stage. */
  aim(x, y) {
    const element = this.element;
    if (element === null) return;
    const rect = this.stage.rectOf(element);
    const left = rect.x - this.x.v;
    const middle = rect.y - this.y.v + rect.h / 2;
    this.goal = [clamp(x, 12 - left, this.stage.width - 12 - left - rect.w), clamp(y, 48 - middle, this.stage.height - 48 - middle)];
    this.stage.mark();
  }

  step(dt) {
    const across = step(this.x, this.goal[0], ...SPR.move, dt, 0.02);
    const down = step(this.y, this.goal[1], ...SPR.move, dt, 0.02);
    if (this.element) this.element.style.translate = `${this.x.v.toFixed(2)}px ${this.y.v.toFixed(2)}px`;
    return across || down;
  }

  place() {}

  shapes() {}

  resize() {
    this.aim(...this.goal);
  }
}

const ARROWS = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

// The pair's holder on its stage: options move (whether a drag carries it) and home (the presses of "Put the
// buttons back").
define("pair", (stage, root, options) => {
  const part = new PairPart(stage);
  part.element = root;
  const remove = stage.add(part, true);
  let move = options.move === true;
  let home = options.home ?? 0;
  let grab = null;
  let swallow = false;
  const { on, off } = listen(root);
  on("pointerdown", (event) => {
    if (event.button !== 0 || !(event.target instanceof Element) || event.target.closest("button") === null) return;
    grab = { id: event.pointerId, x: event.clientX, y: event.clientY, from: [...part.goal], dragged: false };
    swallow = false;
  });
  on("pointermove", (event) => {
    if (grab === null || event.pointerId !== grab.id || !move) return;
    const dx = event.clientX - grab.x;
    const dy = event.clientY - grab.y;
    if (!grab.dragged && Math.hypot(dx, dy) > 5) grab.dragged = true;
    if (grab.dragged) part.aim(grab.from[0] + dx, grab.from[1] + dy);
  });
  const up = (event) => {
    if (grab === null || event.pointerId !== grab.id) return;
    swallow = grab.dragged;
    grab = null;
  };
  on("pointerup", up);
  on("pointercancel", up);
  // A button carried along is not pressed when let go.
  const click = (event) => {
    if (!swallow) return;
    swallow = false;
    event.preventDefault();
    event.stopPropagation();
  };
  root.addEventListener("click", click, true);
  on("keydown", (event) => {
    const way = ARROWS[event.key];
    if (way === undefined) return;
    event.preventDefault();
    const by = event.shiftKey ? 72 : 24;
    part.aim(part.goal[0] + way[0] * by, part.goal[1] + way[1] * by);
  });
  return {
    set(o) {
      move = o.move === true;
      const next = o.home ?? 0;
      if (next !== home) {
        home = next;
        if (home > 0) part.aim(0, 0);
      }
    },
    dispose() {
      remove();
      off();
      root.removeEventListener("click", click, true);
      root.style.translate = "";
      part.element = null;
    },
  };
});
