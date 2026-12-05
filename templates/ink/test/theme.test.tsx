// Appearance: the palette and its fallbacks, the colour depth, the symbols, and what the terminal says it prefers.

import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { cleanup } from 'ink-testing-library';
import { ANSI16, COLOR_NAMES, colorsFor, makeTheme, PALETTES } from '../src/theme/palette.js';
import { ASCII, fit, fitStart, UNICODE } from '../src/theme/symbols.js';
import { colorDepth, forceColorLevel, readEnvironment, systemTheme, takesUnicode } from '../src/terminal.js';
import { ENV, KEY, lines, press, renderApp } from './helpers.js';

afterEach(cleanup);

describe('the palette', () => {
  it('holds the nine colours of docs/tui-shell.md in light and dark, with their 256-colour fallbacks', () => {
    assert.deepEqual(PALETTES.light.colors, {
      background: '#f4f5f7', surface: '#ffffff', text: '#1f2329', 'text-muted': '#5b636e', accent: '#2f6a85',
      success: '#1d7350', warning: '#8a5a00', danger: '#b02e26', border: '#c9cdd4',
    });
    assert.deepEqual(PALETTES.dark.colors, {
      background: '#1c1f25', surface: '#252930', text: '#d5d7db', 'text-muted': '#9aa1ab', accent: '#79b4cf',
      success: '#5fc49a', warning: '#e2b552', danger: '#ee8077', border: '#3b4049',
    });
    assert.deepEqual(Object.values(PALETTES.light.ansi256), [255, 231, 235, 241, 24, 23, 94, 124, 252]);
    assert.deepEqual(Object.values(PALETTES.dark.ansi256), [234, 235, 188, 247, 110, 78, 179, 210, 238]);
  });

  it('keeps every text readable on what it stands on (WCAG 4.5:1)', () => {
    const luminance = (hex: string) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
    };
    const contrast = (a: string, b: string) => {
      const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
      return (hi! + 0.05) / (lo! + 0.05);
    };
    const pairs = [
      ['text', 'background'], ['text', 'surface'], ['text-muted', 'background'], ['text-muted', 'surface'], ['accent', 'background'],
      ['accent', 'surface'], ['success', 'background'], ['warning', 'background'], ['danger', 'background'], ['background', 'accent'],
    ] as const;
    for (const mode of ['light', 'dark'] as const) {
      for (const [text, on] of pairs) {
        const ratio = contrast(PALETTES[mode].colors[text], PALETTES[mode].colors[on]);
        assert.ok(ratio >= 4.5, `${text} on ${on} (${mode}): ${ratio.toFixed(2)}:1`);
      }
    }
  });

  it('is drawn in truecolor, in 256 colours, in the 16 colours of the terminal, or without colour', () => {
    assert.equal(colorsFor('dark', 'truecolor').accent, '#79b4cf');
    assert.equal(colorsFor('light', '256').accent, 'ansi256(24)');
    assert.deepEqual(colorsFor('light', '16'), ANSI16);
    assert.deepEqual(colorsFor('dark', '16'), ANSI16);
    assert.equal(ANSI16.background, undefined, "16 colours keep the terminal's own background and text");
    assert.equal(ANSI16.accent, 'cyan');
    assert.ok(COLOR_NAMES.every((name) => colorsFor('dark', 'none')[name] === undefined));
  });

  it('shows the selected row as background on accent, or in reverse video in 16 colours and without colour', () => {
    assert.deepEqual(makeTheme('dark', 'truecolor').selected, { color: '#1c1f25', backgroundColor: '#79b4cf' });
    assert.deepEqual(makeTheme('light', '16').selected, { inverse: true });
    assert.deepEqual(makeTheme('light', 'none').selected, { inverse: true });
    assert.deepEqual(makeTheme('light', 'none').accent, { bold: true }, 'without colour, emphasis is bold');
  });
});

describe('the colour depth', () => {
  it('is none with NO_COLOR (any value), else truecolor from COLORTERM or WT_SESSION, 256 from TERM, else 16', () => {
    assert.deepEqual(colorDepth({ NO_COLOR: '', COLORTERM: 'truecolor' }), { depth: 'none', source: 'NO_COLOR' });
    assert.deepEqual(colorDepth({ COLORTERM: 'truecolor' }), { depth: 'truecolor', source: 'COLORTERM' });
    assert.deepEqual(colorDepth({ COLORTERM: '24bit', TERM: 'xterm' }), { depth: 'truecolor', source: 'COLORTERM' });
    assert.deepEqual(colorDepth({ WT_SESSION: '5a1b', TERM: 'xterm-256color' }), { depth: 'truecolor', source: 'WT_SESSION' });
    assert.deepEqual(colorDepth({ COLORTERM: 'truecolor', WT_SESSION: '5a1b' }), { depth: 'truecolor', source: 'COLORTERM' });
    assert.deepEqual(colorDepth({ WT_SESSION: '' }), { depth: '16', source: 'default' });
    assert.deepEqual(colorDepth({ TERM: 'xterm-256color' }), { depth: '256', source: 'TERM' });
    assert.deepEqual(colorDepth({ TERM: 'xterm' }), { depth: '16', source: 'default' });
    assert.deepEqual(colorDepth({}), { depth: '16', source: 'default' });
  });

  it("sets Ink's colours at the same level", () => {
    assert.deepEqual((['none', '16', '256', 'truecolor'] as const).map(forceColorLevel), ['0', '1', '2', '3']);
  });

  it('is shown on the Appearance page and in its header', () => {
    const { frame } = renderApp({ initialPage: 'appearance', env: { ...ENV, depth: '256', depthSource: 'TERM' } });
    assert.match(lines(frame())[0]!, /dark · English · 256 colours$/);
    assert.match(frame(), /Colours +256 colours \(from TERM\)/);
  });
});

