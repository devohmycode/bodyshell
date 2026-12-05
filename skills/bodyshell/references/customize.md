# Customizing

## Colours

Every project carries the contract of its colours in `docs/tokens.md` (and the same in `tokens.json`).

1. Find the colour in its **Common names** table (`accent`, `background`, `surface`, `text`, `text-muted`,
   `success`, `warning`, `danger`, `border`): it gives the token of this template (for React, `accent` is
   `--primary`).
2. Its **Tokens** table names the file that sets it (for React, `src/index.css`) and its light and dark values.
   Find the token in that file by its name, never by a line number: each is set once for light and once for dark.
3. Change both values, in the file's own notation (OKLCH, hex, HSL). Look at the text that stands on it, given by the
   **Readable pairs** table (for an accent, its foreground, such as `--primary-foreground`): a light colour takes a
   dark text and a dark colour a light one, so a lighter accent in dark often needs a dark foreground there.
4. Search the file for the old value: other tokens may repeat it (in React, `--ring`, the focus ring, repeats the
   accent), and they change with it.
5. Run `npx create-bodyshell verify --json`: it reads the theme again and checks every readable pair. A text below
   3:1 on what it stands on fails; below 4.5:1 it is reported, and 4.5:1 is the aim. Adjust the lightness until it
   passes. `tokens.json` and `docs/tokens.md` keep describing the template's colours as they were at creation.

Never write a colour as a literal in a component: use the token, as the template does.

## Texts and languages

Every text exists in English and in French. The project's `AGENTS.md` says where the texts are (for React and
Vue, `src/i18n/en.ts` and `fr.ts`). Add or change a text in both; `verify` checks that both languages have the same
texts (by the compiler, a script or a test, depending on the template).

## Appearance settings and the app's name

The appearance settings (mode, accent, materials) and their defaults are described in the project's README, under
"Appearance settings" where the template has them. The app's name and identifier are given at creation (`--name`,
`--id`); to change them later, follow the README's "Renaming the app".
