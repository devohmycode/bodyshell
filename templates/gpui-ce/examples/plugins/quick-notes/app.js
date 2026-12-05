// Quick notes: kept in the plugin's storage; the person writes them, the agent adds them through the plugin's tools.
"use strict";
const WORDS = {
  en: { placeholder: "Write a note… (Ctrl+Enter keeps it)", search: "Search the notes", add: "Keep", copy: "Copy", copied: "Copied", remove: "Delete", empty: "No note yet. Write one above, or ask your agent to keep one here.", none: "No note matches.", count: (n) => (n === 1 ? "1 note" : n + " notes"), agent: "by the agent" },
  fr: { placeholder: "Écrivez une note… (Ctrl+Entrée la garde)", search: "Chercher dans les notes", add: "Garder", copy: "Copier", copied: "Copié", remove: "Supprimer", empty: "Aucune note pour l'instant. Écrivez-en une ci-dessus, ou demandez à votre agent d'en garder une ici.", none: "Aucune note ne correspond.", count: (n) => (n <= 1 ? n + " note" : n + " notes"), agent: "par l'agent" },
};
const MAX = 2000;
const $ = (id) => document.getElementById(id);
let lang = "en";
let notes = []; // [{ id, text, at, by }], newest first

const w = () => WORDS[lang] || WORDS.en;
const save = () => bodyshell.storage.set("notes", notes);
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

function when(at) {
  return new Date(at).toLocaleString(lang === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

function draw() {
  $("text").placeholder = w().placeholder;
  $("search").placeholder = w().search;
  $("add").textContent = w().add;
  $("count").textContent = w().count(notes.length);
  const query = $("search").value.trim().toLowerCase();
  const shown = notes.filter((n) => !query || n.text.toLowerCase().includes(query));
  const list = $("notes");
  list.replaceChildren();
  for (const n of shown) {
    const li = $("note").content.firstElementChild.cloneNode(true);
    li.querySelector(".body").textContent = n.text; // text, never HTML
    li.querySelector(".when").textContent = when(n.at);
    li.querySelector(".by").textContent = n.by === "agent" ? w().agent : "";
    const copy = li.querySelector(".copy");
    copy.textContent = w().copy;
    copy.onclick = async () => {
      await bodyshell.clipboard.writeText(n.text);
      copy.textContent = w().copied;
      setTimeout(() => (copy.textContent = w().copy), 1200);
    };
    const remove = li.querySelector(".remove");
    remove.textContent = w().remove;
    remove.onclick = () => removeNote(n.id);
    list.append(li);
  }
  $("empty").hidden = shown.length > 0;
  $("empty").textContent = notes.length ? w().none : w().empty;
}

async function addNote(text, by) {
  const clean = String(text || "").trim().slice(0, MAX);
  if (!clean) throw new Error("a note needs some text");
  const note = { id: newId(), text: clean, at: Date.now(), by };
  notes.unshift(note);
  await save();
  draw();
  return note;
}

async function removeNote(id) {
  const before = notes.length;
  notes = notes.filter((n) => n.id !== id);
  await save();
  draw();
  return notes.length < before;
}

$("form").onsubmit = async (e) => {
  e.preventDefault();
  if (!$("text").value.trim()) return;
  await addNote($("text").value, "person");
  $("text").value = "";
};
$("text").onkeydown = (e) => {
  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) $("form").requestSubmit();
};
$("search").oninput = draw;

bodyshell.onCommand((id) => {
  if (id === "new") $("text").focus();
});

bodyshell.onTool(async (name, args) => {
  if (name === "add_note") {
    const note = await addNote(args.text, "agent");
    return { added: note.id, notes: notes.length };
  }
  if (name === "list_notes") {
    const query = String(args.query || "").toLowerCase();
    return { notes: notes.filter((n) => !query || n.text.toLowerCase().includes(query)).map((n) => ({ id: n.id, text: n.text, at: new Date(n.at).toISOString(), by: n.by })) };
  }
  if (name === "delete_note") {
    if (!(await removeNote(String(args.id)))) throw new Error("no note " + args.id);
    return { deleted: args.id };
  }
  throw new Error("no tool " + name);
});

bodyshell.onContextChange((ctx) => {
  lang = ctx.locale === "fr" ? "fr" : "en";
  draw();
});

bodyshell.ready.then(async (ctx) => {
  lang = ctx.locale === "fr" ? "fr" : "en";
  const kept = await bodyshell.storage.get("notes");
  notes = Array.isArray(kept) ? kept : [];
  draw();
});
draw();
