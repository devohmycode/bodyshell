// Animate the distance between two committed layouts. Removed rows leave the DOM
// immediately. Their neighbours close the gap without a second, focusable copy.
export function listMotion() {
  let previous = new Map<string, number>();
  let order: string[] = [];
  let running: Animation[] = [];
  let host: HTMLElement | null = null;
  function cancel() {
    for (const animation of running) animation.cancel();
    running = [];
  }
  function dispose() {
    cancel();
    host = null;
    previous.clear();
    order = [];
  }
  function update(list: HTMLElement | null) {
    if (list !== host) {
      dispose();
      host = list;
    }
    if (!list) return;
    const rows = Array.from(list.querySelectorAll<HTMLElement>("[data-list-key]"));
    const keys = rows.map((row) => row.dataset["listKey"]!);
    if (order.length === keys.length && keys.every((key, i) => order[i] === key)) return;
    const mode = document.documentElement.dataset["motion"];
    const animate =
      previous.size > 0 && (mode === "full" || (!mode && !matchMedia("(prefers-reduced-motion: reduce)").matches));
    cancel();
    const savedTop = list.scrollTop;
    const top = list.getBoundingClientRect().top;
    const height = list.clientHeight;
    const next = new Map<string, number>();
    const moves: Array<() => void> = [];
    for (const row of rows) {
      const key = row.dataset["listKey"]!;
      const box = row.getBoundingClientRect();
      const y = box.top - top + savedTop;
      next.set(key, y);
      if (!animate || box.bottom <= top || box.top >= top + height) continue;
      const before = previous.get(key);
      if (before === y) continue;
      const distance = before === undefined ? 6 : Math.max(-height, Math.min(height, before - y));
      moves.push(() => {
        const animation = row.animate(
          [
            { transform: "translateY(" + distance + "px)", opacity: before === undefined ? 0 : 1 },
            { transform: "none", opacity: 1 },
          ],
          { duration: 200, easing: before === undefined ? "cubic-bezier(.16,1,.3,1)" : "ease-out", id: "ui-motion" },
        );
        running.push(animation);
      });
    }
    order = keys;
    previous = next;
    for (const move of moves) move();
  }
  return { update, dispose };
}
