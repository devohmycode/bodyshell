// Bodyshell · slides. Shows the page's <section class="slide"> elements one at a time, scaled to fit the window, with
// a bar to move between them and an overview of them all. The slides keep the size their CSS gives the first one
// (1280 × 720 in the starter). Keys: → ↓ Page Down Space for the next, ← ↑ Page Up for the previous, Home and End,
// F for full screen, G for the overview (Escape leaves it). The slide shown stays in the address (#3), so the
// preview's reloads keep it. The page's language (<html lang>) sets the bar's words: English, or French for "fr".
(() => {
  const slides = Array.from(document.querySelectorAll("section.slide"));
  if (!slides.length) return;
  const FR = /^fr\b/i.test(document.documentElement.lang || "");
  /** The words in the page's language. */
  const T = (en, fr) => (FR ? fr : en);
  const W = slides[0].offsetWidth || 1280;
  const H = slides[0].offsetHeight || 720;
  const BAR = 56;

  const style = document.createElement("style");
  style.textContent = `
    html, body { height: 100%; overflow: hidden; }
    .atl-deck { position: fixed; inset: 0 0 ${BAR}px 0; display: flex; align-items: center; justify-content: center; }
    .atl-deck.atl-overview { display: block; overflow: auto; padding: 28px; box-sizing: border-box; }
    .atl-grid { display: flex; flex-wrap: wrap; gap: 20px; justify-content: center; }
    .atl-cell { position: relative; overflow: hidden; flex: none; border-radius: 6px; }
    .atl-overview .atl-cell { cursor: pointer; outline: 2px solid transparent; outline-offset: 3px; border-radius: 8px; }
    .atl-overview .atl-cell:hover { outline-color: #ffffff55; }
    .atl-overview .atl-cell.atl-on { outline-color: #ff8a3d; }
    .atl-cell > section.slide { position: absolute; left: 0; top: 0; transform-origin: 0 0; margin: 0; }
    .atl-num { display: none; } .atl-overview .atl-num { display: block; }
    .atl-overview .atl-num { position: absolute; left: 8px; bottom: 6px; font: 600 12px system-ui, sans-serif; color: #fff; background: #0009; border-radius: 6px; padding: 2px 7px; }
    .atl-bar { position: fixed; left: 50%; bottom: 10px; transform: translateX(-50%); height: 38px; display: flex; align-items: center; gap: 2px; padding: 0 6px;
      background: #1b1b21ee; color: #e9e8ef; border: 1px solid #ffffff1a; border-radius: 999px; font: 13px system-ui, "Segoe UI", sans-serif; box-shadow: 0 6px 24px #0006; user-select: none; }
    .atl-bar button { all: unset; width: 30px; height: 30px; display: grid; place-items: center; border-radius: 999px; cursor: pointer; color: inherit; }
    .atl-bar button:hover { background: #ffffff1a; }
    .atl-bar button:disabled { opacity: .35; cursor: default; background: none; }
    .atl-bar svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
    .atl-count { min-width: 64px; text-align: center; font-variant-numeric: tabular-nums; }
    .atl-sep { width: 1px; height: 18px; background: #ffffff22; margin: 0 4px; }
  `;
  document.head.appendChild(style);

  const icon = (d) => `<svg viewBox="0 0 24 24">${d}</svg>`;
  const deck = document.createElement("div");
  deck.className = "atl-deck";
  const grid = document.createElement("div");
  grid.className = "atl-grid";
  deck.appendChild(grid);
  const cells = slides.map((slide, i) => {
    const cell = document.createElement("div");
    cell.className = "atl-cell";
    cell.appendChild(slide);
    const num = document.createElement("span");
    num.className = "atl-num";
    num.textContent = String(i + 1);
    cell.appendChild(num);
    cell.addEventListener("click", () => { if (overview) { go(i); setOverview(false); } });
    grid.appendChild(cell);
    return cell;
  });

  const bar = document.createElement("div");
  bar.className = "atl-bar";
  bar.innerHTML = `
    <button data-do="prev" title="${T("Previous (←)", "Précédente (←)")}">${icon('<path d="m15 18-6-6 6-6"/>')}</button>
    <span class="atl-count"></span>
    <button data-do="next" title="${T("Next (→)", "Suivante (→)")}">${icon('<path d="m9 18 6-6-6-6"/>')}</button>
    <span class="atl-sep"></span>
    <button data-do="overview" title="${T("Overview (G)", "Vue d'ensemble (G)")}">${icon('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>')}</button>
    <button data-do="full" title="${T("Full screen (F)", "Plein écran (F)")}">${icon('<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/>')}</button>`;
  document.body.appendChild(deck);
  document.body.appendChild(bar);
  const count = bar.querySelector(".atl-count");

  let current = Math.min(Math.max((parseInt(location.hash.slice(1), 10) || 1) - 1, 0), slides.length - 1);
  let overview = false;

  function layout() {
    const thumb = Math.min(260, Math.max(160, (innerWidth - 120) / 4));
    const scale = overview ? thumb / W : Math.min((innerWidth - 48) / W, (innerHeight - BAR - 24) / H);
    cells.forEach((cell, i) => {
      cell.style.display = overview || i === current ? "" : "none";
      cell.style.width = W * scale + "px";
      cell.style.height = H * scale + "px";
      cell.classList.toggle("atl-on", i === current);
      slides[i].style.transform = `scale(${scale})`;
    });
    deck.classList.toggle("atl-overview", overview);
    count.textContent = `${current + 1} / ${slides.length}`;
    bar.querySelector('[data-do="prev"]').disabled = current === 0;
    bar.querySelector('[data-do="next"]').disabled = current === slides.length - 1;
  }

  function go(i) {
    current = Math.min(Math.max(i, 0), slides.length - 1);
    history.replaceState(null, "", "#" + (current + 1));
    layout();
  }

  function setOverview(on) {
    overview = on;
    layout();
    if (on) cells[current].scrollIntoView({ block: "nearest" });
  }

  function toggleFull() {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.();
  }

  bar.addEventListener("click", (e) => {
    const what = e.target.closest("button")?.dataset.do;
    if (what === "prev") go(current - 1);
    if (what === "next") go(current + 1);
    if (what === "overview") setOverview(!overview);
    if (what === "full") toggleFull();
  });

  addEventListener("keydown", (e) => {
    const t = e.target;
    if (t.isContentEditable || /^(input|textarea|select)$/i.test(t.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key;
    if (["ArrowRight", "ArrowDown", "PageDown", " "].includes(k)) go(current + 1);
    else if (["ArrowLeft", "ArrowUp", "PageUp"].includes(k)) go(current - 1);
    else if (k === "Home") go(0);
    else if (k === "End") go(slides.length - 1);
    else if (k === "f" || k === "F") toggleFull();
    else if (k === "g" || k === "G") setOverview(!overview);
    else if (k === "Escape" && overview) setOverview(false);
    else return;
    e.preventDefault();
  });

  addEventListener("resize", layout);
  layout();
})();
