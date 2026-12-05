// Bodyshell · sheet. Turns each element data-sheet="key" into a spreadsheet whose cells live in the page's JSON block
// <script type="application/json" id="key">:
//   { "cells": [[…], …], "widths": { "A": 180 }, "header": true }
// (the French keys "cellules", "largeurs" and "entete" of the first pages are read too, and kept).
// A cell holds a number, a text, or a formula that starts with "=": references (B3, $B$3, ranges A1:C4), + − * / ^ %,
// & (joins texts), comparisons (= <> < > <= >=), and SUM, AVERAGE, MIN, MAX, COUNT, COUNTA, PRODUCT, ROUND, IF, ABS,
// AND, OR (their French names too: SOMME, MOYENNE, NB, NBVAL, PRODUIT, ARRONDI, SI, ET, OU). In a formula "." marks
// decimals and "," or ";" separates the arguments.
// The page's language (<html lang>) sets the sheet's words and how numbers read and are typed: "1,234.5" and "12%" in
// English, "1 234,5" and "12 %" in French ("fr").
// The first row reads as the header (unless "header": false), a row whose first cell starts with "Total" as a total.
// Keys: arrows (Shift widens), Enter or F2 edits, Tab, Delete, Ctrl+Z / Ctrl+Y, Ctrl+C / Ctrl+X / Ctrl+V (tab-separated
// text, so a table from a spreadsheet pastes in). While a formula is typed, a click on a cell puts its reference.
// Each change goes back to the page's source in Bodyshell (window.ipc: "data:<key>\n<json>"), where Ctrl+S keeps it.
(() => {
  const hosts = Array.from(document.querySelectorAll("[data-sheet]"));
  if (!hosts.length) return;

  const FR = /^fr\b/i.test(document.documentElement.lang || "");
  /** The words in the page's language. */
  const T = (en, fr) => (FR ? fr : en);
  const E_NAME = T("#NAME?", "#NOM?"), E_VALUE = T("#VALUE!", "#VALEUR!"), E_ERROR = T("#ERROR!", "#ERREUR!");
  const q = (text) => T("“" + text + "”", "« " + text + " »");

  const style = document.createElement("style");
  style.textContent = `
    .atl-sheet { --s-line: var(--line, #e3e2ea); --s-head: color-mix(in srgb, var(--ink, #1c1b22) 5%, var(--panel, #fff));
      --s-accent: var(--accent, #6d5efc); font: 13px/1.4 "Segoe UI", system-ui, -apple-system, sans-serif; color: var(--ink, #1c1b22);
      background: var(--panel, #fff); border: 1px solid var(--s-line); border-radius: 12px; overflow: hidden; outline: none; }
    .atl-sheet-bar { display: flex; align-items: center; gap: 8px; padding: 8px 10px; border-bottom: 1px solid var(--s-line); flex-wrap: wrap; }
    .atl-sheet-name { min-width: 64px; padding: 4px 8px; border: 1px solid var(--s-line); border-radius: 6px; font-variant-numeric: tabular-nums;
      color: var(--muted, #6c6a78); text-align: center; }
    .atl-sheet-fx { font-style: italic; color: var(--muted, #6c6a78); }
    .atl-sheet-formula { flex: 1; min-width: 180px; font: inherit; color: inherit; background: transparent; border: 1px solid var(--s-line);
      border-radius: 6px; padding: 4px 8px; outline: none; }
    .atl-sheet-formula:focus { border-color: var(--s-accent); }
    .atl-sheet-tools { display: flex; gap: 2px; }
    .atl-sheet-tools button { all: unset; height: 26px; padding: 0 8px; border-radius: 6px; cursor: pointer; color: var(--muted, #6c6a78);
      font: 12px system-ui, "Segoe UI", sans-serif; display: inline-flex; align-items: center; }
    .atl-sheet-tools button:hover { background: var(--s-head); color: var(--ink, #1c1b22); }
    .atl-sheet-tools button:disabled { opacity: .4; cursor: default; background: none; }
    .atl-sheet-tools i { width: 1px; height: 16px; background: var(--s-line); margin: 5px 4px; }
    .atl-sheet-scroll { overflow: auto; max-height: var(--sheet-height, 70vh); }
    .atl-sheet table { border-collapse: separate; border-spacing: 0; table-layout: fixed; user-select: none; }
    .atl-sheet th, .atl-sheet td { height: 28px; padding: 0 8px; border-right: 1px solid var(--s-line); border-bottom: 1px solid var(--s-line);
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis; position: relative; }
    .atl-sheet th { background: var(--s-head); color: var(--muted, #6c6a78); font-weight: 500; font-size: 12px; text-align: center; position: sticky; z-index: 2; }
    .atl-sheet thead th { top: 0; }
    .atl-sheet tbody th { left: 0; z-index: 1; }
    .atl-sheet thead th:first-child { left: 0; z-index: 3; }
    .atl-sheet th.atl-on { color: var(--s-accent); background: color-mix(in srgb, var(--s-accent) 12%, var(--panel, #fff)); }
    .atl-sheet td { cursor: cell; font-variant-numeric: tabular-nums; }
    .atl-sheet td.atl-n { text-align: right; }
    .atl-sheet td.atl-b { text-align: center; }
    .atl-sheet td.atl-e { text-align: center; color: #d4543c; font-weight: 600; }
    .atl-sheet tr.atl-head td { font-weight: 600; background: color-mix(in srgb, var(--ink, #1c1b22) 3%, var(--panel, #fff)); }
    .atl-sheet tr.atl-total td { font-weight: 600; border-top: 1px solid color-mix(in srgb, var(--ink, #1c1b22) 35%, transparent); }
    .atl-sheet td.atl-in { background: color-mix(in srgb, var(--s-accent) 10%, transparent); }
    .atl-sheet td.atl-cur { box-shadow: inset 0 0 0 2px var(--s-accent); }
    .atl-sheet td.atl-ref { box-shadow: inset 0 0 0 2px #2bb3a3; }
    .atl-sheet .atl-sheet-edit { position: absolute; inset: 0; width: 100%; height: 100%; box-sizing: border-box; border: 0; margin: 0;
      padding: 0 7px; font: inherit; color: inherit; background: var(--panel, #fff); outline: 2px solid var(--s-accent); outline-offset: -2px; }
    .atl-sheet .atl-grip { position: absolute; top: 0; right: -3px; width: 7px; height: 100%; cursor: col-resize; z-index: 4; }
    .atl-sheet-status { min-height: 30px; display: flex; gap: 16px; align-items: center; justify-content: flex-end; padding: 0 12px;
      border-top: 1px solid var(--s-line); color: var(--muted, #6c6a78); font-size: 12px; font-variant-numeric: tabular-nums; }
    .atl-sheet-status b { color: var(--ink, #1c1b22); font-weight: 600; }
    .atl-error { border: 1px solid #d4543c66; background: #d4543c14; color: #d4543c; border-radius: 10px; padding: 10px 12px; font-size: 13px; }
  `;
  document.head.appendChild(style);

  // ------------------------------------------------------------------ names and numbers

  const colName = (i) => { let s = ""; i += 1; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
  const colIndex = (s) => { let n = 0; for (const ch of s.toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64); return n - 1; };
  const at = (c, r) => colName(c) + (r + 1);

  const fmt2 = new Intl.NumberFormat(T("en-US", "fr-FR"), { maximumFractionDigits: 2 });
  const fmt4 = new Intl.NumberFormat(T("en-US", "fr-FR"), { maximumFractionDigits: 4 });
  /** A number as the cell's text shows it while edited: "12.5" in English, "12,5" in French. */
  const plain = (v) => (FR ? String(v).replace(".", ",") : String(v));
  const showNumber = (v) => (v !== 0 && Math.abs(v) < 1 ? fmt4 : fmt2).format(v);

  /** A number as it is typed ("1,234.5" or in French "1 234,5", "1234.5", "-12", "12%"), or null. */
  const parseNumber = (text) => {
    let s = String(text).replace(/[\s  ]/g, "");
    let pct = false;
    if (s.endsWith("%")) { pct = true; s = s.slice(0, -1); }
    if (FR && /^[-+]?\d+,\d+$/.test(s)) s = s.replace(",", ".");
    else if (!FR && /^[-+]?\d{1,3}(,\d{3})+(\.\d*)?$/.test(s)) s = s.replace(/,/g, "");
    else if (!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s)) return null;
    const v = Number(s);
    return Number.isFinite(v) ? (pct ? v / 100 : v) : null;
  };

  /** What a typed text keeps: "" (empty), a formula, a number (plain ones become JSON numbers), or the text. */
  const typed = (text) => {
    const t = String(text).trim();
    if (t === "") return "";
    if (t.startsWith("=")) return t.length > 1 ? t : "";
    const n = parseNumber(t);
    return n !== null && !t.endsWith("%") ? n : t;
  };

  // ------------------------------------------------------------------ formulas

  const ERR = (code) => ({ err: code });
  const isErr = (v) => v !== null && typeof v === "object" && "err" in v;
  const REF = /^\$?([A-Za-z]{1,3})\$?(\d+)$/;

  /** The pieces of a formula (without its "="), each with where it starts and ends in the text. */
  function tokenize(src) {
    const out = [];
    let i = 0;
    while (i < src.length) {
      const ch = src[i];
      if (/\s/.test(ch)) { i++; continue; }
      const rest = src.slice(i);
      let m;
      if ((m = /^(\d+\.?\d*|\.\d+)(e[-+]?\d+)?/i.exec(rest))) out.push({ k: "num", v: Number(m[0]), s: i, e: (i += m[0].length) });
      else if (ch === '"') {
        let j = i + 1, v = "";
        while (j < src.length) { if (src[j] === '"') { if (src[j + 1] === '"') { v += '"'; j += 2; continue; } break; } v += src[j++]; }
        out.push({ k: "str", v, s: i, e: (i = j + 1) });
      } else if ((m = /^#(REF!|DIV\/0!|NAME\?|NOM\?|VALUE!|VALEUR!|CYCLE!|N\/A)/i.exec(rest))) out.push({ k: "err", v: m[0].toUpperCase(), s: i, e: (i += m[0].length) });
      else if ((m = /^\$?[A-Za-z]{1,3}\$?\d+(?![\w(])/.exec(rest)) && REF.test(m[0])) out.push({ k: "ref", v: m[0], s: i, e: (i += m[0].length) });
      else if ((m = /^[A-Za-zÀ-ÿ_][A-Za-zÀ-ÿ0-9_.]*/.exec(rest))) out.push({ k: "name", v: m[0].toUpperCase(), s: i, e: (i += m[0].length) });
      else if ((m = /^(<=|>=|<>|[-+*/^&=<>%:(),;])/.exec(rest))) out.push({ k: "op", v: m[0], s: i, e: (i += m[0].length) });
      else throw new Error(T("unexpected character ", "caractère inattendu ") + q(ch));
    }
    return out;
  }

  const refOf = (text) => {
    const m = REF.exec(text);
    return { c: colIndex(m[1]), r: Number(m[2]) - 1, ac: text.startsWith("$"), ar: /\$\d/.test(text) };
  };
  const refText = (ref) => (ref.ac ? "$" : "") + colName(ref.c) + (ref.ar ? "$" : "") + (ref.r + 1);

  /** The tree of a formula. */
  function parse(src) {
    const t = tokenize(src);
    let i = 0;
    const peek = (v) => t[i] && t[i].k === "op" && t[i].v === v;
    const take = (v) => { if (peek(v)) { i++; return true; } return false; };
    const expect = (v) => { if (!take(v)) throw new Error(T(q(v) + " expected", q(v) + " attendu")); };
    const compare = () => {
      let a = concat();
      for (const op of ["<=", ">=", "<>", "=", "<", ">"]) if (take(op)) return { t: "bin", op, a, b: concat() };
      return a;
    };
    const concat = () => { let a = additive(); while (take("&")) a = { t: "bin", op: "&", a, b: additive() }; return a; };
    const additive = () => {
      let a = term();
      for (;;) { if (take("+")) a = { t: "bin", op: "+", a, b: term() }; else if (take("-")) a = { t: "bin", op: "-", a, b: term() }; else return a; }
    };
    const term = () => {
      let a = power();
      for (;;) { if (take("*")) a = { t: "bin", op: "*", a, b: power() }; else if (take("/")) a = { t: "bin", op: "/", a, b: power() }; else return a; }
    };
    const power = () => { let a = unary(); while (take("^")) a = { t: "bin", op: "^", a, b: unary() }; return a; };
    const unary = () => (take("-") ? { t: "neg", a: unary() } : take("+") ? unary() : percent());
    const percent = () => { let a = primary(); while (take("%")) a = { t: "pct", a }; return a; };
    const primary = () => {
      const tok = t[i++];
      if (!tok) throw new Error(T("unfinished formula", "formule incomplète"));
      if (tok.k === "num") return { t: "val", v: tok.v };
      if (tok.k === "str") return { t: "val", v: tok.v };
      if (tok.k === "err") return { t: "val", v: ERR(tok.v) };
      if (tok.k === "ref") {
        const a = refOf(tok.v);
        if (take(":")) {
          const end = t[i++];
          if (!end || end.k !== "ref") throw new Error(T("unfinished range", "plage incomplète"));
          const b = refOf(end.v);
          return { t: "range", c1: Math.min(a.c, b.c), r1: Math.min(a.r, b.r), c2: Math.max(a.c, b.c), r2: Math.max(a.r, b.r) };
        }
        return { t: "ref", c: a.c, r: a.r };
      }
      if (tok.k === "name") {
        if (take("(")) {
          const args = [];
          if (!peek(")")) do args.push(compare()); while (take(";") || take(","));
          expect(")");
          return { t: "fn", name: tok.v, args };
        }
        if (tok.v === "VRAI" || tok.v === "TRUE") return { t: "val", v: true };
        if (tok.v === "FAUX" || tok.v === "FALSE") return { t: "val", v: false };
        return { t: "val", v: ERR(E_NAME) };
      }
      if (tok.k === "op" && tok.v === "(") { const e = compare(); expect(")"); return e; }
      throw new Error(T("unexpected ", "") + q(tok.v) + T("", " inattendu"));
    };
    const tree = compare();
    if (i < t.length) throw new Error(T("one " + q(t[i].v ?? "") + " too many", q(t[i].v ?? "") + " en trop"));
    return tree;
  }

  /** A formula whose references follow rows or columns put in or taken out: `axis` "r" or "c", `from` the first
   *  index moved, `delta` how many put in (> 0) or taken out (< 0). A reference to what was taken out becomes #REF!. */
  function shiftRefs(formula, axis, from, delta) {
    let t;
    try { t = tokenize(formula.slice(1)); } catch (_) { return formula; }
    const src = formula.slice(1);
    const gone = delta < 0 ? [from, from - delta - 1] : null;
    const move = (ref, end) => {
      let v = ref[axis];
      if (delta > 0) { if (v >= from) v += delta; }
      else if (v > gone[1]) v += delta;
      else if (v >= gone[0]) { if (end === undefined) return null; v = end === 0 ? gone[0] : gone[0] - 1; }
      return { ...ref, [axis]: v };
    };
    let out = "", last = 0;
    for (let k = 0; k < t.length; k++) {
      if (t[k].k !== "ref") continue;
      const isRange = t[k + 1] && t[k + 1].v === ":" && t[k + 2] && t[k + 2].k === "ref";
      const s = t[k].s, e = isRange ? t[k + 2].e : t[k].e;
      let text;
      if (isRange) {
        const a = move(refOf(t[k].v), 0), b = move(refOf(t[k + 2].v), 1);
        text = !a || !b || a[axis] > b[axis] ? "#REF!" : refText(a) + ":" + refText(b);
        k += 2;
      } else {
        const a = move(refOf(t[k].v));
        text = a ? refText(a) : "#REF!";
      }
      out += src.slice(last, s) + text;
      last = e;
    }
    return "=" + out + src.slice(last);
  }

  /** A formula copied `dc` columns and `dr` rows further: its relative references follow, its $ ones stay. */
  function translate(formula, dc, dr) {
    let t;
    try { t = tokenize(formula.slice(1)); } catch (_) { return formula; }
    const src = formula.slice(1);
    let out = "", last = 0;
    for (const tok of t) {
      if (tok.k !== "ref") continue;
      const ref = refOf(tok.v);
      const moved = { ...ref, c: ref.ac ? ref.c : ref.c + dc, r: ref.ar ? ref.r : ref.r + dr };
      out += src.slice(last, tok.s) + (moved.c < 0 || moved.r < 0 ? "#REF!" : refText(moved));
      last = tok.e;
    }
    return "=" + out + src.slice(last);
  }

  // ------------------------------------------------------------------ one sheet

  function mount(host) {
    const key = host.dataset.sheet;
    const block = document.getElementById(key);
    const fail = (why) => { host.innerHTML = ""; const box = document.createElement("div"); box.className = "atl-error"; box.textContent = why; host.appendChild(box); };
    if (!block) return fail(T(`No JSON block ${q(key)} in the page (<script type="application/json" id="${key}">).`, `Aucun bloc JSON ${q(key)} dans la page (<script type="application/json" id="${key}">).`));
    let doc;
    try { doc = JSON.parse(block.textContent); } catch (e) { return fail(T(`The JSON block ${q(key)} cannot be read: ${e.message}`, `Le bloc JSON ${q(key)} ne se lit pas : ${e.message}`)); }
    if (!doc || typeof doc !== "object") doc = {};
    // (the keys the block uses, English or French, are the ones written back)
    const CELLS = "cells" in doc || !("cellules" in doc) ? "cells" : "cellules";
    const WIDTHS = "widths" in doc || !("largeurs" in doc) ? "widths" : "largeurs";
    let cells = Array.isArray(doc[CELLS]) ? doc[CELLS].map((row) => (Array.isArray(row) ? row.slice() : [])) : [];
    let widths = doc[WIDTHS] && typeof doc[WIDTHS] === "object" ? { ...doc[WIDTHS] } : {};
    const header = (doc.header ?? doc.entete) !== false;
    const square = () => {
      const cols = Math.max(1, ...cells.map((r) => r.length));
      if (!cells.length) cells.push([]);
      cells = cells.map((r) => { const row = r.slice(); while (row.length < cols) row.push(""); return row.map((v) => (v === null || v === undefined ? "" : v)); });
    };
    square();
    const rows = () => cells.length;
    const cols = () => cells[0].length;
    const raw = (c, r) => (r >= 0 && r < rows() && c >= 0 && c < cols() ? cells[r][c] : "");

    // ---- evaluation (cached until the next change)
    let cache = new Map();
    const visiting = new Set();
    const trees = new Map();
    const treeOf = (formula) => {
      if (!trees.has(formula)) { try { trees.set(formula, parse(formula.slice(1))); } catch (e) { trees.set(formula, { t: "val", v: ERR(E_ERROR), why: e.message }); } }
      return trees.get(formula);
    };
    const value = (c, r) => {
      const k = c + ":" + r;
      if (cache.has(k)) return cache.get(k);
      if (visiting.has(k)) return ERR("#CYCLE!");
      visiting.add(k);
      const v = valueOfRaw(raw(c, r));
      visiting.delete(k);
      cache.set(k, v);
      return v;
    };
    const valueOfRaw = (x) => {
      if (x === "" || x === null) return null;
      if (typeof x === "number" || typeof x === "boolean") return x;
      const s = String(x);
      if (s.startsWith("=")) { const v = evaluate(treeOf(s)); return Array.isArray(v) ? (v.length === 1 ? v[0] ?? 0 : ERR(E_VALUE)) : v; }
      const n = parseNumber(s);
      return n !== null ? n : s;
    };
    const num = (v) => {
      if (isErr(v)) return v;
      if (v === null) return 0;
      if (typeof v === "number") return v;
      if (typeof v === "boolean") return v ? 1 : 0;
      const n = parseNumber(v);
      return n === null ? ERR(E_VALUE) : n;
    };
    const text = (v) => (v === null ? "" : typeof v === "boolean" ? (v ? T("TRUE", "VRAI") : T("FALSE", "FAUX")) : typeof v === "number" ? plain(v) : String(v));
    const rangeValues = (n) => { const out = []; for (let r = n.r1; r <= n.r2; r++) for (let c = n.c1; c <= n.c2; c++) out.push(value(c, r)); return out; };
    // the numbers among the arguments: those of ranges and references (their texts and blanks left aside), and
    // those given as such
    const numbers = (args) => {
      const out = [];
      for (const a of args) {
        if (a.t === "range" || a.t === "ref") {
          for (const v of a.t === "range" ? rangeValues(a) : [value(a.c, a.r)]) {
            if (isErr(v)) return v;
            if (typeof v === "number") out.push(v);
          }
        } else {
          const v = num(evaluate(a));
          if (isErr(v)) return v;
          out.push(v);
        }
      }
      return out;
    };
    const truth = (v) => (isErr(v) ? v : typeof v === "string" ? (/^(vrai|true)$/i.test(v) ? true : /^(faux|false)$/i.test(v) ? false : ERR(E_VALUE)) : Boolean(num(v)));
    const FUNCTIONS = {
      SUM: (args) => { const n = numbers(args); return isErr(n) ? n : n.reduce((s, x) => s + x, 0); },
      AVERAGE: (args) => { const n = numbers(args); return isErr(n) ? n : n.length ? n.reduce((s, x) => s + x, 0) / n.length : ERR("#DIV/0!"); },
      MIN: (args) => { const n = numbers(args); return isErr(n) ? n : n.length ? Math.min(...n) : 0; },
      MAX: (args) => { const n = numbers(args); return isErr(n) ? n : n.length ? Math.max(...n) : 0; },
      COUNT: (args) => { const n = numbers(args.filter((a) => a.t === "range" || a.t === "ref")); return isErr(n) ? n : n.length; },
      COUNTA: (args) => args.reduce((s, a) => s + (a.t === "range" ? rangeValues(a) : [a.t === "ref" ? value(a.c, a.r) : evaluate(a)]).filter((v) => v !== null && v !== "").length, 0),
      PRODUCT: (args) => { const n = numbers(args); return isErr(n) ? n : n.reduce((s, x) => s * x, 1); },
      ROUND: (args) => {
        if (!args.length || args.length > 2) return ERR(E_VALUE);
        const x = num(evaluate(args[0])), d = args[1] ? num(evaluate(args[1])) : 0;
        if (isErr(x)) return x;
        if (isErr(d)) return d;
        const f = 10 ** Math.trunc(d);
        return (Math.sign(x) * Math.round(Math.abs(x) * f + 1e-9)) / f;
      },
      IF: (args) => {
        if (args.length < 2 || args.length > 3) return ERR(E_VALUE);
        const cond = truth(evaluate(args[0]));
        if (isErr(cond)) return cond;
        return cond ? evaluate(args[1]) : args[2] ? evaluate(args[2]) : false;
      },
      ABS: (args) => { if (args.length !== 1) return ERR(E_VALUE); const x = num(evaluate(args[0])); return isErr(x) ? x : Math.abs(x); },
      AND: (args) => { for (const a of args) { const v = truth(evaluate(a)); if (isErr(v)) return v; if (!v) return false; } return true; },
      OR: (args) => { for (const a of args) { const v = truth(evaluate(a)); if (isErr(v)) return v; if (v) return true; } return false; },
    };
    const FRENCH_NAMES = { SOMME: "SUM", MOYENNE: "AVERAGE", NB: "COUNT", NBVAL: "COUNTA", PRODUIT: "PRODUCT", ARRONDI: "ROUND", SI: "IF", ET: "AND", OU: "OR" };
    function evaluate(n) {
      switch (n.t) {
        case "val": return n.v;
        case "ref": return value(n.c, n.r);
        case "range": return rangeValues(n);
        case "neg": { const v = num(evaluate(n.a)); return isErr(v) ? v : -v; }
        case "pct": { const v = num(evaluate(n.a)); return isErr(v) ? v : v / 100; }
        case "fn": { const f = FUNCTIONS[FRENCH_NAMES[n.name] || n.name]; return f ? f(n.args) : ERR(E_NAME); }
        case "bin": {
          let a = evaluate(n.a), b = evaluate(n.b);
          if (Array.isArray(a) || Array.isArray(b)) return ERR(E_VALUE);
          if (isErr(a)) return a;
          if (isErr(b)) return b;
          if (n.op === "&") return text(a) + text(b);
          if (["=", "<>", "<", ">", "<=", ">="].includes(n.op)) {
            if (a === null) a = typeof b === "string" ? "" : 0;
            if (b === null) b = typeof a === "string" ? "" : 0;
            const cmp = typeof a === "string" && typeof b === "string" ? a.localeCompare(b, "fr", { sensitivity: "base" }) : typeof a === typeof b ? (a < b ? -1 : a > b ? 1 : 0) : typeof a === "string" ? 1 : -1;
            return { "=": cmp === 0, "<>": cmp !== 0, "<": cmp < 0, ">": cmp > 0, "<=": cmp <= 0, ">=": cmp >= 0 }[n.op];
          }
          a = num(a); b = num(b);
          if (isErr(a)) return a;
          if (isErr(b)) return b;
          switch (n.op) {
            case "+": return a + b;
            case "-": return a - b;
            case "*": return a * b;
            case "/": return b === 0 ? ERR("#DIV/0!") : a / b;
            case "^": { const v = a ** b; return Number.isFinite(v) ? v : ERR(E_VALUE); }
          }
        }
      }
      return ERR(E_VALUE);
    }

    // ---- what a cell shows
    const shown = (c, r) => {
      const x = raw(c, r);
      const v = value(c, r);
      if (isErr(v)) return { text: v.err, cls: "atl-e", why: typeof x === "string" && x.startsWith("=") ? treeOf(x).why : undefined };
      if (v === null) return { text: "", cls: "" };
      if (typeof v === "boolean") return { text: v ? "VRAI" : "FAUX", cls: "atl-b" };
      if (typeof v === "number") {
        // a number typed with its own look ("12 %", "1 200") shows as typed
        const own = typeof x === "string" && !x.startsWith("=");
        return { text: own ? x : showNumber(v), cls: "atl-n" };
      }
      return { text: String(v), cls: "" };
    };

    // ---- the page's parts
    const root = document.createElement("div");
    root.className = "atl-sheet";
    root.tabIndex = 0;
    root.innerHTML = `
      <div class="atl-sheet-bar">
        <span class="atl-sheet-name"></span><span class="atl-sheet-fx">fx</span>
        <input class="atl-sheet-formula" spellcheck="false" aria-label="${T("Cell content", "Contenu de la cellule")}">
        <div class="atl-sheet-tools">
          <button data-do="undo" title="${T("Undo (Ctrl+Z)", "Annuler (Ctrl+Z)")}">↶</button><button data-do="redo" title="${T("Redo (Ctrl+Y)", "Rétablir (Ctrl+Y)")}">↷</button><i></i>
          <button data-do="row" title="${T("Insert a row above the selection", "Insérer une ligne au-dessus de la sélection")}">${T("+ Row", "+ Ligne")}</button>
          <button data-do="col" title="${T("Insert a column left of the selection", "Insérer une colonne à gauche de la sélection")}">${T("+ Column", "+ Colonne")}</button><i></i>
          <button data-do="delrow" title="${T("Delete the selection's rows", "Supprimer les lignes de la sélection")}">${T("− Row", "− Ligne")}</button>
          <button data-do="delcol" title="${T("Delete the selection's columns", "Supprimer les colonnes de la sélection")}">${T("− Column", "− Colonne")}</button>
        </div>
      </div>
      <div class="atl-sheet-scroll"><table><colgroup></colgroup><thead></thead><tbody></tbody></table></div>
      <div class="atl-sheet-status"></div>`;
    host.innerHTML = "";
    host.appendChild(root);
    const nameBox = root.querySelector(".atl-sheet-name");
    const bar = root.querySelector(".atl-sheet-formula");
    const table = root.querySelector("table");
    const status = root.querySelector(".atl-sheet-status");
    const button = (what) => root.querySelector(`[data-do="${what}"]`);

    // ---- selection, kept across the preview's reloads
    const SEL = "bodyshell-sheet:" + location.pathname + ":" + key;
    let cur = { c: 0, r: 0 }, anchor = { c: 0, r: 0 };
    try { const s = JSON.parse(sessionStorage.getItem(SEL) || "null"); if (s) { cur = { c: s.c, r: s.r }; anchor = { ...cur }; } } catch (_) {}
    const clampSel = () => {
      cur = { c: Math.min(Math.max(cur.c, 0), cols() - 1), r: Math.min(Math.max(cur.r, 0), rows() - 1) };
      anchor = { c: Math.min(Math.max(anchor.c, 0), cols() - 1), r: Math.min(Math.max(anchor.r, 0), rows() - 1) };
    };
    const box = () => ({ c1: Math.min(cur.c, anchor.c), r1: Math.min(cur.r, anchor.r), c2: Math.max(cur.c, anchor.c), r2: Math.max(cur.r, anchor.r) });

    // ---- the grid
    let tds = [];
    const widthOf = (c) => Number(widths[colName(c)]) || (c === 0 ? 160 : 112);
    function render() {
      cache = new Map();
      clampSel();
      const C = cols(), R = rows();
      table.querySelector("colgroup").innerHTML = `<col style="width:44px">` + Array.from({ length: C }, (_, c) => `<col style="width:${widthOf(c)}px">`).join("");
      table.style.width = 44 + Array.from({ length: C }, (_, c) => widthOf(c)).reduce((s, w) => s + w, 0) + "px";
      table.querySelector("thead").innerHTML = "<tr><th></th>" + Array.from({ length: C }, (_, c) => `<th data-c="${c}">${colName(c)}<span class="atl-grip" data-grip="${c}"></span></th>`).join("") + "</tr>";
      const body = table.querySelector("tbody");
      body.innerHTML = "";
      tds = [];
      for (let r = 0; r < R; r++) {
        const tr = document.createElement("tr");
        if (header && r === 0) tr.className = "atl-head";
        // (a row whose first cell starts with "Total" reads as one)
        else if (typeof cells[r][0] === "string" && /^total\b/i.test(cells[r][0].trim())) tr.className = "atl-total";
        const th = document.createElement("th");
        th.textContent = r + 1;
        th.dataset.r = r;
        tr.appendChild(th);
        const line = [];
        for (let c = 0; c < C; c++) {
          const td = document.createElement("td");
          const s = shown(c, r);
          td.textContent = s.text;
          if (s.cls) td.className = s.cls;
          if (s.why) td.title = s.why;
          td.dataset.c = c;
          td.dataset.r = r;
          tr.appendChild(td);
          line.push(td);
        }
        tds.push(line);
        body.appendChild(tr);
      }
      paint();
    }
    function paint() {
      clampSel();
      const b = box();
      for (const line of tds) for (const td of line) {
        const c = +td.dataset.c, r = +td.dataset.r;
        td.classList.toggle("atl-in", c >= b.c1 && c <= b.c2 && r >= b.r1 && r <= b.r2 && (b.c1 !== b.c2 || b.r1 !== b.r2));
        td.classList.toggle("atl-cur", c === cur.c && r === cur.r);
      }
      table.querySelectorAll("thead th[data-c]").forEach((th) => th.classList.toggle("atl-on", +th.dataset.c >= b.c1 && +th.dataset.c <= b.c2));
      table.querySelectorAll("tbody th").forEach((th) => th.classList.toggle("atl-on", +th.dataset.r >= b.r1 && +th.dataset.r <= b.r2));
      nameBox.textContent = b.c1 === b.c2 && b.r1 === b.r2 ? at(cur.c, cur.r) : at(b.c1, b.r1) + ":" + at(b.c2, b.r2);
      if (!editing) { const x = raw(cur.c, cur.r); bar.value = typeof x === "number" ? plain(x) : String(x); }
      // the figures of the selection, as a spreadsheet's status bar gives them
      const n = [];
      let filled = 0;
      for (let r = b.r1; r <= b.r2; r++) for (let c = b.c1; c <= b.c2; c++) { const v = value(c, r); if (v !== null && v !== "") filled++; if (typeof v === "number") n.push(v); }
      status.innerHTML = n.length > 1
        ? `<span>${T("Sum: ", "Somme : ")}<b>${showNumber(n.reduce((s, x) => s + x, 0))}</b></span><span>${T("Average: ", "Moyenne : ")}<b>${showNumber(n.reduce((s, x) => s + x, 0) / n.length)}</b></span><span>${T("Count: ", "Nombre : ")}<b>${filled}</b></span>`
        : `<span>${T(`${rows()} rows · ${cols()} columns`, `${rows()} lignes · ${cols()} colonnes`)}</span>`;
      button("undo").disabled = !undo.length;
      button("redo").disabled = !redo.length;
      try { sessionStorage.setItem(SEL, JSON.stringify(cur)); } catch (_) {}
    }
    const reveal = () => { const td = tds[cur.r] && tds[cur.r][cur.c]; if (td) td.scrollIntoView({ block: "nearest", inline: "nearest" }); };

    // ---- changes: kept for Ctrl+Z, sent back to the page's source
    const undo = [], redo = [];
    const snapshot = () => JSON.stringify({ cells, widths });
    const restore = (s) => { const o = JSON.parse(s); cells = o.cells; widths = o.widths; };
    function change(apply) {
      const before = snapshot();
      apply();
      square();
      if (snapshot() === before) return;
      undo.push(before);
      if (undo.length > 200) undo.shift();
      redo.length = 0;
      trees.clear();
      render();
      send();
    }
    // the block as the page's source keeps it: a row of cells per line, so a change shows as a line changed
    const json = (v) => JSON.stringify(v).replace(/<\//g, "<\\/").replace(/<!--/g, "\\u003c!--");
    function serialize() {
      const body = cells.map((row) => "    [" + row.map(json).join(", ") + "]").join(",\n");
      const tail = [];
      if (Object.keys(widths).length) tail.push(`  ${json(WIDTHS)}: ${json(widths).replace(/,/g, ", ").replace(/:/g, ": ")}`);
      for (const [k, v] of Object.entries(doc)) if (k !== CELLS && k !== WIDTHS) tail.push(`  ${json(k)}: ${json(v)}`);
      return `{\n  ${json(CELLS)}: [\n${body}\n  ]${tail.length ? ",\n" + tail.join(",\n") : ""}\n}`;
    }
    function send() {
      const text = serialize();
      block.textContent = "\n" + text + "\n";
      try { window.ipc.postMessage("data:" + key + "\n" + text); } catch (_) {}
    }
    const step = (from, to) => {
      if (!from.length) return;
      to.push(snapshot());
      restore(from.pop());
      trees.clear();
      render();
      send();
    };

    // ---- editing a cell
    let editing = null; // { input, c, r, quick: typed over (arrows leave), from: "cell" | "bar" }
    function startEdit(initial, quick) {
      if (editing) return;
      const td = tds[cur.r][cur.c];
      const x = raw(cur.c, cur.r);
      const input = document.createElement("input");
      input.className = "atl-sheet-edit";
      input.spellcheck = false;
      input.value = initial !== undefined ? initial : typeof x === "number" ? plain(x) : String(x);
      td.appendChild(input);
      editing = { input, c: cur.c, r: cur.r, quick };
      bar.value = input.value;
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
      input.addEventListener("input", () => { bar.value = input.value; marks(); });
      input.addEventListener("keydown", editKeys);
      marks();
    }
    function stopEdit(keep) {
      if (!editing) return;
      const { input, c, r } = editing;
      const textTyped = input.value;
      // (the formula bar stays; a cell's own field goes)
      if (!editing.bar) input.remove();
      editing = null;
      marks();
      if (keep) change(() => { cells[r][c] = typed(textTyped); });
      else paint();
      root.focus({ preventScroll: true });
    }
    // the cells a formula being typed names, outlined
    function marks() {
      table.querySelectorAll("td.atl-ref").forEach((td) => td.classList.remove("atl-ref"));
      if (!editing || !editing.input.value.startsWith("=")) return;
      let t;
      try { t = tokenize(editing.input.value.slice(1)); } catch (_) { return; }
      for (let k = 0; k < t.length; k++) {
        if (t[k].k !== "ref") continue;
        let a = refOf(t[k].v), b = a;
        if (t[k + 1] && t[k + 1].v === ":" && t[k + 2] && t[k + 2].k === "ref") { b = refOf(t[k + 2].v); k += 2; }
        for (let r = Math.min(a.r, b.r); r <= Math.max(a.r, b.r); r++) for (let c = Math.min(a.c, b.c); c <= Math.max(a.c, b.c); c++) tds[r] && tds[r][c] && tds[r][c].classList.add("atl-ref");
      }
    }
    // whether a click on a cell puts its reference into the formula being typed
    const pointing = () => editing && editing.input.value.startsWith("=") && /[=(;,+\-*/^&<>:]\s*$/.test(editing.input.value.slice(0, editing.input.selectionStart ?? editing.input.value.length));
    let pointed = null; // { start, end } of the reference put in, while the press lasts

    function move(dc, dr, widen) {
      cur = { c: Math.min(Math.max(cur.c + dc, 0), cols() - 1), r: Math.min(Math.max(cur.r + dr, 0), rows() - 1) };
      if (!widen) anchor = { ...cur };
      paint();
      reveal();
    }
    function editKeys(e) {
      if (e.isComposing) return;
      if (e.key === "Enter") { e.preventDefault(); stopEdit(true); move(0, e.shiftKey ? -1 : 1); }
      else if (e.key === "Tab") { e.preventDefault(); stopEdit(true); move(e.shiftKey ? -1 : 1, 0); }
      else if (e.key === "Escape") { e.preventDefault(); stopEdit(false); }
      else if (editing && editing.quick && e.key.startsWith("Arrow") && !pointing()) {
        e.preventDefault();
        stopEdit(true);
        move(e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0, e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0);
      }
      e.stopPropagation();
    }

    // ---- the pointer
    let pressing = false;
    table.addEventListener("mousedown", (e) => {
      const grip = e.target.closest("[data-grip]");
      if (grip) return resize(e, +grip.dataset.grip);
      const td = e.target.closest("td");
      const th = e.target.closest("th");
      if (td && pointing() && !(+td.dataset.c === editing.c && +td.dataset.r === editing.r)) {
        // a reference into the formula being typed
        e.preventDefault();
        const input = editing.input;
        const p = input.selectionStart ?? input.value.length;
        const ref = at(+td.dataset.c, +td.dataset.r);
        input.value = input.value.slice(0, p) + ref + input.value.slice(input.selectionEnd ?? p);
        pointed = { start: p, end: p + ref.length, c: +td.dataset.c, r: +td.dataset.r };
        input.setSelectionRange(pointed.end, pointed.end);
        bar.value = input.value;
        marks();
        return;
      }
      if (e.target.closest(".atl-sheet-edit")) return;
      stopEdit(true);
      if (td) {
        cur = { c: +td.dataset.c, r: +td.dataset.r };
        if (!e.shiftKey) anchor = { ...cur };
      } else if (th && th.dataset.c !== undefined) {
        anchor = { c: +th.dataset.c, r: 0 }; cur = { c: +th.dataset.c, r: rows() - 1 };
      } else if (th && th.dataset.r !== undefined) {
        anchor = { c: 0, r: +th.dataset.r }; cur = { c: cols() - 1, r: +th.dataset.r };
      } else return;
      e.preventDefault();
      pressing = true;
      root.focus({ preventScroll: true });
      paint();
    });
    table.addEventListener("mousemove", (e) => {
      if (!(e.buttons & 1)) { pressing = false; pointed = null; return; }
      const td = e.target.closest("td");
      if (!td) return;
      if (pointed && editing) {
        // a range into the formula
        const input = editing.input;
        const a = { c: pointed.c, r: pointed.r }, b = { c: +td.dataset.c, r: +td.dataset.r };
        const text = a.c === b.c && a.r === b.r ? at(a.c, a.r) : at(Math.min(a.c, b.c), Math.min(a.r, b.r)) + ":" + at(Math.max(a.c, b.c), Math.max(a.r, b.r));
        input.value = input.value.slice(0, pointed.start) + text + input.value.slice(pointed.end);
        pointed.end = pointed.start + text.length;
        input.setSelectionRange(pointed.end, pointed.end);
        bar.value = input.value;
        marks();
        return;
      }
      if (!pressing) return;
      const next = { c: +td.dataset.c, r: +td.dataset.r };
      if (next.c !== cur.c || next.r !== cur.r) { cur = next; paint(); }
    });
    addEventListener("mouseup", () => {
      pressing = false;
      if (pointed && editing) editing.input.focus();
      pointed = null;
    });
    table.addEventListener("dblclick", (e) => { const td = e.target.closest("td"); if (td && !editing) { cur = { c: +td.dataset.c, r: +td.dataset.r }; anchor = { ...cur }; paint(); startEdit(undefined, false); } });

    // a column's width, by its header's edge
    function resize(e, c) {
      e.preventDefault();
      e.stopPropagation();
      stopEdit(true);
      const x0 = e.clientX, w0 = widthOf(c);
      const col = table.querySelectorAll("col")[c + 1];
      let w = w0;
      const onMove = (m) => {
        w = Math.max(40, Math.round(w0 + m.clientX - x0));
        col.style.width = w + "px";
        table.style.width = 44 + Array.from({ length: cols() }, (_, i) => (i === c ? w : widthOf(i))).reduce((s, v) => s + v, 0) + "px";
      };
      const onUp = () => {
        removeEventListener("mousemove", onMove);
        removeEventListener("mouseup", onUp);
        if (w !== w0) change(() => { widths[colName(c)] = w; });
      };
      addEventListener("mousemove", onMove);
      addEventListener("mouseup", onUp);
    }

    // ---- the keyboard, on the sheet
    root.addEventListener("keydown", (e) => {
      if (editing || e.target === bar || e.isComposing) return;
      const ctrl = e.ctrlKey || e.metaKey;
      const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
      if (arrows[e.key]) {
        e.preventDefault();
        const [dc, dr] = arrows[e.key];
        if (ctrl) { cur = { c: dc < 0 ? 0 : dc > 0 ? cols() - 1 : cur.c, r: dr < 0 ? 0 : dr > 0 ? rows() - 1 : cur.r }; if (!e.shiftKey) anchor = { ...cur }; paint(); reveal(); }
        else move(dc, dr, e.shiftKey);
      } else if (e.key === "Tab") { e.preventDefault(); move(e.shiftKey ? -1 : 1, 0); }
      else if (e.key === "Enter" || e.key === "F2") { e.preventDefault(); startEdit(undefined, false); }
      else if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); clear(); }
      else if (ctrl && !e.altKey && (e.key === "z" || e.key === "Z")) { e.preventDefault(); e.shiftKey ? step(redo, undo) : step(undo, redo); }
      else if (ctrl && !e.altKey && (e.key === "y" || e.key === "Y")) { e.preventDefault(); step(redo, undo); }
      else if (ctrl && !e.altKey && (e.key === "a" || e.key === "A")) { e.preventDefault(); anchor = { c: 0, r: 0 }; cur = { c: cols() - 1, r: rows() - 1 }; paint(); }
      else if (!ctrl && !e.altKey && e.key.length === 1) { e.preventDefault(); anchor = { ...cur }; paint(); startEdit(e.key, true); }
    });
    const clear = () => { const b = box(); change(() => { for (let r = b.r1; r <= b.r2; r++) for (let c = b.c1; c <= b.c2; c++) cells[r][c] = ""; }); };

    // ---- the formula bar
    bar.addEventListener("focus", () => {
      if (editing) return;
      const td = tds[cur.r][cur.c];
      editing = { input: bar, c: cur.c, r: cur.r, quick: false, bar: true, td };
      td.classList.add("atl-cur");
    });
    bar.addEventListener("input", () => { if (editing && editing.bar) { tds[editing.r][editing.c].textContent = bar.value; marks(); } });
    bar.addEventListener("keydown", (e) => {
      if (!editing || !editing.bar) return;
      if (e.key === "Enter" || e.key === "Tab") { e.preventDefault(); const { c, r } = editing; editing = null; change(() => { cells[r][c] = typed(bar.value); }); root.focus({ preventScroll: true }); move(e.key === "Tab" ? 1 : 0, e.key === "Enter" ? 1 : 0); }
      else if (e.key === "Escape") { e.preventDefault(); editing = null; render(); root.focus({ preventScroll: true }); }
      e.stopPropagation();
    });
    bar.addEventListener("blur", () => {
      if (!editing || !editing.bar || pointed) return;
      const { c, r } = editing;
      editing = null;
      change(() => { cells[r][c] = typed(bar.value); });
      paint();
    });

    // ---- copy and paste, as tab-separated text
    let copied = null; // { text, c, r } of the last copy, so formulas pasted from it follow (relative references)
    const selectedText = () => {
      const b = box();
      const lines = [];
      for (let r = b.r1; r <= b.r2; r++) { const line = []; for (let c = b.c1; c <= b.c2; c++) { const x = raw(c, r); line.push(typeof x === "number" ? plain(x) : String(x)); } lines.push(line.join("\t")); }
      return lines.join("\n");
    };
    root.addEventListener("copy", (e) => { if (editing) return; e.preventDefault(); const text = selectedText(); const b = box(); copied = { text, c: b.c1, r: b.r1 }; e.clipboardData.setData("text/plain", text); });
    root.addEventListener("cut", (e) => { if (editing) return; e.preventDefault(); const text = selectedText(); copied = null; e.clipboardData.setData("text/plain", text); clear(); });
    root.addEventListener("paste", (e) => {
      if (editing) return;
      e.preventDefault();
      const text = (e.clipboardData.getData("text/plain") || "").replace(/\r/g, "").replace(/\n$/, "");
      if (!text) return;
      const lines = text.split("\n").map((l) => l.split("\t"));
      const from = copied && copied.text.replace(/\r/g, "") === text ? copied : null;
      const b = box();
      change(() => {
        lines.forEach((line, i) => line.forEach((v, j) => {
          const r = b.r1 + i, c = b.c1 + j;
          while (cells.length <= r) cells.push([]);
          while (cells[0].length <= c) cells.forEach((row) => row.push(""));
          let x = typed(v);
          if (from && typeof x === "string" && x.startsWith("=")) x = translate(x, b.c1 - from.c, b.r1 - from.r);
          cells[r][c] = x;
        }));
        square();
      });
      anchor = { c: b.c1, r: b.r1 };
      cur = { c: Math.min(b.c1 + Math.max(...lines.map((l) => l.length)) - 1, cols() - 1), r: Math.min(b.r1 + lines.length - 1, rows() - 1) };
      paint();
    });

    // ---- rows and columns
    const shiftAll = (axis, from, delta) => { for (const row of cells) row.forEach((x, c) => { if (typeof x === "string" && x.startsWith("=")) row[c] = shiftRefs(x, axis, from, delta); }); };
    const renameWidths = (from, delta) => {
      const next = {};
      for (const [name, w] of Object.entries(widths)) {
        const c = colIndex(name);
        if (delta < 0 && c >= from && c < from - delta) continue;
        next[colName(c >= from ? c + delta : c)] = w;
      }
      widths = next;
    };
    root.querySelector(".atl-sheet-tools").addEventListener("click", (e) => {
      const what = e.target.closest("button") && e.target.closest("button").dataset.do;
      if (!what) return;
      stopEdit(true);
      const b = box();
      if (what === "undo") step(undo, redo);
      else if (what === "redo") step(redo, undo);
      else if (what === "row") change(() => { shiftAll("r", b.r1, 1); cells.splice(b.r1, 0, Array(cols()).fill("")); });
      else if (what === "col") change(() => { shiftAll("c", b.c1, 1); renameWidths(b.c1, 1); cells.forEach((row) => row.splice(b.c1, 0, "")); });
      else if (what === "delrow" && rows() > b.r2 - b.r1 + 1) change(() => { const n = b.r2 - b.r1 + 1; cells.splice(b.r1, n); shiftAll("r", b.r1, -n); });
      else if (what === "delcol" && cols() > b.c2 - b.c1 + 1) change(() => { const n = b.c2 - b.c1 + 1; cells.forEach((row) => row.splice(b.c1, n)); shiftAll("c", b.c1, -n); renameWidths(b.c1, -n); });
      anchor = { ...cur };
      paint();
      root.focus({ preventScroll: true });
    });

    // Ctrl+S in Bodyshell: what is being typed goes back first
    addEventListener("bodyshell-commit", () => { if (editing && editing.bar) bar.blur(); else stopEdit(true); });

    render();
  }

  hosts.forEach(mount);
  // (for the tests of the app's runtime: the formula engine on its own)
  window.bodyshellSheet = { parseNumber, typed, tokenize, parse, shiftRefs, translate, colName, colIndex };
})();
