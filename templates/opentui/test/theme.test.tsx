// Appearance: the palette and its fallbacks, what is written to the terminal at each colour depth, the symbols,
// and what the terminal says it prefers.

import { afterEach, describe, expect, test } from 'bun:test';
import { RGBA } from '@opentui/core';
import { colorDepth, readEnvironment, RENDERER_ENVIRONMENT, systemTheme, takesUnicode, type ColorDepth } from '../src/terminal.ts';
import { heldColor, nearest256 } from '../src/theme/depth.ts';
import { ANSI16, BOLD, COLOR_NAMES, colorsFor, describeColor, INVERSE, makeTheme, PALETTES } from '../src/theme/palette.ts';
import { ASCII, fit, fitStart, UNICODE, wrapWords } from '../src/theme/symbols.ts';
import { cleanup, ENV, KEY, renderApp, Terminal, writingTo } from './helpers.tsx';

afterEach(cleanup);

const ESC = '\u001B';

/** The colour and style codes (SGR) a terminal was sent, each once: "1", "38;5;110", "48;2;28;31;37"… */
function styleCodes(written: string): string[] {
  const found = new Set<string>();
  for (const match of written.matchAll(new RegExp(`${ESC}\\[([0-9;]*)m`, 'g'))) found.add(match[1]!);
  return [...found].sort();
}

/** Those that set a colour: everything but the styles (bold 1, underline 4, reverse 7), their end (0) and the terminal's own colours (39, 49). */
const colourCodes = (codes: string[]): string[] => codes.filter((code) => !['0', '1', '4', '7', '39', '49'].includes(code));

/** The app on a terminal that keeps what it is sent, at a depth, after a few keys that show every kind of emphasis. */
async function written(depth: ColorDepth, environment: Record<string, string> = {}): Promise<{ codes: string[]; all: string }> {
  const terminal = new Terminal(80, 24);
  const app = await renderApp({ env: { ...ENV, depth, depthSource: 'default' }, initialPage: 'appearance', settings: { theme: 'dark' }, renderer: writingTo(terminal, environment) });
  // The first setting with the focus (a selected value), a notification, the help over it all.
  await app.press(KEY.tab, KEY.up, KEY.down, KEY.down, KEY.down, KEY.enter, '?');
  return { codes: styleCodes(terminal.written), all: terminal.written };
}

