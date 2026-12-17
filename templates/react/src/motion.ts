/** The user's choice is persisted. Only the resolved mode goes on the document. */
export const motionModes = ["system", "reduced", "off"] as const;
export type MotionMode = (typeof motionModes)[number];

export function readMotion(value: unknown): MotionMode {
  return value === "reduced" || value === "off" ? value : "system";
}

export function resolveMotion(mode: MotionMode, reduce: boolean) {
  return mode === "system" ? (reduce ? "reduced" : "full") : mode;
}

// Only animate committed content. A new route, a modal or a resize wins immediately.
let page: Animation | undefined;
let active: ViewTransition | undefined;

function interrupt() {
  active?.skipTransition();
  active = undefined;
  page?.cancel();
  page = undefined;
}

const modal = '[role="dialog"], [role="alertdialog"], [aria-modal="true"], dialog[open]';

export function revealPage(host: HTMLElement | null) {
  interrupt();
  if (!host || document.querySelector(modal)) return;
  if (document.activeElement === document.body) host.focus({ preventScroll: true });
  if (document.documentElement.dataset["motion"] !== "full" || document.visibilityState !== "visible") return;
  // Keep the new page readable throughout. Never transform a fixed descendant.
  const entrance = host.animate([{ opacity: 0.86 }, { opacity: 1 }], {
    id: "ui-motion",
    duration: 200,
    easing: "cubic-bezier(.16,1,.3,1)",
  });
  page = entrance;
  entrance.onfinish = () => {
    if (page === entrance) page = undefined;
  };
}

/** One listener for the lifetime of the app. A theme may change while a transition is being captured. */
export function followMotion() {
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  let preference: MotionMode = "system";
  window.addEventListener("resize", interrupt);
  document.addEventListener("focusin", (event) => {
    if ((page || active) && event.target instanceof Element && event.target.closest(modal)) interrupt();
  });
  function apply() {
    const root = document.documentElement;
    const next = resolveMotion(preference, media.matches);
    if (root.dataset["motion"] === next) return;
    root.dataset["motion"] = next;
    if (next === "full") return;
    interrupt();
    // CSS and Glass springs read data-motion. Only settle our own Web Animations here.
    for (const animation of document.getAnimations?.() ?? []) {
      if (animation.id !== "ui-motion" || animation.playState === "finished") continue;
      if (animation.effect?.getComputedTiming().iterations === Infinity) animation.cancel();
      else animation.finish();
    }
  }
  media.addEventListener("change", apply);
  return (mode: MotionMode, changed: boolean, paint: () => void) => {
    preference = mode;
    apply();
    if (changed) interrupt();
    if (
      !changed ||
      document.querySelector(modal) ||
      document.documentElement.dataset["motion"] !== "full" ||
      document.visibilityState !== "visible" ||
      typeof document.startViewTransition !== "function"
    ) {
      paint();
      return;
    }
    const transition = document.startViewTransition(paint);
    active = transition;
    // A skipped capture rejects ready but must still commit the new palette.
    void transition.ready.catch(() => {});
    void transition.finished.then(() => {
      if (active === transition) active = undefined;
    });
  };
}
