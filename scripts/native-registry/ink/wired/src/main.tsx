// The app set up as the base item's docs say: the theme, the symbols and the texts given to the components through
// UiContext, around a screen of every component.

import { render } from 'ink';
import { translator } from './i18n/index.js';
import { Showcase } from './showcase.js';
import { makeTheme } from './theme/palette.js';
import { ASCII, UNICODE } from './theme/symbols.js';
import { UiContext, type Ui } from './ui.js';

const env = process.env;
const depth = env['NO_COLOR'] !== undefined ? 'none' : env['COLORTERM'] === 'truecolor' ? 'truecolor' : (env['TERM'] ?? '').includes('256') ? '256' : '16';
const language = (env['LANG'] ?? '').startsWith('fr') ? 'fr' : 'en';
const ui: Ui = { theme: makeTheme('dark', depth), sym: env['NATIVE_APP_ASCII'] === '1' ? ASCII : UNICODE, t: translator(language), language };

render(
  <UiContext.Provider value={ui}>
    <Showcase focus="list" />
  </UiContext.Provider>,
);
