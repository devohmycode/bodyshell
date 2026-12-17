export const defaults = {
  density: "standard",
  corners: "theme",
  motion: "full",
  surface: "auto",
} as const;
export type Interactions = {
  density: "standard" | "compact" | "roomy";
  corners: "theme" | "square" | "round";
  motion: "full" | "reduced" | "off";
  surface: "auto" | "opaque" | "tinted" | "glass";
};

export function readInteractions(raw: unknown): Interactions {
  const values = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const { density, corners, motion, surface } = values;
  return {
    density: density === "compact" || density === "roomy" ? density : defaults.density,
    corners: corners === "square" || corners === "round" ? corners : defaults.corners,
    motion: motion === "reduced" || motion === "off" ? motion : defaults.motion,
    surface:
      surface === "opaque" || surface === "tinted" || surface === "glass"
        ? surface
        : defaults.surface,
  };
}

// Keep the requested values separate from the effective accessibility overrides.
export function paintInteractions(request: Interactions): void {
  const root = document.documentElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const solid = matchMedia(
    "(prefers-contrast: more), (forced-colors: active), (prefers-reduced-transparency: reduce)",
  ).matches;
  const unsupported =
    request.surface === "glass" && !globalThis.CSS?.supports("backdrop-filter", "blur(1px)");
  root.dataset["density"] = request.density;
  root.dataset["corners"] = request.corners;
  root.dataset["motion"] = reduced && request.motion === "full" ? "reduced" : request.motion;
  root.dataset["surface"] = solid || unsupported ? "opaque" : request.surface;
}

export function followSystem(read: () => Interactions) {
  const queries = [
    "(prefers-reduced-motion: reduce)",
    "(prefers-contrast: more)",
    "(forced-colors: active)",
    "(prefers-reduced-transparency: reduce)",
  ].map((query) => matchMedia(query));
  const paint = () => paintInteractions(read());
  for (const media of queries) media.addEventListener("change", paint);
  paint();
  return () => {
    for (const media of queries) media.removeEventListener("change", paint);
  };
}

export function openCommands() {
  const palette = document.querySelector<HTMLDialogElement>("dialog[data-commands]");
  if (!palette || palette.open) return;
  palette.dispatchEvent(new Event("open-commands"));
}

// A native modal keeps Tab inside. Its buttons are the actions and remain usable without shortcuts.
export function bindCommands(palette: HTMLDialogElement) {
  const input = palette.querySelector("input")!;
  const empty = palette.querySelector<HTMLElement>("[role=status]")!;
  const buttons = Array.from(palette.querySelectorAll<HTMLButtonElement>("[data-action]"));
  let opener: HTMLElement | null = null;
  let index = 0;
  let matches: HTMLButtonElement[] = [];
  const fold = (s: string) =>
    s
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .toLowerCase();
  const select = (next: number) => {
    index = matches.length ? (next + matches.length) % matches.length : 0;
    for (const button of buttons) button.toggleAttribute("data-current", button === matches[index]);
    if (matches[index]) input.setAttribute("aria-describedby", matches[index]!.id);
    else input.removeAttribute("aria-describedby");
    matches[index]?.scrollIntoView({ block: "nearest" });
  };
  const filter = () => {
    const words = fold(input.value).trim().split(/\s+/);
    matches = buttons.filter((button) => {
      const content = fold(button.textContent ?? "");
      const visible =
        (!button.hasAttribute("data-local") || !!document.querySelector("[data-interactions]")) &&
        words.every((word) => content.includes(word));
      button.hidden = !visible;
      return visible && !button.disabled;
    });
    empty.hidden = matches.length > 0;
    select(0);
  };
  const show = () => {
    if (
      document.querySelector(
        'dialog[open], [role="dialog"]:not([data-closed]), [role="menu"]:not([data-closed])',
      )
    )
      return;
    opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    input.value = "";
    palette.showModal();
    input.focus();
    filter();
  };
  const close = () => {
    palette.close();
    if (opener?.isConnected) opener.focus({ preventScroll: true });
    opener = null;
  };
  const shortcut = (event: KeyboardEvent) => {
    if (
      document.querySelector("[data-gallery-commands]") ||
      event.defaultPrevented ||
      event.isComposing ||
      event.altKey ||
      event.shiftKey ||
      !(event.ctrlKey || event.metaKey) ||
      event.key.toLowerCase() !== "k"
    )
      return;
    event.preventDefault();
    if (!event.repeat) show();
  };
  const keys = (event: KeyboardEvent) => {
    if (event.isComposing) return;
    if (event.key === "Escape") {
      event.preventDefault();
      close();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      input.focus();
      select(index + (event.key === "ArrowDown" ? 1 : -1));
    } else if (event.key === "Enter" && event.target === input) {
      event.preventDefault();
      if (!event.repeat) matches[index]?.click();
    }
  };
  const events = new AbortController();
  const options = { signal: events.signal };
  window.addEventListener("keydown", shortcut, options);
  palette.addEventListener("keydown", keys, options);
  palette.addEventListener("open-commands", show, options);
  input.addEventListener("input", filter, options);
  palette.addEventListener(
    "click",
    (event) => {
      if (event.target instanceof Element && event.target.closest("button")) close();
    },
    options,
  );
  return () => {
    events.abort();
    if (palette.open) close();
  };
}
