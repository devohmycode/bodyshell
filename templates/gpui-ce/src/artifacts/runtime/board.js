// Bodyshell · whiteboard. Turns each element data-board="key" into a whiteboard whose elements live in the page's JSON
// block <script type="application/json" id="key">:
//   { "elements": [
//       { "id": "n1", "type": "note",  "x": 80,  "y": 60, "w": 220, "h": 150, "text": "…", "color": "yellow" },
//       { "id": "b1", "type": "box",   "x": 360, "y": 80, "w": 180, "h": 72,  "text": "…" },
//       { "id": "t1", "type": "text",  "x": 80,  "y": 20, "text": "Title", "size": 28 },
//       { "id": "a1", "type": "arrow", "from": "n1", "to": "b1", "text": "…" } ] }
// Notes come in yellow, pink, blue, green, purple, grey. Arrows join two elements by their ids and follow them.
// The French words of the first pages ("boite", "texte", "fleche", "l", "de", "vers", "couleur": "jaune", "taille")
// are read too, and a block written in them is written back in them.
// Tools: Select (V), Note (N), Box (B), Text (T), Arrow (A, in French F; drawn from one element to another). A double
// click writes in an element (or makes a note on the empty board); dragging moves the selection, its corner resizes
// it; dragging the board moves the view, Shift+drag selects a rectangle; the wheel scrolls, Ctrl+wheel zooms.
// Keys: Delete, Ctrl+Z / Ctrl+Y, Ctrl+A, Ctrl+D (duplicate), the arrows (Shift: by 10), + − 0.
// The page's language (<html lang>) sets the board's words: English, or French for "fr".
// Each change goes back to the page's source in Bodyshell (window.ipc: "data:<key>\n<json>"), where Ctrl+S keeps it.
(() => {
  const hosts = Array.from(document.querySelectorAll("[data-board]"));
  if (!hosts.length) return;

  const FR = /^fr\b/i.test(document.documentElement.lang || "");
  /** The words in the page's language. */
  const T = (en, fr) => (FR ? fr : en);
  const q = (text) => T("“" + text + "”", "« " + text + " »");

  const COLOURS = { yellow: "#ffe58a", pink: "#ffc2d4", blue: "#bfdcff", green: "#c4efc9", purple: "#dccfff", grey: "#e4e3ea" };
  const COLOUR_NAMES = T(
    { yellow: "Yellow note", pink: "Pink note", blue: "Blue note", green: "Green note", purple: "Purple note", grey: "Grey note" },
    { yellow: "Note jaune", pink: "Note rose", blue: "Note bleue", green: "Note verte", purple: "Note violette", grey: "Note grise" },
  );
  const ARROW_KEY = T("a", "f");
  const NOTE = { w: 220, h: 140 }, BOX = { w: 170, h: 68 };

  // The block's French words (first pages), and back
  const FR_KEYS = { l: "w", de: "from", vers: "to", texte: "text", couleur: "color", taille: "size" };
  const FR_TYPES = { boite: "box", texte: "text", fleche: "arrow" };
  const FR_COLOURS = { jaune: "yellow", rose: "pink", bleu: "blue", vert: "green", violet: "purple", gris: "grey" };
  const invert = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [v, k]));
  const EN_KEYS = invert(FR_KEYS), EN_TYPES = invert(FR_TYPES), EN_COLOURS = invert(FR_COLOURS);
  const inFrench = (e) => Object.keys(e).some((k) => k in FR_KEYS) || e.type in FR_TYPES;
  /** An element with its keys, type and colour put in the other words. */
  const reword = (e, keys, types, colours) => {
    const out = {};
    for (const [k, v] of Object.entries(e)) out[keys[k] || k] = v;
    if (out.type in types) out.type = types[out.type];
    const colour = keys === FR_KEYS ? "color" : "couleur";
    if (typeof out[colour] === "string" && out[colour] in colours) out[colour] = colours[out[colour]];
    return out;
  };

  const style = document.createElement("style");
  style.textContent = `
    .atl-wb { --w-ink: var(--ink, #1c1b22); --w-muted: var(--muted, #6c6a78); --w-panel: var(--panel, #fff); --w-line: var(--line, #e3e2ea);
      --w-accent: var(--accent, #6d5efc); position: relative; overflow: hidden; height: var(--board-height, 100vh); outline: none; touch-action: none;
      font: 14px/1.4 "Segoe UI", system-ui, -apple-system, sans-serif; color: var(--w-ink); user-select: none; cursor: default;
      background-color: var(--bg, #f6f5fa); background-image: radial-gradient(color-mix(in srgb, var(--w-ink) 16%, transparent) 1px, transparent 1.2px); }
    .atl-wb.atl-pan, .atl-wb.atl-pan * { cursor: grabbing !important; }
    .atl-wb.atl-adding { cursor: crosshair; }
    .atl-wb-world { position: absolute; left: 0; top: 0; transform-origin: 0 0; }
    .atl-wb-links { position: absolute; left: 0; top: 0; width: 1px; height: 1px; overflow: visible; pointer-events: none; }
    .atl-wb-links path.atl-line { fill: none; stroke: color-mix(in srgb, var(--w-ink) 62%, transparent); stroke-width: 1.8; }
    .atl-wb-links path.atl-hit { fill: none; stroke: transparent; stroke-width: 14; pointer-events: stroke; cursor: pointer; }
    .atl-wb-links g.atl-on path.atl-line { stroke: var(--w-accent); stroke-width: 2.4; }
    .atl-wb-links marker path { fill: color-mix(in srgb, var(--w-ink) 62%, transparent); }
    .atl-wb-el { position: absolute; box-sizing: border-box; }
    .atl-wb-note { padding: 14px 16px; border-radius: 4px; color: #1c1b22; font-size: 15px; box-shadow: 0 1px 2px #0000001a, 0 8px 22px #00000014; }
    .atl-wb-box { display: flex; align-items: center; justify-content: center; text-align: center; padding: 10px 14px; border-radius: 12px;
      background: var(--w-panel); border: 1.5px solid color-mix(in srgb, var(--w-ink) 42%, transparent); font-weight: 600; }
    .atl-wb-text { font-weight: 650; letter-spacing: -.01em; white-space: pre; }
    .atl-wb-text.atl-small { font-weight: 400; letter-spacing: 0; color: var(--w-muted); }
    .atl-wb-label { position: absolute; transform: translate(-50%, -50%); padding: 1px 8px; border-radius: 999px; background: var(--w-panel);
      border: 1px solid var(--w-line); font-size: 12px; color: var(--w-muted); white-space: pre; cursor: pointer; }
    .atl-wb-label.atl-empty { display: none; }
    .atl-wb-label.atl-on, .atl-wb-label:focus { display: block; color: var(--w-ink); border-color: var(--w-accent); }
    .atl-wb-el .atl-t { display: block; white-space: pre-wrap; overflow-wrap: anywhere; outline: none; min-width: 1ch; min-height: 1.4em; }
    .atl-wb-text .atl-t { white-space: pre; }
    .atl-wb-el.atl-on { outline: 2px solid var(--w-accent); outline-offset: 3px; }
    .atl-wb-el .atl-t[contenteditable] { cursor: text; user-select: text; }
    .atl-wb-handle { position: absolute; right: -9px; bottom: -9px; width: 12px; height: 12px; border-radius: 3px; background: var(--w-panel);
      border: 2px solid var(--w-accent); cursor: nwse-resize; }
    .atl-wb-band { position: absolute; border: 1px solid var(--w-accent); background: color-mix(in srgb, var(--w-accent) 10%, transparent); pointer-events: none; }
    .atl-wb-bar { position: absolute; top: 12px; left: 50%; transform: translateX(-50%); z-index: 5; height: 38px; display: flex; align-items: center; gap: 2px;
      padding: 0 5px; background: #1b1b21ee; color: #ecebf2; border: 1px solid #ffffff1a; border-radius: 12px; font: 13px system-ui, "Segoe UI", sans-serif;
      box-shadow: 0 6px 24px #0005; white-space: nowrap; }
    .atl-wb-bar button { all: unset; height: 28px; min-width: 28px; padding: 0 9px; box-sizing: border-box; display: inline-flex; align-items: center;
      justify-content: center; gap: 6px; border-radius: 8px; cursor: pointer; }
    .atl-wb-bar button:hover { background: #ffffff1a; }
    .atl-wb-bar button.atl-on { background: #ffffff2e; }
    .atl-wb-bar button:disabled { opacity: .35; cursor: default; background: none; }
    .atl-wb-bar kbd { font: 10px system-ui, sans-serif; opacity: .55; }
    .atl-wb-bar .atl-sep { width: 1px; height: 18px; background: #ffffff22; margin: 0 4px; }
    .atl-wb-bar .atl-dot { width: 16px; height: 16px; min-width: 0; padding: 0; border-radius: 50%; border: 2px solid transparent; }
    .atl-wb-bar .atl-dot.atl-on { border-color: #fff; background-clip: padding-box; }
    .atl-wb-bar .atl-zoom { min-width: 46px; text-align: center; font-variant-numeric: tabular-nums; }
    .atl-wb-hint { position: absolute; left: 14px; bottom: 12px; z-index: 5; font: 12px system-ui, "Segoe UI", sans-serif; color: var(--w-muted); pointer-events: none; }
    .atl-error { border: 1px solid #d4543c66; background: #d4543c14; color: #d4543c; border-radius: 10px; padding: 10px 12px; font-size: 13px; }
  `;
  document.head.appendChild(style);

  const json = (v) => JSON.stringify(v).replace(/<\//g, "<\\/").replace(/<!--/g, "\\u003c!--");
  const ORDER = ["id", "type", "x", "y", "w", "h", "from", "to", "text", "color", "size"];

  function mount(host) {
    const key = host.dataset.board;
    const block = document.getElementById(key);
    const fail = (why) => { host.innerHTML = ""; const box = document.createElement("div"); box.className = "atl-error"; box.textContent = why; host.appendChild(box); };
    if (!block) return fail(T(`No JSON block ${q(key)} in the page (<script type="application/json" id="${key}">).`, `Aucun bloc JSON ${q(key)} dans la page (<script type="application/json" id="${key}">).`));
    let doc;
    try { doc = JSON.parse(block.textContent); } catch (e) { return fail(T(`The JSON block ${q(key)} cannot be read: ${e.message}`, `Le bloc JSON ${q(key)} ne se lit pas : ${e.message}`)); }
    if (!doc || typeof doc !== "object") doc = {};
    let items = Array.isArray(doc.elements) ? doc.elements.filter((e) => e && typeof e === "object").map((e) => ({ ...e })) : [];
    const french = items.some(inFrench);
    items = items.map((e) => reword(e, FR_KEYS, FR_TYPES, FR_COLOURS));
    items.forEach((e, i) => { if (!e.id) e.id = "e" + (i + 1); });

    // ---- the parts
    const root = document.createElement("div");
    root.className = "atl-wb";
    root.tabIndex = 0;
    const world = document.createElement("div");
    world.className = "atl-wb-world";
    const NS = "http://www.w3.org/2000/svg";
    const links = document.createElementNS(NS, "svg");
    links.setAttribute("class", "atl-wb-links");
    links.innerHTML = `<defs><marker id="atl-head-${key}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z"/></marker></defs>`;
    world.appendChild(links);
    const bar = document.createElement("div");
    bar.className = "atl-wb-bar";
    const pick = (id, label, k) => `<button data-tool="${id}" title="${label} (${k})">${label} <kbd>${k}</kbd></button>`;
    bar.innerHTML = pick("select", T("Select", "Sélection"), "V") + pick("note", "Note", "N") + pick("box", T("Box", "Boîte"), "B") + pick("text", T("Text", "Texte"), "T") + pick("arrow", T("Arrow", "Flèche"), ARROW_KEY.toUpperCase()) +
      `<span class="atl-sep"></span>` + Object.entries(COLOURS).map(([n, c]) => `<button class="atl-dot" data-colour="${n}" title="${COLOUR_NAMES[n]}" style="background:${c}"></button>`).join("") +
      `<span class="atl-sep"></span><button data-do="delete" title="${T("Delete (Del)", "Supprimer (Suppr)")}">${T("Delete", "Supprimer")}</button>` +
      `<span class="atl-sep"></span><button data-do="undo" title="${T("Undo (Ctrl+Z)", "Annuler (Ctrl+Z)")}">↶</button><button data-do="redo" title="${T("Redo (Ctrl+Y)", "Rétablir (Ctrl+Y)")}">↷</button>` +
      `<span class="atl-sep"></span><button data-do="out" title="${T("Zoom out (−)", "Dézoomer (−)")}">−</button><span class="atl-zoom"></span><button data-do="in" title="${T("Zoom in (+)", "Zoomer (+)")}">+</button><button data-do="fit" title="${T("Show all (0)", "Tout voir (0)")}">${T("Fit", "Ajuster")}</button>`;
    const hint = document.createElement("div");
    hint.className = "atl-wb-hint";
    hint.textContent = T(
      "Double-click to write · drag the board to move around · Shift + drag to select · Ctrl + wheel to zoom",
      "Double-cliquez pour écrire · glissez le fond pour vous déplacer · Maj + glisser pour sélectionner · Ctrl + molette pour zoomer",
    );
    root.append(world, bar, hint);
    host.innerHTML = "";
    host.appendChild(root);

    // ---- the view, kept across the preview's reloads
    const VIEW = "bodyshell-board:" + location.pathname + ":" + key;
    let view = null;
    try { view = JSON.parse(sessionStorage.getItem(VIEW) || "null"); } catch (_) {}
    const keepView = () => { try { sessionStorage.setItem(VIEW, JSON.stringify(view)); } catch (_) {} };
    function applyView() {
      world.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.z})`;
      const g = 22 * view.z;
      root.style.backgroundSize = `${g}px ${g}px`;
      root.style.backgroundPosition = `${view.x}px ${view.y}px`;
      bar.querySelector(".atl-zoom").textContent = Math.round(view.z * 100) + T("%", " %");
      keepView();
    }
    const toWorld = (cx, cy) => { const r = root.getBoundingClientRect(); return { x: (cx - r.left - view.x) / view.z, y: (cy - r.top - view.y) / view.z }; };
    function zoomAt(factor, cx, cy) {
      const r = root.getBoundingClientRect();
      const mx = cx - r.left, my = cy - r.top;
      const z = Math.min(3, Math.max(0.2, view.z * factor));
      view = { x: mx - (mx - view.x) * (z / view.z), y: my - (my - view.y) * (z / view.z), z };
      applyView();
    }
    function fit() {
      const shapes = items.filter((e) => e.type !== "arrow");
      const r = root.getBoundingClientRect();
      if (!shapes.length || !r.width) { view = { x: 40, y: 70, z: 1 }; applyView(); return; }
      let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
      for (const e of shapes) { const s = size(e); x1 = Math.min(x1, e.x); y1 = Math.min(y1, e.y); x2 = Math.max(x2, e.x + s.w); y2 = Math.max(y2, e.y + s.h); }
      const z = Math.min(1.25, Math.max(0.2, Math.min((r.width - 80) / (x2 - x1), (r.height - 130) / (y2 - y1))));
      view = { x: (r.width - (x2 - x1) * z) / 2 - x1 * z, y: 62 + (r.height - 100 - (y2 - y1) * z) / 2 - y1 * z, z };
      applyView();
    }

    // ---- the elements
    const nodes = new Map(); // id → its element on the page
    const measured = new Map(); // id → the size of a text, as laid out
    let selected = new Set();
    let tool = "select";
    let colour = "yellow";
    const byId = (id) => items.find((e) => e.id === id);
    const shape = (e) => e && e.type !== "arrow";
    const size = (e) => e.type === "text" ? measured.get(e.id) || { w: Number(e.w) || 160, h: (Number(e.size) || 22) * 1.4 } : { w: Number(e.w) || (e.type === "note" ? NOTE.w : BOX.w), h: Number(e.h) || (e.type === "note" ? NOTE.h : BOX.h) };

    function render() {
      for (const node of nodes.values()) node.remove();
      nodes.clear();
      links.querySelectorAll("g").forEach((g) => g.remove());
      for (const e of items) {
        if (e.type === "arrow") continue;
        const node = document.createElement("div");
        node.className = "atl-wb-el " + (e.type === "note" ? "atl-wb-note" : e.type === "text" ? "atl-wb-text" : "atl-wb-box");
        node.dataset.id = e.id;
        const t = document.createElement("span");
        t.className = "atl-t";
        t.textContent = e.text || "";
        node.appendChild(t);
        world.appendChild(node);
        nodes.set(e.id, node);
        place(e);
      }
      for (const e of items) if (e.type === "text") { const n = nodes.get(e.id); measured.set(e.id, { w: n.offsetWidth, h: n.offsetHeight }); }
      for (const e of items) if (e.type === "arrow") {
        const g = document.createElementNS(NS, "g");
        g.dataset.id = e.id;
        g.innerHTML = `<path class="atl-hit"/><path class="atl-line" marker-end="url(#atl-head-${key})"/>`;
        links.appendChild(g);
        const label = document.createElement("div");
        label.className = "atl-wb-label";
        label.dataset.id = e.id;
        label.textContent = e.text || "";
        world.appendChild(label);
        nodes.set(e.id, label);
      }
      drawLinks();
      paintSelection();
    }
    function place(e) {
      const node = nodes.get(e.id);
      if (!node) return;
      node.style.left = e.x + "px";
      node.style.top = e.y + "px";
      if (e.type === "text") {
        node.style.fontSize = (Number(e.size) || 22) + "px";
        // (a small text reads as a caption)
        node.classList.toggle("atl-small", (Number(e.size) || 22) < 17);
        node.style.width = e.w ? e.w + "px" : "";
        if (e.w) node.querySelector(".atl-t").style.whiteSpace = "pre-wrap";
      } else {
        const s = size(e);
        node.style.width = s.w + "px";
        node.style.height = s.h + "px";
        if (e.type === "note") node.style.background = COLOURS[e.color] || COLOURS.yellow;
      }
    }
    // where a line from the centre of a box towards a point leaves it, a little outside
    const edge = (e, toward, gap) => {
      const s = size(e);
      const c = { x: e.x + s.w / 2, y: e.y + s.h / 2 };
      const dx = toward.x - c.x, dy = toward.y - c.y;
      if (!dx && !dy) return c;
      const t = Math.min(dx ? (s.w / 2 + gap) / Math.abs(dx) : Infinity, dy ? (s.h / 2 + gap) / Math.abs(dy) : Infinity);
      return { x: c.x + dx * Math.min(t, 1), y: c.y + dy * Math.min(t, 1) };
    };
    const centre = (e) => { const s = size(e); return { x: e.x + s.w / 2, y: e.y + s.h / 2 }; };
    function drawLinks() {
      for (const e of items) {
        if (e.type !== "arrow") continue;
        const g = links.querySelector(`g[data-id="${CSS.escape(e.id)}"]`);
        const label = nodes.get(e.id);
        const a = byId(e.from), b = byId(e.to);
        if (!g) continue;
        if (!shape(a) || !shape(b)) { g.style.display = "none"; label.style.display = "none"; continue; }
        g.style.display = label.style.display = "";
        const p = edge(a, centre(b), 4), q = edge(b, centre(a), 7);
        const d = `M${p.x} ${p.y} L${q.x} ${q.y}`;
        g.querySelectorAll("path").forEach((path) => path.setAttribute("d", d));
        label.style.left = (p.x + q.x) / 2 + "px";
        label.style.top = (p.y + q.y) / 2 + "px";
        label.classList.toggle("atl-empty", !(e.text || "").trim() && document.activeElement !== label);
      }
    }
    function paintSelection() {
      for (const [id, node] of nodes) {
        const on = selected.has(id);
        node.classList.toggle("atl-on", on);
        const handle = node.querySelector(":scope > .atl-wb-handle");
        const e = byId(id);
        if (on && selected.size === 1 && e && (e.type === "note" || e.type === "box")) {
          if (!handle) { const h = document.createElement("div"); h.className = "atl-wb-handle"; node.appendChild(h); }
        } else if (handle) handle.remove();
      }
      links.querySelectorAll("g").forEach((g) => g.classList.toggle("atl-on", selected.has(g.dataset.id)));
      bar.querySelectorAll("[data-tool]").forEach((b) => b.classList.toggle("atl-on", b.dataset.tool === tool));
      const notes = [...selected].map(byId).filter((e) => e && e.type === "note");
      const shown = notes.length ? notes[0].color || "yellow" : colour;
      bar.querySelectorAll("[data-colour]").forEach((b) => b.classList.toggle("atl-on", b.dataset.colour === shown));
      bar.querySelector('[data-do="delete"]').disabled = !selected.size;
      bar.querySelector('[data-do="undo"]').disabled = !undo.length;
      bar.querySelector('[data-do="redo"]').disabled = !redo.length;
      root.classList.toggle("atl-adding", tool !== "select");
    }

    // ---- changes: kept for Ctrl+Z, sent back to the page's source
    const undo = [], redo = [];
    const snapshot = () => JSON.stringify(items);
    function change(apply) {
      const before = snapshot();
      apply();
      if (snapshot() === before) return;
      undo.push(before);
      if (undo.length > 200) undo.shift();
      redo.length = 0;
      render();
      send();
    }
    // a move already shown on the page, kept: `before` is the state before it
    function commit(before) {
      if (snapshot() === before) return;
      undo.push(before);
      redo.length = 0;
      paintSelection();
      send();
    }
    const step = (from, to) => {
      if (!from.length) return;
      to.push(snapshot());
      items = JSON.parse(from.pop());
      selected = new Set([...selected].filter(byId));
      render();
      send();
    };
    // the block as the page's source keeps it: an element per line
    function serialize() {
      // (in the words the block came in)
      const order = french ? ORDER.map((k) => EN_KEYS[k] || k) : ORDER;
      const kept = french ? items.map((e) => reword(e, EN_KEYS, EN_TYPES, EN_COLOURS)) : items;
      const line = (e) => "{" + [...order.filter((k) => k in e), ...Object.keys(e).filter((k) => !order.includes(k))].map((k) => json(k) + ": " + json(e[k])).join(", ") + "}";
      const rest = Object.entries(doc).filter(([k]) => k !== "elements").map(([k, v]) => `  ${json(k)}: ${json(v)}`);
      return `{\n  "elements": [\n${kept.map((e) => "    " + line(e)).join(",\n")}\n  ]${rest.length ? ",\n" + rest.join(",\n") : ""}\n}`;
    }
    function send() {
      const text = serialize();
      block.textContent = "\n" + text + "\n";
      try { window.ipc.postMessage("data:" + key + "\n" + text); } catch (_) {}
    }
    const freshId = (prefix) => { let n = 1; while (byId(prefix + n)) n++; return prefix + n; };
    const round = (e) => { e.x = Math.round(e.x); e.y = Math.round(e.y); if (e.w) e.w = Math.round(e.w); if (e.h) e.h = Math.round(e.h); };

    // ---- writing in an element
    let writing = null; // { id, t (the text's element), before }
    function write(id, selectAll = true) {
      const e = byId(id);
      if (!e) return;
      stopWriting();
      const t = e.type === "arrow" ? nodes.get(id) : nodes.get(id).querySelector(".atl-t");
      try { t.contentEditable = "plaintext-only"; } catch (_) {}
      if (t.contentEditable !== "plaintext-only") t.contentEditable = "true";
      writing = { id, t, before: snapshot() };
      t.classList.remove("atl-empty");
      t.focus();
      const range = document.createRange();
      range.selectNodeContents(t);
      if (!selectAll) range.collapse(false);
      const sel = getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      t.addEventListener("input", onWriting);
    }
    function onWriting() {
      if (!writing) return;
      const e = byId(writing.id);
      e.text = writing.t.innerText.replace(/\n$/, "");
      if (e.type === "text") { const n = nodes.get(e.id); measured.set(e.id, { w: n.offsetWidth, h: n.offsetHeight }); }
      drawLinks();
    }
    function stopWriting() {
      if (!writing) return;
      const { t, before, id } = writing;
      writing = null;
      t.removeEventListener("input", onWriting);
      t.removeAttribute("contenteditable");
      getSelection().removeAllRanges();
      const e = byId(id);
      if (e) e.text = t.innerText.replace(/\n$/, "");
      // an empty text goes away
      if (e && e.type === "text" && !e.text.trim()) items = items.filter((x) => x !== e);
      if (snapshot() !== before) { undo.push(before); redo.length = 0; render(); send(); } else drawLinks();
      root.focus({ preventScroll: true });
    }

    // ---- making
    function make(type, at) {
      const e = type === "note" ? { id: freshId("n"), type: "note", x: at.x - NOTE.w / 2, y: at.y - NOTE.h / 2, w: NOTE.w, h: NOTE.h, text: "", color: colour }
        : type === "box" ? { id: freshId("b"), type: "box", x: at.x - BOX.w / 2, y: at.y - BOX.h / 2, w: BOX.w, h: BOX.h, text: "" }
        : { id: freshId("t"), type: "text", x: at.x, y: at.y - 15, text: "", size: 22 };
      round(e);
      const before = snapshot();
      items.push(e);
      undo.push(before);
      redo.length = 0;
      selected = new Set([e.id]);
      tool = "select";
      render();
      // (sent when the writing ends)
      write(e.id);
      writing.before = before;
      undo.pop();
    }

    // ---- the pointer
    let drag = null;
    let band = null;
    root.addEventListener("pointerdown", (e) => {
      if (e.target.closest(".atl-wb-bar")) return;
      if (writing && writing.t.contains(e.target)) return;
      stopWriting();
      root.focus({ preventScroll: true });
      const at = toWorld(e.clientX, e.clientY);
      const node = e.target.closest(".atl-wb-el, .atl-wb-label");
      const g = e.target.closest("g[data-id]");
      const id = node ? node.dataset.id : g ? g.dataset.id : null;
      if (e.button === 1 || (e.button === 0 && !id && tool === "select" && !e.shiftKey)) {
        // the view follows the pointer
        e.preventDefault();
        drag = { kind: "pan", x: e.clientX, y: e.clientY, view: { ...view }, moved: false };
        root.classList.add("atl-pan");
      } else if (e.button !== 0) return;
      else if (tool === "arrow") {
        const from = id && shape(byId(id)) ? id : null;
        if (!from) return;
        const temp = document.createElementNS(NS, "path");
        temp.setAttribute("class", "atl-line");
        temp.setAttribute("marker-end", `url(#atl-head-${key})`);
        links.appendChild(temp);
        drag = { kind: "arrow", from, temp };
        moveArrow(at);
      } else if (tool !== "select") {
        make(tool, at);
        return;
      } else if (e.target.classList.contains("atl-wb-handle")) {
        const el = byId(id);
        drag = { kind: "resize", id, at, w: size(el).w, h: size(el).h, before: snapshot() };
      } else if (id) {
        if (e.shiftKey) { selected.has(id) ? selected.delete(id) : selected.add(id); }
        else if (!selected.has(id)) selected = new Set([id]);
        paintSelection();
        const moving = [...selected].map(byId).filter(shape);
        drag = { kind: "move", at, from: moving.map((el) => ({ el, x: el.x, y: el.y })), before: snapshot(), moved: false };
      } else {
        // Shift + drag on the board: a rectangle selects
        band = document.createElement("div");
        band.className = "atl-wb-band";
        root.appendChild(band);
        drag = { kind: "band", x: e.clientX, y: e.clientY, at, keep: new Set(selected) };
      }
      root.setPointerCapture(e.pointerId);
    });
    root.addEventListener("pointermove", (e) => {
      if (!drag) return;
      const at = toWorld(e.clientX, e.clientY);
      if (drag.kind === "pan") {
        drag.moved = drag.moved || Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) > 3;
        view = { ...drag.view, x: drag.view.x + e.clientX - drag.x, y: drag.view.y + e.clientY - drag.y };
        applyView();
      } else if (drag.kind === "move") {
        const dx = at.x - drag.at.x, dy = at.y - drag.at.y;
        if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 2 / view.z) return;
        drag.moved = true;
        for (const f of drag.from) { f.el.x = Math.round(f.x + dx); f.el.y = Math.round(f.y + dy); place(f.el); }
        drawLinks();
      } else if (drag.kind === "resize") {
        const el = byId(drag.id);
        el.w = Math.round(Math.max(60, drag.w + at.x - drag.at.x));
        el.h = Math.round(Math.max(36, drag.h + at.y - drag.at.y));
        place(el);
        drawLinks();
      } else if (drag.kind === "arrow") moveArrow(at);
      else if (drag.kind === "band") {
        const r = root.getBoundingClientRect();
        const x1 = Math.min(drag.x, e.clientX) - r.left, y1 = Math.min(drag.y, e.clientY) - r.top;
        Object.assign(band.style, { left: x1 + "px", top: y1 + "px", width: Math.abs(e.clientX - drag.x) + "px", height: Math.abs(e.clientY - drag.y) + "px" });
        const a = drag.at, b = at;
        const box = { x1: Math.min(a.x, b.x), y1: Math.min(a.y, b.y), x2: Math.max(a.x, b.x), y2: Math.max(a.y, b.y) };
        selected = new Set(drag.keep);
        for (const el of items) {
          if (!shape(el)) continue;
          const s = size(el);
          if (el.x < box.x2 && el.x + s.w > box.x1 && el.y < box.y2 && el.y + s.h > box.y1) selected.add(el.id);
        }
        paintSelection();
      }
    });
    function moveArrow(at) {
      const a = byId(drag.from);
      const target = targetAt(at, drag.from);
      const p = edge(a, target ? centre(target) : at, 4);
      const q = target ? edge(target, centre(a), 7) : at;
      drag.temp.setAttribute("d", `M${p.x} ${p.y} L${q.x} ${q.y}`);
    }
    const targetAt = (at, not) => [...items].reverse().find((el) => shape(el) && el.id !== not && (() => { const s = size(el); return at.x >= el.x && at.x <= el.x + s.w && at.y >= el.y && at.y <= el.y + s.h; })());
    root.addEventListener("pointerup", (e) => {
      if (!drag) return;
      const d = drag;
      drag = null;
      root.classList.remove("atl-pan");
      if (d.kind === "pan" && !d.moved && e.button === 0) { selected.clear(); paintSelection(); }
      else if (d.kind === "move" && d.moved) commit(d.before);
      else if (d.kind === "resize") commit(d.before);
      else if (d.kind === "arrow") {
        d.temp.remove();
        const target = targetAt(toWorld(e.clientX, e.clientY), d.from);
        if (target && !items.some((x) => x.type === "arrow" && x.from === d.from && x.to === target.id)) {
          const id = freshId("a");
          change(() => items.push({ id, type: "arrow", from: d.from, to: target.id, text: "" }));
          selected = new Set([id]);
          paintSelection();
        }
        tool = "select";
        paintSelection();
      } else if (d.kind === "band") { band.remove(); band = null; }
    });
    root.addEventListener("dblclick", (e) => {
      // (the pointer is captured by the board while pressed: what lies under it, not the event's target)
      const under = document.elementFromPoint(e.clientX, e.clientY) || e.target;
      if (under.closest(".atl-wb-bar")) return;
      const node = under.closest(".atl-wb-el, .atl-wb-label");
      const g = under.closest("g[data-id]");
      const id = node ? node.dataset.id : g ? g.dataset.id : null;
      if (id) { selected = new Set([id]); paintSelection(); write(id); }
      else if (tool === "select") make("note", toWorld(e.clientX, e.clientY));
    });
    root.addEventListener("wheel", (e) => {
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY);
      else { view = { ...view, x: view.x - (e.shiftKey ? e.deltaY : e.deltaX), y: view.y - (e.shiftKey ? 0 : e.deltaY) }; applyView(); }
    }, { passive: false });

    // ---- the bar
    bar.addEventListener("pointerdown", (e) => e.stopPropagation());
    bar.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      stopWriting();
      if (b.dataset.tool) { tool = b.dataset.tool; paintSelection(); }
      else if (b.dataset.colour) {
        colour = b.dataset.colour;
        const notes = [...selected].map(byId).filter((x) => x && x.type === "note");
        if (notes.length) change(() => notes.forEach((x) => (x.color = colour)));
        else { tool = "note"; paintSelection(); }
      } else act(b.dataset.do);
      root.focus({ preventScroll: true });
    });
    function act(what) {
      const r = root.getBoundingClientRect();
      if (what === "delete") remove();
      else if (what === "undo") step(undo, redo);
      else if (what === "redo") step(redo, undo);
      else if (what === "in") zoomAt(1.2, r.left + r.width / 2, r.top + r.height / 2);
      else if (what === "out") zoomAt(1 / 1.2, r.left + r.width / 2, r.top + r.height / 2);
      else if (what === "fit") fit();
    }
    function remove() {
      if (!selected.size) return;
      change(() => { items = items.filter((x) => !selected.has(x.id) && !(x.type === "arrow" && (selected.has(x.from) || selected.has(x.to)))); });
      selected.clear();
      paintSelection();
    }

    // ---- the keyboard
    root.addEventListener("keydown", (e) => {
      if (writing) {
        if (e.key === "Escape" || (e.key === "Enter" && (e.ctrlKey || e.metaKey))) { e.preventDefault(); stopWriting(); }
        return;
      }
      const ctrl = e.ctrlKey || e.metaKey;
      const tools = { v: "select", n: "note", b: "box", t: "text", [ARROW_KEY]: "arrow" };
      const nudge = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
      if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); remove(); }
      else if (ctrl && (e.key === "z" || e.key === "Z")) { e.preventDefault(); e.shiftKey ? step(redo, undo) : step(undo, redo); }
      else if (ctrl && (e.key === "y" || e.key === "Y")) { e.preventDefault(); step(redo, undo); }
      else if (ctrl && (e.key === "a" || e.key === "A")) { e.preventDefault(); selected = new Set(items.map((x) => x.id)); paintSelection(); }
      else if (ctrl && (e.key === "d" || e.key === "D")) {
        e.preventDefault();
        const copies = [...selected].map(byId).filter(shape).map((x) => ({ ...x, id: null, x: x.x + 24, y: x.y + 24 }));
        if (!copies.length) return;
        change(() => copies.forEach((x) => { x.id = freshId(x.type === "note" ? "n" : x.type === "text" ? "t" : "b"); items.push(x); }));
        selected = new Set(copies.map((x) => x.id));
        paintSelection();
      } else if (nudge[e.key] && selected.size) {
        e.preventDefault();
        const [dx, dy] = nudge[e.key].map((v) => v * (e.shiftKey ? 10 : 1));
        change(() => [...selected].map(byId).filter(shape).forEach((x) => { x.x += dx; x.y += dy; }));
      } else if (!ctrl && !e.altKey && tools[e.key.toLowerCase()]) { tool = tools[e.key.toLowerCase()]; paintSelection(); }
      else if (!ctrl && (e.key === "+" || e.key === "=")) act("in");
      else if (!ctrl && (e.key === "-" || e.key === "_")) act("out");
      else if (!ctrl && e.key === "0") act("fit");
      else if (e.key === "Enter" && selected.size === 1) { e.preventDefault(); write([...selected][0]); }
      else if (e.key === "Escape") { selected.clear(); tool = "select"; paintSelection(); }
    });

    // Ctrl+S in Bodyshell: what is being written goes back first
    addEventListener("bodyshell-commit", stopWriting);
    addEventListener("resize", () => drawLinks());

    render();
    if (view && typeof view.z === "number") applyView(); else fit();
  }

  hosts.forEach(mount);
})();
