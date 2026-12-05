// The weather's pictures, drawn as SVG (a plugin has no image files), by WMO weather code.
"use strict";
const SUN = '<circle cx="32" cy="32" r="11" fill="#f5b301"/><g stroke="#f5b301" stroke-width="3.5" stroke-linecap="round"><path d="M32 8v6M32 50v6M8 32h6M50 32h6M15 15l4.2 4.2M44.8 44.8 49 49M15 49l4.2-4.2M44.8 19.2 49 15"/></g>';
const CLOUD = (y = 0, fill = "#9aa7b4") => `<path transform="translate(0 ${y})" fill="${fill}" d="M20 46h26a10 10 0 0 0 0-20 14 14 0 0 0-26.6 3.5A8.5 8.5 0 0 0 20 46z"/>`;
const SMALL_SUN = '<g transform="translate(-8 -8) scale(.75)">' + SUN + "</g>";
const DROPS = '<g stroke="#3b82f6" stroke-width="3" stroke-linecap="round"><path d="M24 50l-3 7M34 50l-3 7M44 50l-3 7"/></g>';
const FLAKES = '<g fill="#7dd3fc"><circle cx="23" cy="54" r="2.6"/><circle cx="33" cy="58" r="2.6"/><circle cx="43" cy="54" r="2.6"/></g>';
const BOLT = '<path fill="#f59e0b" d="M34 44l-8 12h6l-3 8 10-13h-6l3-7z"/>';
const FOG = '<g stroke="#9aa7b4" stroke-width="3.5" stroke-linecap="round"><path d="M12 28h40M8 38h44M14 48h36"/></g>';
const svg = (inner) => `<svg viewBox="0 0 64 64" aria-hidden="true">${inner}</svg>`;

/** The picture and the words (in English and French) for a WMO code. */
function weatherOf(code) {
  if (code === 0) return { svg: svg(SUN), en: "Clear sky", fr: "Ciel dégagé" };
  if (code <= 2) return { svg: svg(SMALL_SUN + CLOUD(4)), en: "Partly cloudy", fr: "Partiellement nuageux" };
  if (code === 3) return { svg: svg(CLOUD(2)), en: "Overcast", fr: "Couvert" };
  if (code <= 48) return { svg: svg(FOG), en: "Fog", fr: "Brouillard" };
  if (code <= 57) return { svg: svg(CLOUD(-4) + DROPS), en: "Drizzle", fr: "Bruine" };
  if (code <= 67) return { svg: svg(CLOUD(-4, "#7f8c99") + DROPS), en: "Rain", fr: "Pluie" };
  if (code <= 77) return { svg: svg(CLOUD(-4) + FLAKES), en: "Snow", fr: "Neige" };
  if (code <= 82) return { svg: svg(SMALL_SUN + CLOUD(-2) + DROPS), en: "Showers", fr: "Averses" };
  if (code <= 86) return { svg: svg(CLOUD(-4) + FLAKES), en: "Snow showers", fr: "Averses de neige" };
  return { svg: svg(CLOUD(-6, "#6b7785") + BOLT), en: "Thunderstorm", fr: "Orage" };
}
