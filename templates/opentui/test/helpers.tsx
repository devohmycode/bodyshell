// What the tests share: the app (or one component) drawn by OpenTUI's test renderer at a size, keys and clicks sent
// as a terminal sends them, a clock moved by hand, and a fixed environment. Nothing here waits for real time: a
// test sends a key, the helper draws the app again, and the test looks at the screen.

import type { CapturedFrame } from '@opentui/core';
import { ManualClock, type TestRendererOptions, type TestRendererSetup } from '@opentui/core/testing';
import { testRender } from '@opentui/react/test-utils';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Writable } from 'node:stream';
import { act, type ReactNode } from 'react';
import { translator } from '../src/i18n/index.ts';
import { DEFAULTS, type Settings } from '../src/settings.ts';
import { App, type AppProps } from '../src/shell/app.tsx';
import { RENDERER_ENVIRONMENT, type ColorDepth, type Environment, type Mode } from '../src/terminal.ts';
import { makeTheme } from '../src/theme/palette.ts';
import { ASCII, UNICODE } from '../src/theme/symbols.ts';
import { UiContext, type Ui } from '../src/ui.tsx';

const ESC = '\u001B';

/** Keys as a terminal sends them. */
export const KEY = {
  up: `${ESC}[A`,
  down: `${ESC}[B`,
  right: `${ESC}[C`,
  left: `${ESC}[D`,
  home: `${ESC}[H`,
  end: `${ESC}[F`,
  pageUp: `${ESC}[5~`,
  pageDown: `${ESC}[6~`,
  delete: `${ESC}[3~`,
  tab: '\t',
  shiftTab: `${ESC}[Z`,
  enter: '\r',
  escape: ESC,
  space: ' ',
  backspace: '\u007F',
  ctrlB: '\u0002',
  ctrlC: '\u0003',
} as const;

/** How long the terminal's input waits, after a lone Esc, to tell the key from the start of a longer sequence. */
const ESCAPE_WAIT = 100;

/** The project's folder. */
export const ROOT = join(import.meta.dir, '..');

/** No colour, Unicode, dark, English: what the expected frames are written for. */
export const ENV: Environment = { depth: 'none', depthSource: 'NO_COLOR', unicode: true, asciiForced: false, systemTheme: 'dark', systemLanguage: 'en' };

/** The lines of a frame, without the spaces at their ends and without the blank lines after the last one. */
export function lines(frame: string): string[] {
  const all = frame.split('\n').map((l) => l.trimEnd());
  while (all.length && all.at(-1) === '') all.pop();
  return all;
}

/** A folder of its own for one test, removed by `done`. */
export function tempDir(): { dir: string; done: () => void } {
  const dir = mkdtempSync(join(tmpdir(), 'bodyshell-test-'));
  return { dir, done: () => rmSync(dir, { recursive: true, force: true }) };
}

/** A terminal that keeps what is written to it, to read the codes the app really sends. */
export class Terminal extends Writable {
  readonly isTTY = true;
  private readonly chunks: string[] = [];

  constructor(
    readonly columns: number,
    readonly rows: number,
  ) {
    super();
  }

  override _write(chunk: Buffer | string, _encoding: string, done: () => void): void {
    this.chunks.push(chunk.toString());
    done();
  }

  getColorDepth(): number {
    return 24;
  }

  /** Everything written so far. */
  get written(): string {
    return this.chunks.join('');
  }
}

/**
 * Makes the test renderer write to `terminal` as the app writes to a real one: told what src/main.tsx tells the
 * renderer about colours, over an environment of the test's own.
 */
export const writingTo = (terminal: Terminal, environment: Readonly<Record<string, string>> = {}): Partial<TestRendererOptions> => ({
  stdout: terminal as unknown as NodeJS.WriteStream,
  bufferedOutput: 'stdout',
  remote: false,
  environment: { ...environment, ...RENDERER_ENVIRONMENT },
});

const mounted: TestRendererSetup[] = [];

/**
 * React's act(), which applies what an action changes before the test goes on. OpenTUI turns React's test mode on
 * when a renderer starts and off when one closes; a test that draws twice needs it on again.
 */
function acting(action: () => void | Promise<void>): Promise<void> {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  return act(async () => {
    await action();
  });
}

/** Closes what the tests of a file have drawn; call it in afterEach. */
export async function cleanup(): Promise<void> {
  for (const setup of mounted.splice(0)) {
    if (!setup.renderer.isDestroyed) await acting(() => setup.renderer.destroy());
  }
}

