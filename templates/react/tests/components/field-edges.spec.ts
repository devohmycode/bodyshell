// The edge of a field in every theme: read from the palettes, without a page.
import { readFile } from "node:fs/promises";

import { expect, test } from "@playwright/test";

import { BUNDLED_THEMES } from "../../src/theme/bundledThemes.ts";
import { contrastRatio, flatten, parseHex, parseOklch, toHex } from "../../src/theme/color.ts";
import {
  BUILTIN_PALETTES,
  derivePalette,
  MIN_EDGE_CONTRAST,
  paletteOf,
  THEME_APPEARANCES,
} from "../../src/theme/palette.ts";

const SURFACES = ["background", "card", "popover", "muted", "sidebar"] as const;

// What a field is drawn with, then the marks of the list and of the questionnaire.
const INKS = [
  { role: "input", opacity: 1 },
  { role: "mutedForeground", opacity: 0.8 },
] as const;

test("the edge of a field is seen on every surface, in every theme", () => {
  const palettes = [
    ...THEME_APPEARANCES.map((appearance) => ({
      name: `built-in ${appearance}`,
      palette: BUILTIN_PALETTES[appearance],
    })),
    ...BUNDLED_THEMES.flatMap((theme) =>
      THEME_APPEARANCES.map((appearance) => ({
        name: `${theme.id} ${appearance}`,
        palette: paletteOf(theme, appearance),
      })),
    ),
    { name: "derived light", palette: derivePalette("light", "#fdf6e3", "#268bd2") },
    { name: "derived dark", palette: derivePalette("dark", "#282a36", "#bd93f9") },
  ].flatMap(({ name, palette }) => (palette === undefined ? [] : [{ name, palette }]));

  const faint = palettes.flatMap(({ name, palette }) => {
    const page = parseHex(palette.background)!;
    return SURFACES.flatMap((surface) =>
      INKS.flatMap(({ role, opacity }) => {
        const on = flatten(parseHex(palette[surface])!, page);
        const ink = parseHex(palette[role])!;
        // The edge lies over the fill of the field: what the field stands on, or the page's background.
        const contrasts = [on, page].map((fill) => contrastRatio(flatten({ ...ink, a: ink.a * opacity }, fill), on));
        const least = Math.min(...contrasts);
        return least < MIN_EDGE_CONTRAST ? [`${name}: ${role} on ${surface}, ${least.toFixed(2)}`] : [];
      }),
    );
  });

  expect(palettes.length).toBeGreaterThan(30);
  expect(faint).toEqual([]);
});

test("the built-in palettes give the edge of a field as the stylesheet does", async () => {
  const css = await readFile(new URL("../../src/index.css", import.meta.url), "utf8");
  const written = [...css.matchAll(/^ {2}--input: (.+);$/gm)].map((found) => toHex(parseOklch(found[1]!)!));
  expect(written).toEqual([BUILTIN_PALETTES.light.input, BUILTIN_PALETTES.dark.input]);
});
