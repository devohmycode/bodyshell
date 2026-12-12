// The app set up as the base item's docs say: the theme, the symbols and the texts given to the components through
// UiContext, inside OpenTUI's React renderer, around a screen of every component.

import { createCliRenderer } from '@opentui/core';
import { createRoot } from '@opentui/react';
import { translator } from './i18n/index.ts';
import { Showcase } from './showcase.tsx';
import { makeTheme } from './theme/palette.ts';
import { ASCII, UNICODE } from './theme/symbols.ts';
import { UiContext, type Ui } from './ui.tsx';

const env = process.env;
const depth = env['NO_COLOR'] !== undefined ? 'none' : env['COLORTERM'] === 'truecolor' ? 'truecolor' : (env['TERM'] ?? '').includes('256') ? '256' : '16';
const language = (env['LANG'] ?? '').startsWith('fr') ? 'fr' : 'en';
const ui: Ui = { theme: makeTheme('dark', depth), sym: env['NATIVE_APP_ASCII'] === '1' ? ASCII : UNICODE, t: translator(language), language };

const renderer = await createCliRenderer({ exitOnCtrlC: true });
createRoot(renderer).render(
  <UiContext.Provider value={ui}>
    <Showcase focus="list" />
  </UiContext.Provider>,
);
