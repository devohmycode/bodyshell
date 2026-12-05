// Pomodoro: a work timer kept by its deadline (the page may be hidden, its timers slowed).
"use strict";
const WORDS = {
  en: { work: "Work", break: "Break", start: "Start", pause: "Pause", resume: "Resume", reset: "Reset", focus: "Focus", rest: "Rest", paused: "Paused", ready: "Ready", today: (n) => n === 1 ? "1 pomodoro today" : n + " pomodoros today", hint: "Ctrl+Alt+P starts or pauses it from anywhere in the app.", doneWork: "Time for a break", doneWorkBody: "25 minutes of focus: well done.", doneBreak: "Back to work", doneBreakBody: "The break is over." },
  fr: { work: "Travail", break: "Pause", start: "Lancer", pause: "Pause", resume: "Reprendre", reset: "Remettre à zéro", focus: "Concentration", rest: "Repos", paused: "En pause", ready: "Prêt", today: (n) => n <= 1 ? n + " pomodoro aujourd'hui" : n + " pomodoros aujourd'hui", hint: "Ctrl+Alt+P le lance ou le met en pause depuis toute l'app.", doneWork: "C'est l'heure de la pause", doneWorkBody: "25 minutes de concentration : bravo.", doneBreak: "On reprend", doneBreakBody: "La pause est finie." },
};
const MINUTES = { work: 25, break: 5 };
const $ = (id) => document.getElementById(id);
const CIRCLE = 2 * Math.PI * 88;
let lang = "en";
let mode = "work";
let length = MINUTES.work * 60; // seconds of the period
let deadline = null; // when it ends (ms), while it runs
let left = length; // seconds left, while paused
let done = { day: "", count: 0 };

const w = () => WORDS[lang] || WORDS.en;
const today = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD, local
const secondsLeft = () => (deadline ? Math.max(0, Math.round((deadline - Date.now()) / 1000)) : left);
const clock = (s) => String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");

function draw() {
  const s = secondsLeft();
  $("time").textContent = clock(s);
  $("arc").style.strokeDashoffset = String(CIRCLE * (1 - s / length));
  $("phase").textContent = deadline ? (mode === "work" ? w().focus : w().rest) : s === length ? w().ready : w().paused;
  $("toggle").textContent = deadline ? w().pause : s === length ? w().start : w().resume;
  $("reset").textContent = w().reset;
  $("mode-work").textContent = w().work;
  $("mode-break").textContent = w().break;
  $("mode-work").classList.toggle("on", mode === "work");
  $("mode-break").classList.toggle("on", mode === "break");
  document.body.classList.toggle("break", mode === "break");
  $("today").textContent = w().today(done.day === today() ? done.count : 0);
  $("hint").textContent = w().hint;
}

function setMode(m, minutes) {
  mode = m;
  length = (minutes || MINUTES[m]) * 60;
  left = length;
  deadline = null;
  draw();
}

function start() {
  if (!deadline) deadline = Date.now() + secondsLeft() * 1000;
  draw();
}

function pause() {
  left = secondsLeft();
  deadline = null;
  draw();
}

async function finish() {
  const wasWork = mode === "work";
  deadline = null;
  if (wasWork) {
    done = { day: today(), count: (done.day === today() ? done.count : 0) + 1 };
    await bodyshell.storage.set("done", done);
  }
  bodyshell.notify(wasWork ? w().doneWork : w().doneBreak, wasWork ? w().doneWorkBody : w().doneBreakBody);
  setMode(wasWork ? "break" : "work");
}

setInterval(() => {
  if (deadline && secondsLeft() === 0) finish();
  draw();
}, 500);

$("toggle").onclick = () => (deadline ? pause() : start());
$("reset").onclick = () => setMode(mode);
for (const b of document.querySelectorAll(".mode")) b.onclick = () => setMode(b.dataset.mode);

bodyshell.onCommand((id) => {
  if (id === "toggle") deadline ? pause() : start();
});

bodyshell.onTool(async (name, args) => {
  if (name === "status") {
    return { running: Boolean(deadline), period: mode, secondsLeft: secondsLeft(), doneToday: done.day === today() ? done.count : 0 };
  }
  if (name === "start") {
    const minutes = Number.isInteger(args.minutes) && args.minutes >= 1 && args.minutes <= 90 ? args.minutes : MINUTES.work;
    setMode("work", minutes);
    start();
    return { started: true, minutes };
  }
  throw new Error("no tool " + name);
});

bodyshell.onContextChange((ctx) => {
  lang = ctx.locale === "fr" ? "fr" : "en";
  draw();
});

bodyshell.ready.then(async (ctx) => {
  lang = ctx.locale === "fr" ? "fr" : "en";
  done = (await bodyshell.storage.get("done")) || done;
  draw();
});
draw();
