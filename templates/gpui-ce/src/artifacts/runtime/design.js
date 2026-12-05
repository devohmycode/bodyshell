// Bodyshell · design. Frames each .artboard of the page (a screen of a mock-up, drawn at data-width × data-height) on
// a canvas, scaled to fit the window, with its name and size above it. A bar zooms (−, +, Fit, 100%) and, when
// a board gives data-phone-width and data-phone-height, switches between the computer's size and the phone's (the
// board then wears the class .phone for its CSS). Keys: + and − zoom, 0 fits, 1 is 100%. The zoom and the size
// chosen survive the preview's reloads. The page's language (<html lang>) sets the bar's words: English, or French
// for "fr".
(() => {
  const boards = Array.from(document.querySelectorAll(".artboard"));
  if (!boards.length) return;
  const FR = /^fr\b/i.test(document.documentElement.lang || "");
  /** The words in the page's language. */
  const T = (en, fr) => (FR ? fr : en);
  const pct = (n) => n + T("%", " %");
  const KEY = "bodyshell-design:" + location.pathname;
  let saved = {};
  try { saved = JSON.parse(sessionStorage.getItem(KEY) || "{}"); } catch (_) {}
  let zoom = typeof saved.zoom === "number" ? saved.zoom : null; // null: fit
  let phone = saved.phone === true;
  const hasPhone = boards.some((b) => b.dataset.phoneWidth && b.dataset.phoneHeight);

  const style = document.createElement("style");
  style.textContent = `
    html, body { margin: 0; height: 100%; }
    body { overflow: auto; }
    .atl-canvas { min-height: 100%; box-sizing: border-box; padding: 76px 40px 48px; display: flex; flex-direction: column; align-items: center; gap: 48px;
      background-color: #ecebf1; background-image: radial-gradient(#0000001c 1px, transparent 1px); background-size: 18px 18px; }
    @media (prefers-color-scheme: dark) { .atl-canvas { background-color: #141418; background-image: radial-gradient(#ffffff17 1px, transparent 1px); } }
    .atl-board { display: flex; flex-direction: column; gap: 10px; flex: none; }
    .atl-label { font: 12px system-ui, "Segoe UI", sans-serif; color: #6e6a80; }
    @media (prefers-color-scheme: dark) { .atl-label { color: #a29eb2; } }
    .atl-label b { font-weight: 600; color: inherit; margin-right: 6px; }
    .atl-holder { position: relative; overflow: hidden; border-radius: 10px; box-shadow: 0 1px 2px #0000001f, 0 12px 40px #0000002e; }
    .atl-holder.atl-phone { border-radius: 28px; outline: 8px solid #1d1b22; outline-offset: 0; }
    .atl-holder > .artboard { position: absolute; left: 0; top: 0; transform-origin: 0 0; overflow: hidden; }
    .atl-bar { position: fixed; top: 14px; left: 50%; transform: translateX(-50%); z-index: 10; height: 36px; display: flex; align-items: center; gap: 2px; padding: 0 5px;
      background: #1b1b21ee; color: #ecebf2; border: 1px solid #ffffff1a; border-radius: 999px; font: 13px system-ui, "Segoe UI", sans-serif; box-shadow: 0 6px 24px #0005; user-select: none; }
    .atl-bar button { all: unset; height: 28px; min-width: 28px; padding: 0 10px; box-sizing: border-box; display: grid; place-items: center; border-radius: 999px; cursor: pointer; }
    .atl-bar button:hover { background: #ffffff1a; }
    .atl-bar button.atl-on { background: #ffffff2b; }
    .atl-zoom { min-width: 52px; text-align: center; font-variant-numeric: tabular-nums; }
    .atl-sep { width: 1px; height: 18px; background: #ffffff22; margin: 0 4px; }
  `;
  document.head.appendChild(style);

  const canvas = document.createElement("div");
  canvas.className = "atl-canvas";
  const frames = boards.map((board) => {
    const frame = document.createElement("div");
    frame.className = "atl-board";
    const label = document.createElement("div");
    label.className = "atl-label";
    const holder = document.createElement("div");
    holder.className = "atl-holder";
    holder.appendChild(board);
    frame.append(label, holder);
    canvas.appendChild(frame);
    return { board, label, holder };
  });
  document.body.prepend(canvas);

  const bar = document.createElement("div");
  bar.className = "atl-bar";
  bar.innerHTML = (hasPhone ? `<button data-do="computer">${T("Computer", "Ordinateur")}</button><button data-do="phone">${T("Phone", "Téléphone")}</button><span class="atl-sep"></span>` : "") +
    `<button data-do="out" title="${T("Zoom out (−)", "Dézoomer (−)")}">−</button><span class="atl-zoom"></span><button data-do="in" title="${T("Zoom in (+)", "Zoomer (+)")}">+</button>
     <span class="atl-sep"></span><button data-do="fit" title="${T("Fit (0)", "Ajuster (0)")}">${T("Fit", "Ajuster")}</button><button data-do="real" title="${T("Actual size (1)", "Taille réelle (1)")}">${pct(100)}</button>`;
  document.body.appendChild(bar);

  const size = (b) => {
    const p = phone && b.dataset.phoneWidth && b.dataset.phoneHeight;
    return { w: Number(p ? b.dataset.phoneWidth : b.dataset.width) || b.offsetWidth || 1440, h: Number(p ? b.dataset.phoneHeight : b.dataset.height) || b.offsetHeight || 900, phone: !!p };
  };

  function fitScale() {
    const availW = innerWidth - 80;
    const availH = innerHeight - 76 - 48 - 22;
    const scales = frames.map(({ board }) => {
      const { w, h } = size(board);
      return frames.length === 1 ? Math.min(availW / w, availH / h) : availW / w;
    });
    return Math.max(0.05, Math.min(1, ...scales));
  }

  function layout() {
    const scale = zoom ?? fitScale();
    frames.forEach(({ board, label, holder }) => {
      const { w, h, phone: small } = size(board);
      board.style.width = w + "px";
      board.style.height = h + "px";
      board.style.transform = `scale(${scale})`;
      board.classList.toggle("phone", small);
      holder.classList.toggle("atl-phone", small);
      holder.style.width = w * scale + "px";
      holder.style.height = h * scale + "px";
      label.innerHTML = `<b></b>${w} × ${h}`;
      label.querySelector("b").textContent = board.dataset.name || T("Screen", "Écran");
    });
    bar.querySelector(".atl-zoom").textContent = pct(Math.round(scale * 100));
    bar.querySelector('[data-do="fit"]').classList.toggle("atl-on", zoom === null);
    if (hasPhone) {
      bar.querySelector('[data-do="phone"]').classList.toggle("atl-on", phone);
      bar.querySelector('[data-do="computer"]').classList.toggle("atl-on", !phone);
    }
    try { sessionStorage.setItem(KEY, JSON.stringify({ zoom, phone })); } catch (_) {}
  }

  const STEPS = [0.1, 0.25, 0.33, 0.5, 0.67, 0.75, 0.9, 1, 1.25, 1.5, 2, 3];
  function step(dir) {
    const now = zoom ?? fitScale();
    const next = dir > 0 ? STEPS.find((s) => s > now + 0.001) : [...STEPS].reverse().find((s) => s < now - 0.001);
    zoom = next ?? now;
    layout();
  }

  bar.addEventListener("click", (e) => {
    const what = e.target.closest("button")?.dataset.do;
    if (what === "in") step(1);
    else if (what === "out") step(-1);
    else if (what === "fit") { zoom = null; layout(); }
    else if (what === "real") { zoom = 1; layout(); }
    else if (what === "phone") { phone = true; layout(); }
    else if (what === "computer") { phone = false; layout(); }
  });

  addEventListener("keydown", (e) => {
    const t = e.target;
    if (t.isContentEditable || /^(input|textarea|select)$/i.test(t.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "+" || e.key === "=") step(1);
    else if (e.key === "-") step(-1);
    else if (e.key === "0") { zoom = null; layout(); }
    else if (e.key === "1") { zoom = 1; layout(); }
    else return;
    e.preventDefault();
  });

  addEventListener("resize", () => { if (zoom === null) layout(); });
  layout();
})();