export interface View {
  setup: TestRendererSetup;
  clock: ManualClock;
  /** The screen as text: one line per row, each as wide as the screen. */
  screen: () => string;
  /** The screen's lines without the spaces at their ends, down to the last line that holds something. */
  lines: () => string[];
  /** The same, in one text. */
  frame: () => string;
  /** The screen with its colours and attributes, by run of cells. */
  spans: () => CapturedFrame;
  /** Sends keys one by one (the values of KEY, or characters), the app drawn again after each. */
  press: (...keys: string[]) => Promise<void>;
  /** A click of the left button at a cell, counted from 0. */
  click: (x: number, y: number) => Promise<void>;
  wheel: (x: number, y: number, direction: 'up' | 'down') => Promise<void>;
  resize: (columns: number, rows: number) => Promise<void>;
  /** Moves the clock forward: notifications go away, the spinner turns. */
  advance: (ms: number) => Promise<void>;
  /** Does something that changes the app from outside (an event of the renderer), and draws it again. */
  run: (action: () => void | Promise<void>) => Promise<void>;
}

/** Draws a tree on a screen of a size, with a clock that only the test moves. */
export async function mount(node: ReactNode, columns: number, rows: number, options: Partial<TestRendererOptions> = {}): Promise<View> {
  const clock = new ManualClock();
  // The shell says what has the focus; a click does not give it by itself (as in src/main.tsx).
  const setup = await testRender(node, { width: columns, height: rows, clock, autoFocus: false, ...options });
  mounted.push(setup);

  // A frame lays the tree out, which may tell the app something (how far the content scrolls), which draws it again.
  const settle = async () => {
    for (let pass = 0; pass < 3; pass++) await acting(() => setup.renderOnce());
  };
  const run = async (action: () => void | Promise<void>) => {
    await acting(action);
    await settle();
  };
  const screen = () => setup.captureCharFrame();
  const view: View = {
    setup,
    clock,
    screen,
    lines: () => lines(screen()),
    frame: () => lines(screen()).join('\n'),
    spans: () => setup.captureSpans(),
    press: async (...keys) => {
      for (const key of keys) {
        await run(() => {
          setup.renderer.stdin.emit('data', Buffer.from(key));
          if (key === KEY.escape) clock.advance(ESCAPE_WAIT);
        });
      }
    },
    click: (x, y) =>
      run(async () => {
        await setup.mockMouse.pressDown(x, y);
        await setup.mockMouse.release(x, y);
      }),
    wheel: (x, y, direction) => run(() => setup.mockMouse.scroll(x, y, direction)),
    resize: (width, height) => run(() => setup.resize(width, height)),
    advance: (ms) => run(() => clock.advance(ms)),
    run,
  };
  await settle();
  return view;
}

type RenderAppOptions = Partial<AppProps> & {
  columns?: number;
  rows?: number;
  settings?: Partial<Settings>;
  renderer?: Partial<TestRendererOptions>;
};

/** The app at a size (80 × 24 by default), its settings written to `saved` instead of a file unless `save` is given. */
export async function renderApp({ columns = 80, rows = 24, settings, renderer, ...props }: RenderAppOptions = {}) {
  const saved: Settings[] = [];
  const exits: number[] = [];
  const view = await mount(
    <App
      env={ENV}
      settingsPath="~/.config/bodyshell/settings.toml"
      initialSettings={{ ...DEFAULTS, ...settings }}
      save={(_file, s) => saved.push(s)}
      onExit={() => exits.push(1)}
      {...props}
    />,
    columns,
    rows,
    renderer,
  );
  return { ...view, saved, exits };
}

interface RenderUiOptions {
  ascii?: boolean;
  language?: 'en' | 'fr';
  mode?: Mode;
  depth?: ColorDepth;
  columns?: number;
  rows?: number;
}

/** A component alone, in a theme without colour (unless a depth is given), with Unicode or ASCII symbols. */
export function renderUi(node: ReactNode, o: RenderUiOptions = {}): Promise<View> {
  const language = o.language ?? 'en';
  const ui: Ui = { theme: makeTheme(o.mode ?? 'dark', o.depth ?? 'none'), sym: o.ascii ? ASCII : UNICODE, t: translator(language), language };
  return mount(
    <UiContext.Provider value={ui}>
      <box flexDirection="column" alignItems="flex-start">
        {node}
      </box>
    </UiContext.Provider>,
    o.columns ?? 60,
    o.rows ?? 12,
  );
}
