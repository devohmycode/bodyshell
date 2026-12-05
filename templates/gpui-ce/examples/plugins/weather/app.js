// Weather: Open-Meteo's geocoding and forecast (the only hosts its permissions name), kept for the city chosen.
"use strict";
const WORDS = {
  en: { placeholder: "A city: Paris, Montréal, Tokyo…", go: "Show", loading: "Asking Open-Meteo…", notFound: (c) => `No city named “${c}” was found.`, failed: (e) => `Open-Meteo did not answer (${e}).`, pick: "Type a city to see its weather.", wind: "Wind", humidity: "Humidity", credit: "Weather data by Open-Meteo.com (CC BY 4.0)." },
  fr: { placeholder: "Une ville : Paris, Montréal, Tokyo…", go: "Afficher", loading: "Demande à Open-Meteo…", notFound: (c) => `Aucune ville nommée « ${c} » n'a été trouvée.`, failed: (e) => `Open-Meteo n'a pas répondu (${e}).`, pick: "Tapez une ville pour voir sa météo.", wind: "Vent", humidity: "Humidité", credit: "Données météo d'Open-Meteo.com (CC BY 4.0)." },
};
const $ = (id) => document.getElementById(id);
let lang = "en";
let place = null; // { name, country, latitude, longitude }
let last = null; // the last forecast

const w = () => WORDS[lang] || WORDS.en;

async function getJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error("HTTP " + res.status);
  return res.json();
}

async function findCity(name) {
  const url = "https://geocoding-api.open-meteo.com/v1/search?count=1&format=json&language=" + lang + "&name=" + encodeURIComponent(name);
  const found = (await getJson(url)).results;
  if (!found || !found.length) return null;
  const r = found[0];
  return { name: r.name, country: r.country || "", latitude: r.latitude, longitude: r.longitude };
}

async function forecastFor(p) {
  const url =
    "https://api.open-meteo.com/v1/forecast?timezone=auto&forecast_days=7" +
    "&latitude=" + p.latitude + "&longitude=" + p.longitude +
    "&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m" +
    "&daily=weather_code,temperature_2m_max,temperature_2m_min";
  const f = await getJson(url);
  return {
    place: p,
    now: { temperature: f.current.temperature_2m, humidity: f.current.relative_humidity_2m, wind: f.current.wind_speed_10m, code: f.current.weather_code },
    days: f.daily.time.map((day, i) => ({ day, code: f.daily.weather_code[i], max: f.daily.temperature_2m_max[i], min: f.daily.temperature_2m_min[i] })),
  };
}

function setStatus(text, error) {
  $("status").textContent = text || "";
  $("status").classList.toggle("error", Boolean(error));
}

function draw() {
  $("city").placeholder = w().placeholder;
  $("go").textContent = w().go;
  $("credit").textContent = w().credit;
  if (!last) {
    $("now").hidden = true;
    $("days").replaceChildren();
    return;
  }
  const sky = weatherOf(last.now.code);
  $("now").hidden = false;
  $("now-icon").innerHTML = sky.svg; // our own SVG, never data from the network
  $("place").textContent = last.place.name + (last.place.country ? ", " + last.place.country : "");
  $("temp").textContent = Math.round(last.now.temperature);
  $("sky").textContent = sky[lang];
  $("details").textContent = `${w().wind} ${Math.round(last.now.wind)} km/h · ${w().humidity} ${last.now.humidity} %`;
  const days = $("days");
  days.replaceChildren();
  for (const d of last.days) {
    const li = document.createElement("li");
    li.className = "day";
    const name = document.createElement("div");
    name.className = "name";
    name.textContent = new Date(d.day + "T12:00:00").toLocaleDateString(lang === "fr" ? "fr-FR" : "en-GB", { weekday: "short" });
    const pic = document.createElement("div");
    pic.innerHTML = weatherOf(d.code).svg;
    const temps = document.createElement("div");
    const hi = document.createElement("span");
    hi.className = "hi";
    hi.textContent = Math.round(d.max) + "°";
    const lo = document.createElement("span");
    lo.className = "lo";
    lo.textContent = Math.round(d.min) + "°";
    temps.append(hi, lo);
    li.append(name, pic, temps);
    days.append(li);
  }
}

async function show(city) {
  setStatus(w().loading);
  try {
    const p = await findCity(city);
    if (!p) {
      setStatus(w().notFound(city), true);
      return null;
    }
    last = await forecastFor(p);
    place = p;
    await bodyshell.storage.set("place", place);
    setStatus("");
    draw();
    return last;
  } catch (e) {
    setStatus(w().failed(e.message), true);
    throw e;
  }
}

$("form").onsubmit = (e) => {
  e.preventDefault();
  const city = $("city").value.trim();
  if (city) show(city).catch((err) => console.warn("forecast failed:", err.message));
};

bodyshell.onTool(async (name, args) => {
  if (name !== "forecast") throw new Error("no tool " + name);
  const city = String(args.city || "").trim();
  let f;
  if (city) f = await show(city);
  else if (place) f = last && last.place === place ? last : await forecastFor(place);
  else throw new Error("no city given, and the person has not chosen one yet");
  if (!f) throw new Error("no city named " + city);
  return { city: f.place.name, country: f.place.country, now: { ...f.now, sky: weatherOf(f.now.code).en, temperatureUnit: "°C", windUnit: "km/h" }, days: f.days.map((d) => ({ ...d, sky: weatherOf(d.code).en })) };
});

bodyshell.onContextChange((ctx) => {
  lang = ctx.locale === "fr" ? "fr" : "en";
  draw();
});

bodyshell.ready.then(async (ctx) => {
  lang = ctx.locale === "fr" ? "fr" : "en";
  draw();
  place = await bodyshell.storage.get("place");
  if (place) {
    $("city").value = place.name;
    forecastFor(place)
      .then((f) => {
        last = f;
        draw();
      })
      .catch((e) => setStatus(w().failed(e.message), true));
  } else setStatus(w().pick);
});
draw();
