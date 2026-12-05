// Bodyshell · charts. Reads the page's JSON blocks (<script type="application/json">, merged in their order) and draws
// into the elements that name a key of them:
//   data-kpis="key"                       tiles: [{ name, value, unit?, change?, lower_is_better? }]
//   data-chart="line" data-source="key"   lines: { labels: [...], series: [{ name, values: [...] }] }
//   data-chart="bar"  data-source="key"   bars:  { series: [{ name, value }] }
// (the French keys of the first pages are read too: nom, valeur, unite, evolution, baisse_favorable, etiquettes,
// valeurs). The charts are SVG, follow the element's width, and show the values under the pointer. Colours come from
// the page's CSS variables when it has them (--ink, --muted, --line, --panel, --c1 to --c5). The page's language
// (<html lang>) sets the words and the numbers: "1,284.5" and "€1.28M" in English, "1 284,5" and "1,28 M€" in French.
(() => {
  const NS = "http://www.w3.org/2000/svg";
  const FR = /^fr\b/i.test(document.documentElement.lang || "");
  /** The words in the page's language. */
  const T = (en, fr) => (FR ? fr : en);
  const q = (text) => T("“" + text + "”", "« " + text + " »");
  const fmt = (v, digits = 1) => new Intl.NumberFormat(T("en-US", "fr-FR"), { maximumFractionDigits: digits }).format(v);
  /** A value with its unit: a currency before it in English, after it in French; a percentage. */
  const withUnit = (v, unit) => {
    const money = ["€", "$", "£"].includes(unit);
    if (money && Math.abs(v) >= 1e6) return T(unit + fmt(v / 1e6, 2) + "M", fmt(v / 1e6, 2) + " M" + unit);
    const n = fmt(v, Math.abs(v) >= 1e4 ? 0 : 1);
    if (money) return T(unit + n, n + " " + unit);
    if (unit === "%") return n + T("%", " %");
    return n + " " + unit;
  };
  // each key in English, or in the French of the first pages
  const name = (o) => o.name ?? o.nom ?? "";
  const valueOf = (o) => o.value ?? o.valeur;
  const valuesOf = (o) => o.values ?? o.valeurs;
  const css = (name, fallback) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
  const color = (i) => css("--c" + (i + 1), ["#8b6cf2", "#f0884a", "#2bb3a3", "#4b8ff3", "#e0609e"][i % 5]);

  const style = document.createElement("style");
  style.textContent = `
    .atl-kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 18px; }
    .atl-kpi { background: var(--panel, #fff); border: 1px solid var(--line, #e5e5ea); border-radius: 14px; padding: 16px 18px; }
    .atl-kpi small { color: var(--muted, #777); }
    .atl-kpi b { display: block; font-size: 28px; letter-spacing: -.01em; margin: 2px 0; font-variant-numeric: tabular-nums; }
    .atl-kpi em { font-style: normal; font-weight: 600; font-size: 12px; }
    .atl-good { color: #2f9e5b; } .atl-bad { color: #d4543c; }
    .atl-chart { position: relative; }
    .atl-chart svg { display: block; width: 100%; overflow: visible; }
    .atl-chart text { fill: var(--muted, #888); font: 11px system-ui, "Segoe UI", sans-serif; }
    .atl-chart .atl-grid { stroke: var(--line, #e5e5ea); }
    .atl-legend { display: flex; gap: 14px; justify-content: flex-end; font-size: 12px; color: var(--muted, #777); margin-bottom: 4px; }
    .atl-legend i { display: inline-block; width: 10px; height: 10px; border-radius: 3px; margin-right: 6px; vertical-align: -1px; }
    .atl-tip { position: absolute; z-index: 5; pointer-events: none; transform: translate(-50%, calc(-100% - 10px)); background: #1b1b21f2; color: #fff;
      border-radius: 8px; padding: 6px 10px; font: 12px/1.5 system-ui, "Segoe UI", sans-serif; white-space: nowrap; box-shadow: 0 6px 20px #0004; }
    .atl-tip b { font-weight: 600; } .atl-tip i { display: inline-block; width: 8px; height: 8px; border-radius: 2px; margin-right: 6px; }
    .atl-error { border: 1px solid #d4543c66; background: #d4543c14; color: #d4543c; border-radius: 10px; padding: 10px 12px; font-size: 13px; }
  `;
  document.head.appendChild(style);

  const el = (name, attrs = {}, parent) => {
    const node = document.createElementNS(NS, name);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    if (parent) parent.appendChild(node);
    return node;
  };

  // ---- the data
  const data = {};
  const problems = [];
  for (const block of document.querySelectorAll('script[type="application/json"]')) {
    try {
      Object.assign(data, JSON.parse(block.textContent));
    } catch (e) {
      problems.push(T(`The JSON block ${q(block.id || "with no name")} cannot be read: ${e.message}`, `Le bloc JSON ${q(block.id || "sans nom")} ne se lit pas : ${e.message}`));
    }
  }
  const missing = (node, key) => {
    node.innerHTML = "";
    const box = document.createElement("div");
    box.className = "atl-error";
    box.textContent = problems[0] || T(`No data ${q(key)} in the page's JSON block.`, `Aucune donnée ${q(key)} dans le bloc JSON de la page.`);
    node.appendChild(box);
  };

  // ---- tiles
  function kpis(node) {
    const items = data[node.dataset.kpis];
    if (!Array.isArray(items)) return missing(node, node.dataset.kpis);
    node.className = (node.className + " atl-kpis").trim();
    node.innerHTML = "";
    for (const k of items) {
      const tile = document.createElement("div");
      tile.className = "atl-kpi";
      const value = Number(valueOf(k)) || 0;
      const unit = k.unit ?? k.unite;
      const text = unit ? withUnit(value, unit) : fmt(value, 0);
      const small = document.createElement("small");
      small.textContent = name(k);
      const b = document.createElement("b");
      b.textContent = text;
      tile.append(small, b);
      const change = k.change ?? k.evolution;
      if (typeof change === "number") {
        const good = (k.lower_is_better ?? k.baisse_favorable) ? change <= 0 : change >= 0;
        const em = document.createElement("em");
        em.className = good ? "atl-good" : "atl-bad";
        em.textContent = (change >= 0 ? "▲ " : "▼ ") + fmt(Math.abs(change)) + (unit === "%" ? " pt" : T("%", " %"));
        tile.appendChild(em);
      }
      node.appendChild(tile);
    }
  }

  // the top of the scale: four round steps that hold the largest value
  const niceMax = (v) => {
    if (v <= 0) return 4;
    const raw = v / 4, p = Math.pow(10, Math.floor(Math.log10(raw)));
    return 4 * [1, 1.5, 2, 2.5, 3, 4, 5, 10].map((m) => m * p).find((m) => m >= raw);
  };

  function tip(node, x, y, html) {
    let t = node.querySelector(".atl-tip");
    if (!t) { t = document.createElement("div"); t.className = "atl-tip"; node.appendChild(t); }
    t.innerHTML = html;
    t.style.left = x + "px";
    t.style.top = y + "px";
    t.style.display = "";
  }
  const untip = (node) => { const t = node.querySelector(".atl-tip"); if (t) t.style.display = "none"; };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

  // ---- lines
  function line(node, spec) {
    const labels = spec.labels || spec.etiquettes || [];
    const series = (spec.series || []).filter((s) => Array.isArray(valuesOf(s))).map((s) => ({ name: name(s), values: valuesOf(s) }));
    if (!series.length) return missing(node, node.dataset.source);
    node.innerHTML = "";
    node.classList.add("atl-chart");
    const legend = document.createElement("div");
    legend.className = "atl-legend";
    legend.innerHTML = series.map((s, i) => `<span><i style="background:${color(i)}"></i>${esc(s.name)}</span>`).join("");
    node.appendChild(legend);
    const W = Math.max(240, node.clientWidth), H = 240, L = 40, R = 10, T = 10, B = 26;
    const n = Math.max(labels.length, ...series.map((s) => s.values.length));
    const max = niceMax(Math.max(...series.flatMap((s) => s.values)));
    const x = (i) => L + (n <= 1 ? 0 : (i * (W - L - R)) / (n - 1));
    const y = (v) => T + (H - T - B) * (1 - v / max);
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, height: H }, node);
    for (let g = 0; g <= 4; g++) {
      const v = (max * g) / 4;
      el("line", { x1: L, x2: W - R, y1: y(v), y2: y(v), class: "atl-grid" }, svg);
      el("text", { x: L - 8, y: y(v) + 4, "text-anchor": "end" }, svg).textContent = fmt(v, 0);
    }
    const every = Math.ceil(n / Math.max(1, Math.floor((W - L - R) / 56)));
    labels.forEach((label, i) => { if (i % every === 0) el("text", { x: x(i), y: H - 6, "text-anchor": "middle" }, svg).textContent = label; });
    series.forEach((s, si) => {
      const d = s.values.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");
      if (si === 0) el("path", { d: `${d}L${x(s.values.length - 1)},${y(0)}L${x(0)},${y(0)}Z`, fill: color(0), opacity: 0.1 }, svg);
      el("path", { d, fill: "none", stroke: color(si), "stroke-width": si === 0 ? 2.5 : 2, "stroke-dasharray": si === 0 ? "" : "5 4", "stroke-linejoin": "round", "stroke-linecap": "round" }, svg);
    });
    const cursor = el("line", { y1: T, y2: H - B, stroke: css("--muted", "#888"), "stroke-dasharray": "3 3", opacity: 0 }, svg);
    const dots = series.map((_, si) => el("circle", { r: 4, fill: color(si), stroke: css("--panel", "#fff"), "stroke-width": 2, opacity: 0 }, svg));
    const hit = el("rect", { x: L, y: T, width: W - L - R, height: H - T - B, fill: "transparent" }, svg);
    hit.addEventListener("mousemove", (e) => {
      const box = svg.getBoundingClientRect();
      const px = ((e.clientX - box.left) / box.width) * W;
      const i = Math.min(n - 1, Math.max(0, Math.round(((px - L) / (W - L - R)) * (n - 1))));
      cursor.setAttribute("x1", x(i)); cursor.setAttribute("x2", x(i)); cursor.setAttribute("opacity", 0.6);
      series.forEach((s, si) => { dots[si].setAttribute("cx", x(i)); dots[si].setAttribute("cy", y(s.values[i] ?? 0)); dots[si].setAttribute("opacity", s.values[i] == null ? 0 : 1); });
      const top = Math.min(...series.map((s) => y(s.values[i] ?? 0)));
      const rows = series.map((s, si) => `<div><i style="background:${color(si)}"></i>${esc(s.name)}${T(": ", " : ")}<b>${s.values[i] == null ? "—" : fmt(s.values[i])}</b></div>`).join("");
      tip(node, (x(i) / W) * box.width, legend.offsetHeight + (top / H) * box.height, `<div><b>${esc(labels[i] ?? i + 1)}</b></div>${rows}`);
    });
    hit.addEventListener("mouseleave", () => { cursor.setAttribute("opacity", 0); dots.forEach((d) => d.setAttribute("opacity", 0)); untip(node); });
  }

  // ---- bars
  function bar(node, spec) {
    const items = (spec.series || []).map((s) => ({ name: name(s), value: valueOf(s) })).filter((s) => typeof s.value === "number");
    if (!items.length) return missing(node, node.dataset.source);
    node.innerHTML = "";
    node.classList.add("atl-chart");
    const W = Math.max(240, node.clientWidth), ROW = 30, H = items.length * ROW;
    const labelW = Math.min(170, W * 0.42), valueW = 46;
    const max = Math.max(...items.map((s) => s.value)) || 1;
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, height: H }, node);
    items.forEach((s, i) => {
      const y = i * ROW;
      const w = Math.max(2, ((W - labelW - valueW - 12) * s.value) / max);
      const g = el("g", { style: "cursor: default" }, svg);
      el("text", { x: 0, y: y + ROW / 2 + 4 }, g).textContent = s.name;
      const r = el("rect", { x: labelW, y: y + 6, width: w, height: ROW - 12, rx: 4, fill: color(0), opacity: 0.85 }, g);
      el("text", { x: labelW + w + 8, y: y + ROW / 2 + 4 }, g).textContent = fmt(s.value);
      g.addEventListener("mouseenter", () => {
        r.setAttribute("opacity", 1);
        const box = svg.getBoundingClientRect();
        const share = (s.value / items.reduce((a, b) => a + b.value, 0)) * 100;
        tip(node, ((labelW + w / 2) / W) * box.width, (y / H) * box.height + 4, `<b>${esc(s.name)}</b><div>${fmt(s.value)} · ${T(`${fmt(share)}% of the total`, `${fmt(share)} % du total`)}</div>`);
      });
      g.addEventListener("mouseleave", () => { r.setAttribute("opacity", 0.85); untip(node); });
    });
  }

  // ---- drawing, and drawing again when a chart's width changes
  function draw(node) {
    if (node.dataset.kpis) return kpis(node);
    const spec = data[node.dataset.source];
    if (!spec || typeof spec !== "object") return missing(node, node.dataset.source);
    if (node.dataset.chart === "line") line(node, spec);
    else if (node.dataset.chart === "bar") bar(node, spec);
  }
  const nodes = document.querySelectorAll("[data-kpis], [data-chart]");
  nodes.forEach(draw);
  const widths = new WeakMap();
  const watch = new ResizeObserver((entries) => {
    for (const e of entries) {
      const w = Math.round(e.contentRect.width);
      if (widths.get(e.target) !== w) { widths.set(e.target, w); if (e.target.dataset.chart) requestAnimationFrame(() => draw(e.target)); }
    }
  });
  nodes.forEach((n) => { widths.set(n, Math.round(n.clientWidth)); watch.observe(n); });
  // (a JSON block that does not read is also a script error, so the app's header says it)
  if (problems.length) setTimeout(() => { throw new Error(problems[0]); });
})();