describe('the palette', () => {
  test('holds the nine colours of docs/tui-shell.md in light and dark, with their 256-colour fallbacks', () => {
    expect(PALETTES.light.colors).toEqual({
      background: '#f4f5f7', surface: '#ffffff', text: '#1f2329', 'text-muted': '#5b636e', accent: '#2f6a85',
      success: '#1d7350', warning: '#8a5a00', danger: '#b02e26', border: '#c9cdd4',
    });
    expect(PALETTES.dark.colors).toEqual({
      background: '#1c1f25', surface: '#252930', text: '#d5d7db', 'text-muted': '#9aa1ab', accent: '#79b4cf',
      success: '#5fc49a', warning: '#e2b552', danger: '#ee8077', border: '#3b4049',
    });
    expect(Object.values(PALETTES.light.ansi256)).toEqual([255, 231, 235, 241, 24, 23, 94, 124, 252]);
    expect(Object.values(PALETTES.dark.ansi256)).toEqual([234, 235, 188, 247, 110, 78, 179, 210, 238]);
  });

  test('keeps every text readable on what it stands on (WCAG 4.5:1)', () => {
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
        expect(contrast(PALETTES[mode].colors[text], PALETTES[mode].colors[on])).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  test('is given in truecolor, in 256 colours, in the 16 colours of the terminal, or without colour', () => {
    const named = (mode: 'light' | 'dark', depth: ColorDepth) => Object.fromEntries(COLOR_NAMES.map((name) => [name, describeColor(colorsFor(mode, depth)[name])]));
    expect(named('dark', 'truecolor').accent).toBe('#79b4cf');
    expect(named('light', 'truecolor')).toEqual(PALETTES.light.colors);
    expect(named('light', '256').accent).toBe('index 24');
    expect(named('dark', '256').background).toBe('index 234');
    const sixteen = {
      background: 'default', surface: 'default', text: 'default', 'text-muted': 'index 8', accent: 'index 6',
      success: 'index 2', warning: 'index 3', danger: 'index 1', border: 'index 8',
    };
    expect(named('light', '16')).toEqual(sixteen);
    expect(named('dark', '16')).toEqual(sixteen);
    expect(ANSI16.background).toBeUndefined();
    expect(Object.values(named('dark', 'none')).every((colour) => colour === 'default')).toBe(true);
  });

  test('shows the selected row as background on accent, or in reverse video in 16 colours and without colour', () => {
    const rich = makeTheme('dark', 'truecolor').selected;
    expect([describeColor(rich.fg!), describeColor(rich.bg!), rich.attributes]).toEqual(['#1c1f25', '#79b4cf', undefined]);
    for (const depth of ['16', 'none'] as const) {
      const plain = makeTheme('light', depth).selected;
      expect([describeColor(plain.fg!), describeColor(plain.bg!), plain.attributes]).toEqual(['default', 'default', INVERSE]);
    }
    expect(makeTheme('light', 'none').accent).toEqual({ attributes: BOLD });
  });
});

describe('what is written to the terminal', () => {
  test('in truecolor: the 24-bit values of the palette', async () => {
    const { codes } = await written('truecolor');
    expect(codes).toContain('38;2;121;180;207');
    expect(codes).toContain('48;2;28;31;37');
    expect(codes).toContain('48;2;37;41;48');
    expect(codes.filter((code) => /^[34]8;5;/.test(code))).toEqual([]);
  });

  test('in 256 colours: indexes only, those of the palette', async () => {
    const { codes } = await written('256');
    expect(codes).toContain('38;5;110');
    expect(codes).toContain('48;5;234');
    expect(codes).toContain('48;5;235');
    expect(colourCodes(codes).filter((code) => !/^[34]8;5;\d+$/.test(code))).toEqual([]);
  });

  test("in 16 colours: the terminal's 16 colours and its own text and background, the selection in reverse video", async () => {
    const { codes } = await written('16');
    expect(codes).toContain('38;5;6');
    expect(codes).toContain('38;5;8');
    expect(codes).toContain('7');
    expect(codes).toContain('39');
    expect(codes).toContain('49');
    // Nothing is painted behind the text, and no index goes beyond the sixteen.
    expect(colourCodes(codes).filter((code) => !/^38;5;(\d|1[0-5])$/.test(code))).toEqual([]);
  });

  test('without colour (NO_COLOR): no colour code at all; bold, underline and reverse video carry the emphasis', async () => {
    const { codes, all } = await written('none');
    expect(colourCodes(codes)).toEqual([]);
    expect(codes).toContain('1');
    expect(codes).toContain('7');
    // Nor a colour for the cursor (OSC 12) or the terminal's own colours (OSC 4, 10, 11).
    expect(all).not.toMatch(new RegExp(`${ESC}\\](4|10|11|12);[^?]`));
  });

  test('the same whatever TERM says: the renderer is told to write the colours as the palette gives them', async () => {
    expect(RENDERER_ENVIRONMENT).toEqual({ COLORTERM: 'truecolor' });
    for (const term of ['xterm', 'xterm-256color', 'linux']) {
      const { codes } = await written('16', { TERM: term });
      expect(colourCodes(codes).filter((code) => !/^38;5;(\d|1[0-5])$/.test(code))).toEqual([]);
    }
  });

  test('a colour outside the palette is held to the depth too', () => {
    const red = RGBA.fromHex('#ff0000');
    expect(heldColor(red, 'truecolor', false)).toBeNull();
    expect(describeColor(heldColor(red, '256', false)!)).toBe('index 196');
    expect(describeColor(heldColor(red, '16', false)!)).toBe('default');
    expect(describeColor(heldColor(RGBA.fromIndex(196), '16', true)!)).toBe('default');
    expect(heldColor(RGBA.fromIndex(6), '16', false)).toBeNull();
    expect(describeColor(heldColor(RGBA.fromIndex(6), 'none', false)!)).toBe('default');
    expect(heldColor(RGBA.defaultForeground(), 'none', false)).toBeNull();
    expect([nearest256(0, 0, 0), nearest256(255, 255, 255), nearest256(128, 128, 128), nearest256(121, 180, 207)]).toEqual([16, 231, 244, 110]);
  });
});

describe('the colour depth', () => {
  test('is none with NO_COLOR (any value), else truecolor from COLORTERM or WT_SESSION, 256 from TERM, else 16', () => {
    expect(colorDepth({ NO_COLOR: '', COLORTERM: 'truecolor' })).toEqual({ depth: 'none', source: 'NO_COLOR' });
    expect(colorDepth({ COLORTERM: 'truecolor' })).toEqual({ depth: 'truecolor', source: 'COLORTERM' });
    expect(colorDepth({ COLORTERM: '24bit', TERM: 'xterm' })).toEqual({ depth: 'truecolor', source: 'COLORTERM' });
    expect(colorDepth({ WT_SESSION: '5a1b', TERM: 'xterm-256color' })).toEqual({ depth: 'truecolor', source: 'WT_SESSION' });
    expect(colorDepth({ COLORTERM: 'truecolor', WT_SESSION: '5a1b' })).toEqual({ depth: 'truecolor', source: 'COLORTERM' });
    expect(colorDepth({ WT_SESSION: '' })).toEqual({ depth: '16', source: 'default' });
    expect(colorDepth({ TERM: 'xterm-256color' })).toEqual({ depth: '256', source: 'TERM' });
    expect(colorDepth({ TERM: 'xterm' })).toEqual({ depth: '16', source: 'default' });
    expect(colorDepth({})).toEqual({ depth: '16', source: 'default' });
  });

  test('is shown on the Appearance page and in its header', async () => {
    const app = await renderApp({ initialPage: 'appearance', env: { ...ENV, depth: '256', depthSource: 'TERM' } });
    expect(app.lines()[0]).toMatch(/dark · English · 256 colours$/);
    expect(app.frame()).toMatch(/Colours +256 colours \(from TERM\)/);
  });
});

describe('the symbols', () => {
  test('are Unicode by default and ASCII as docs/tui-shell.md lists them', () => {
    expect([UNICODE.pointer, UNICODE.radioOn, UNICODE.ellipsis]).toEqual(['▸', '(•)', '…']);
    expect([ASCII.pointer, ASCII.checked, ASCII.radioOn, ASCII.ellipsis, ASCII.box.topLeft, ASCII.box.horizontal, ASCII.box.vertical]).toEqual([
      '>', '[x]', '(*)', '...', '+', '-', '|',
    ]);
  });

  test('switch to ASCII from the Appearance page, at once', async () => {
    const app = await renderApp({ initialPage: 'appearance' });
    expect(app.frame()).toContain('┌─ Pages');
    await app.press(KEY.tab, KEY.down, KEY.down, KEY.right);
    expect(app.frame()).toContain('+- Pages -');
    expect(app.frame()).toContain('(*) ASCII');
    expect(app.saved.at(-1)?.symbols).toBe('ascii');
    expect(app.lines().filter((l) => !/^[\x20-\x7e]*$/.test(l))).toEqual([]);
  });

  test('are ASCII with BODYSHELL_ASCII=1 or a terminal without UTF-8, whatever the setting', async () => {
    expect(readEnvironment({ BODYSHELL_ASCII: '1' }, 'linux').asciiForced).toBe(true);
    expect(takesUnicode({ LANG: 'C' }, 'linux')).toBe(false);
    expect(takesUnicode({ LC_ALL: 'fr_FR.UTF-8', LANG: 'C' }, 'linux')).toBe(true);
    expect(takesUnicode({ LANG: 'en_US.utf8' }, 'darwin')).toBe(true);
    expect(takesUnicode({ LANG: 'C' }, 'win32')).toBe(true);
    const app = await renderApp({ initialPage: 'appearance', env: { ...ENV, asciiForced: true } });
    expect(app.frame()).toContain('+- Pages -');
    expect(app.frame()).toContain('ASCII for now: BODYSHELL_ASCII=1');
    // Every page and the help, in ASCII alone.
    for (const key of ['1', '2', '3', '4', '?']) {
      await app.press(KEY.escape, key);
      expect(app.lines().filter((l) => !/^[\x20-\x7e]*$/.test(l))).toEqual([]);
    }
  });

  test('cut texts with their own ellipsis', () => {
    expect(fit('Appearance', 6, '…')).toBe('Appea…');
    expect(fit('Appearance', 6, '...')).toBe('App...');
    expect(fitStart('/a/long/path/settings.toml', 12, '...')).toBe('...ings.toml');
    expect(fit('Home', 6, '…')).toBe('Home');
  });

  test('break a text into lines at its spaces only', () => {
    expect(wrapWords('settings.toml in your configuration folder', 23)).toEqual(['settings.toml in your', 'configuration folder']);
    expect(wrapWords('the libraries keep their own (THIRD_PARTY_NOTICES.md).', 30)).toEqual(['the libraries keep their own', '(THIRD_PARTY_NOTICES.md).']);
    // French punctuation keeps its space: no line starts with ";" or ends with "«".
    expect(wrapWords('fermer l’aide ; sinon revenir', 14)).toEqual(['fermer', 'l’aide ; sinon', 'revenir']);
    expect(wrapWords('voir « Renommer » ici', 12)).toEqual(['voir', '« Renommer »', 'ici']);
    expect(wrapWords('a verylongword b', 5)).toEqual(['a', 'veryl', 'ongwo', 'rd b']);
    expect(wrapWords('one\ntwo', 10)).toEqual(['one', 'two']);
  });
});

describe('the theme', () => {
  test('"System" follows the background COLORFGBG names, else dark', () => {
    expect(systemTheme({ COLORFGBG: '0;15' })).toBe('light');
    expect(systemTheme({ COLORFGBG: '15;default;0' })).toBe('dark');
    expect(systemTheme({ COLORFGBG: '0;7' })).toBe('light');
    expect(systemTheme({})).toBe('dark');
    expect(readEnvironment({ COLORFGBG: '0;15' }, 'linux').systemTheme).toBe('light');
  });

  test('"System" follows the terminal itself as soon as it says what its background is', async () => {
    const app = await renderApp();
    expect(app.lines()[0]).toMatch(/dark · English$/);
    // The terminal's answer to OpenTUI's question about its background colour (OSC 11): white, then black.
    await app.press(`${ESC}]11;rgb:ffff/ffff/ffff${ESC}\\`);
    expect(app.lines()[0]).toMatch(/light · English$/);
    await app.press(`${ESC}]11;rgb:0000/0000/0000${ESC}\\`);
    expect(app.lines()[0]).toMatch(/dark · English$/);
  });

  test('a theme chosen in the settings wins over the terminal', async () => {
    const app = await renderApp({ settings: { theme: 'dark' } });
    await app.press(`${ESC}]11;rgb:ffff/ffff/ffff${ESC}\\`);
    expect(app.lines()[0]).toMatch(/dark · English$/);
  });

  test('changes at once from the Appearance page and shows in the header', async () => {
    const app = await renderApp({ initialPage: 'appearance' });
    expect(app.lines()[0]).toContain('dark · English');
    await app.press(KEY.tab, KEY.right, KEY.right);
    expect(app.lines()[0]).toContain('light · English');
    expect(app.frame()).toContain('(•) Light');
    expect(app.saved.at(-1)?.theme).toBe('light');
  });

  test('is drawn with its colours: the dark theme on its background, the light one on its own', async () => {
    const colours = async (theme: 'dark' | 'light') => {
      const app = await renderApp({ env: { ...ENV, depth: 'truecolor', depthSource: 'COLORTERM' }, settings: { theme } });
      const title = app.spans().lines[3]!.spans.find((span) => span.text.includes('Welcome'))!;
      const current = app.spans().lines[3]!.spans.find((span) => span.text.includes('▸'))!;
      return [describeColor(title.fg), describeColor(title.bg), describeColor(current.fg), describeColor(current.bg)];
    };
    // The pane has the focus: the row under the cursor is background on accent.
    expect(await colours('dark')).toEqual(['#d5d7db', '#1c1f25', '#1c1f25', '#79b4cf']);
    expect(await colours('light')).toEqual(['#1f2329', '#f4f5f7', '#f4f5f7', '#2f6a85']);
  });

  test('"Restore the defaults" brings back the theme and the symbols, keeps the language, and says so', async () => {
    const app = await renderApp({ initialPage: 'appearance', settings: { theme: 'light', symbols: 'ascii', language: 'en' } });
    await app.press(KEY.tab, KEY.down, KEY.down, KEY.down, KEY.enter);
    expect(app.saved.at(-1)).toEqual({ theme: 'system', language: 'en', symbols: 'unicode', pane: true });
    expect(app.frame()).toContain('Theme and symbols are back to their defaults.');
  });
});