describe('the symbols', () => {
  it('are Unicode by default and ASCII as docs/tui-shell.md lists them', () => {
    assert.deepEqual([UNICODE.pointer, UNICODE.radioOn, UNICODE.ellipsis], ['▸', '(•)', '…']);
    assert.deepEqual([ASCII.pointer, ASCII.checked, ASCII.radioOn, ASCII.ellipsis, ASCII.box.topLeft, ASCII.box.horizontal, ASCII.box.vertical], [
      '>', '[x]', '(*)', '...', '+', '-', '|',
    ]);
  });

  it('switch to ASCII from the Appearance page, at once', async () => {
    const { frame, stdin, saved } = renderApp({ initialPage: 'appearance' });
    assert.match(frame(), /┌─ Pages/);
    await press(stdin, KEY.tab, KEY.down, KEY.down, KEY.right);
    assert.match(frame(), /\+- Pages -/);
    assert.match(frame(), /\(\*\) ASCII/);
    assert.equal(saved.at(-1)?.symbols, 'ascii');
    assert.ok(lines(frame()).every((l) => /^[\x20-\x7e]*$/.test(l)), 'only ASCII is drawn');
  });

  it('are ASCII with BODYSHELL_ASCII=1 or a terminal without UTF-8, whatever the setting', () => {
    assert.equal(readEnvironment({ BODYSHELL_ASCII: '1' }, 'linux').asciiForced, true);
    assert.equal(takesUnicode({ LANG: 'C' }, 'linux'), false);
    assert.equal(takesUnicode({ LC_ALL: 'fr_FR.UTF-8', LANG: 'C' }, 'linux'), true);
    assert.equal(takesUnicode({ LANG: 'en_US.utf8' }, 'darwin'), true);
    assert.equal(takesUnicode({ LANG: 'C' }, 'win32'), true);
    const { frame } = renderApp({ initialPage: 'appearance', env: { ...ENV, asciiForced: true } });
    assert.match(frame(), /\+- Pages -/);
    assert.match(frame(), /ASCII for now: BODYSHELL_ASCII=1/);
  });

  it('cut texts with their own ellipsis', () => {
    assert.equal(fit('Appearance', 6, '…'), 'Appea…');
    assert.equal(fit('Appearance', 6, '...'), 'App...');
    assert.equal(fitStart('/a/long/path/settings.toml', 12, '...'), '...ings.toml');
    assert.equal(fit('Home', 6, '…'), 'Home');
  });
});

describe('the theme', () => {
  it('"System" follows the background COLORFGBG names, else dark', () => {
    assert.equal(systemTheme({ COLORFGBG: '0;15' }), 'light');
    assert.equal(systemTheme({ COLORFGBG: '15;default;0' }), 'dark');
    assert.equal(systemTheme({ COLORFGBG: '0;7' }), 'light');
    assert.equal(systemTheme({}), 'dark');
  });

  it('changes at once from the Appearance page and shows in the header', async () => {
    const { frame, stdin, saved } = renderApp({ initialPage: 'appearance' });
    assert.match(lines(frame())[0]!, /dark · English/);
    await press(stdin, KEY.tab, KEY.right, KEY.right);
    assert.match(lines(frame())[0]!, /light · English/);
    assert.match(frame(), /\(•\) Light/);
    assert.equal(saved.at(-1)?.theme, 'light');
  });

  it('"Restore the defaults" brings back the theme and the symbols, keeps the language, and says so', async () => {
    const { frame, stdin, saved } = renderApp({ initialPage: 'appearance', settings: { theme: 'light', symbols: 'ascii', language: 'en' } });
    await press(stdin, KEY.tab, KEY.down, KEY.down, KEY.down, KEY.enter);
    assert.deepEqual(saved.at(-1), { theme: 'system', language: 'en', symbols: 'unicode', pane: true });
    assert.match(frame(), /Theme and symbols are back to their defaults\./);
  });
});
