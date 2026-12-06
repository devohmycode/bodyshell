// What the tests share: key sequences as a terminal sends them, a fixed environment, and the app rendered at a size
// with ink-testing-library (or, wider than its 100 columns, with renderAt).

import { EventEmitter } from 'node:events';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { ReactElement, ReactNode } from 'react';
import { render as inkRender } from 'ink';
import { render } from 'ink-testing-library';
import { translator } from '../src/i18n/index.js';
import { DEFAULTS, type Settings } from '../src/settings.js';
import { App, type AppProps } from '../src/shell/app.js';
import type { Environment } from '../src/terminal.js';
import { makeTheme } from '../src/theme/palette.js';
import { ASCII, UNICODE } from '../src/theme/symbols.js';
import { UiContext, type Ui } from '../src/ui.js';

export const KEY = {
  up: '\u001B[A',
  down: '\u001B[B',
  right: '\u001B[C',
  left: '\u001B[D',
  home: '\u001B[H',
  end: '\u001B[F',
  pageUp: '\u001B[5~',
  pageDown: '\u001B[6~',
  tab: '\t',
  shiftTab: '\u001B[Z',
  enter: '\r',
  escape: '\u001B',
  space: ' ',
  backspace: '\u007F',
  ctrlB: '\u0002',
} as const;

/** The project's folder: the tests run from dist/test-build/test. */
export const ROOT = fileURLToPath(new URL('../../../', import.meta.url));

/** No colour, Unicode, dark, English: what the expected frames are written for. */
export const ENV: Environment = { depth: 'none', depthSource: 'NO_COLOR', unicode: true, asciiForced: false, systemTheme: 'dark', systemLanguage: 'en' };

export const wait = (ms = 25): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Waits until `ready` holds, looking every 5 ms for `ms` at most: a busy machine draws late. It never throws, so the
 * assertion that follows says what is wrong when the time runs out.
 */
export async function until(ready: () => boolean, ms = 5000): Promise<void> {
  const end = Date.now() + ms;
  while (!ready() && Date.now() < end) await wait(5);
}

/** Colour and style codes taken away. */
export const strip = (text: string | undefined): string => (text ?? '').replace(/\u001B\[[\d;?]*[A-Za-z]/g, '');

interface Stdin {
  write: (data: string) => void;
}

/** Sends keys one by one, giving the app time to draw after each (Esc alone waits for Ink to tell it from a sequence). */
export async function press(stdin: Stdin, ...keys: string[]): Promise<void> {
  for (const key of keys) {
    stdin.write(key);
    await wait(key === KEY.escape ? 80 : 25);
  }
}

/** A folder of its own for one test, removed by `done`. */
export function tempDir(): { dir: string; done: () => void } {
  const dir = mkdtempSync(join(tmpdir(), 'bodyshell-test-'));
  return { dir, done: () => rmSync(dir, { recursive: true, force: true }) };
}

type RenderAppOptions = Partial<AppProps> & {
  columns?: number;
  rows?: number;
  settings?: Partial<Settings>;
  /** What goes around the app (a provider of options, a test clock). */
  wrap?: (app: ReactElement) => ReactElement;
};

/**
 * The app at a size (80 × 24 by default), its settings written to `saved` instead of a file unless `save` is given.
 * ink-testing-library's terminal is 100 columns wide; a wider app goes through renderAt.
 */
export function renderApp({ columns = 80, rows = 24, settings, wrap = (app) => app, ...props }: RenderAppOptions = {}) {
  const saved: Settings[] = [];
  const exits: number[] = [];
  const app = wrap(
    <App
      env={ENV}
      settingsPath="~/.config/bodyshell/settings.toml"
      initialSettings={{ ...DEFAULTS, ...settings }}
      size={{ columns, rows }}
      save={(_file, s) => saved.push(s)}
      onExit={() => exits.push(1)}
      {...props}
    />,
  );
  const view = columns > 100 ? renderAt(app, columns, rows) : render(app);
  return { ...view, saved, exits, frame: () => strip(view.lastFrame()) };
}

/** A terminal of a size, as ink-testing-library fakes one (each frame kept), for widths beyond its 100 columns. */
class Terminal extends EventEmitter {
  readonly frames: string[] = [];
  constructor(
    readonly columns: number,
    readonly rows: number,
  ) {
    super();
  }
  write = (frame: string): boolean => {
    this.frames.push(frame);
    return true;
  };
  lastFrame = (): string | undefined => this.frames.at(-1);
}

class Keyboard extends EventEmitter {
  isTTY = true;
  private data: string | null = null;
  write = (data: string): void => {
    this.data = data;
    this.emit('readable');
    this.emit('data', data);
  };
  read = (): string | null => {
    const data = this.data;
    this.data = null;
    return data;
  };
  setEncoding(): void {}
  setRawMode(): void {}
  resume(): void {}
  pause(): void {}
  ref(): void {}
  unref(): void {}
}

/** Renders through Ink into a terminal of `columns` × `rows`, with the same handles as ink-testing-library. */
export function renderAt(node: ReactElement, columns: number, rows: number) {
  const stdout = new Terminal(columns, rows);
  const stdin = new Keyboard();
  const instance = inkRender(node, {
    stdout: stdout as unknown as NodeJS.WriteStream,
    stderr: new Terminal(columns, rows) as unknown as NodeJS.WriteStream,
    stdin: stdin as unknown as NodeJS.ReadStream,
    debug: true,
    exitOnCtrlC: false,
    patchConsole: false,
  });
  return { stdin, stdout, frames: stdout.frames, lastFrame: stdout.lastFrame, rerender: instance.rerender, unmount: instance.unmount, cleanup: instance.cleanup };
}

/** A component alone, in a theme without colour, with Unicode or ASCII symbols and English (or French) texts. */
export function renderUi(node: ReactNode, o: { ascii?: boolean; language?: 'en' | 'fr' } = {}) {
  const language = o.language ?? 'en';
  const ui: Ui = { theme: makeTheme('dark', 'none'), sym: o.ascii ? ASCII : UNICODE, t: translator(language), language };
  const view = render(<UiContext.Provider value={ui}>{node}</UiContext.Provider>);
  return { ...view, frame: () => strip(view.lastFrame()) };
}

/** The lines of a frame, without the spaces at their ends. */
export const lines = (frame: string): string[] => frame.split('\n').map((l) => l.trimEnd());
