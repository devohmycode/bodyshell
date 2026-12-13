// The registry's items in a project set up as the base item's docs say: every component draws, light and dark, at
// each colour depth, with Unicode and ASCII symbols, in English and in French with its texts found; the base components
// take their keys, and the demo plays an exchange into the agent components. Drawn by OpenTUI's test renderer, on a
// clock the test moves by hand.

import { afterEach, describe, expect, test } from 'bun:test';
import { ManualClock, type TestRendererSetup } from '@opentui/core/testing';
import { testRender } from '@opentui/react/test-utils';
import { act, useState } from 'react';
import { translator, type Language } from '../src/i18n/index.ts';
import { Showcase, type Control } from '../src/showcase.tsx';
import { makeTheme, type ColorDepth, type Mode } from '../src/theme/palette.ts';
import { ASCII, UNICODE } from '../src/theme/symbols.ts';
import { UiContext, type Ui } from '../src/ui.tsx';

const KEY = { down: '\u001B[B', right: '\u001B[C', enter: '\r', space: ' ' } as const;
const MESSAGE = 'Rename the settings module.';

const mounted: TestRendererSetup[] = [];

/** React's act(): OpenTUI turns React's test mode on when a renderer starts and off when one closes. */
function acting(action: () => void | Promise<void>): Promise<void> {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  return act(async () => {
    await action();
  });
}

afterEach(async () => {
  for (const setup of mounted.splice(0)) {
    if (!setup.renderer.isDestroyed) await acting(() => setup.renderer.destroy());
  }
});

interface Options {
  focus?: Control;
  ascii?: boolean;
  language?: Language;
  mode?: Mode;
  depth?: ColorDepth;
}

/** The screen of every component, and the way to give the focus to another control from outside. */
function Host({ ui, initial, focusing }: { ui: Ui; initial: Control | undefined; focusing: { set: (control: Control) => void } }) {
  const [focus, setFocus] = useState(initial);
  focusing.set = setFocus;
  return <UiContext.Provider value={ui}>{focus ? <Showcase focus={focus} /> : <Showcase />}</UiContext.Provider>;
}

/** The screen of every component, its demo on a clock the test moves. */
async function screen({ focus, ascii = false, language = 'en', mode = 'dark', depth = 'none' }: Options = {}) {
  const clock = new ManualClock();
  const ui: Ui = { theme: makeTheme(mode, depth), sym: ascii ? ASCII : UNICODE, t: translator(language), language };
  const focusing = { set: (_control: Control) => {} };
  const setup = await testRender(<Host ui={ui} initial={focus} focusing={focusing} />, { width: 80, height: 70, clock, autoFocus: false });
  mounted.push(setup);
  // A frame lays the tree out, which may tell the components something, which draw again.
  const settle = async () => {
    for (let pass = 0; pass < 3; pass++) await acting(() => setup.renderOnce());
  };
  const run = async (action: () => void | Promise<void>) => {
    await acting(action);
    await settle();
  };
  await settle();
  return {
    frame: () => setup.captureCharFrame(),
    /** Gives the keys to another control. */
    focus: (control: Control) => run(() => focusing.set(control)),
    press: async (...keys: string[]) => {
      for (const key of keys) await run(() => void setup.renderer.stdin.emit('data', Buffer.from(key)));
    },
    /** Moves the demo on by `ms`. */
    play: (ms: number) => run(() => clock.advance(ms)),
  };
}

/** Sends a message, plays the demo up to its approval, allows it once and plays the rest. */
async function exchange(s: Awaited<ReturnType<typeof screen>>): Promise<{ asked: string; done: string }> {
  await s.focus('composer');
  await s.press(MESSAGE, KEY.enter);
  await s.play(9000);
  const asked = s.frame();
  await s.focus('approval');
  await s.press('y');
  await s.play(60_000);
  return { asked, done: s.frame() };
}

const has = (shown: string, texts: string[]) => {
  for (const text of texts) expect(shown).toContain(text);
};

describe('the base components', () => {
  test('draw with Unicode symbols', async () => {
    const shown = (await screen()).frame();
    has(shown, ['Lists', 'Inputs', '▸ Inbox', 'Name', 'notes.md', '2 KB', 'Type your name', '[ ] Send me the notes']);
    has(shown, ['(•) Small', '( ) Large', 'Apple', '█', '░', '60%', 'Working', 'Stopped', '[ Save ]']);
    has(shown, ['Delete the draft?', 'The dialog is open.', 'Cancel', 'Delete', '┌', '┘']);
  });

  test('draw with ASCII symbols', async () => {
    const shown = (await screen({ ascii: true })).frame();
    has(shown, ['> Inbox', '(*) Small', '#', '60%', '+', '|']);
    for (const mark of ['▸', '•', '█', '░', '┌', '│', '…']) expect(shown).not.toContain(mark);
  });

  test('draw in light and in dark at every colour depth', async () => {
    const plain = (await screen()).frame();
    for (const mode of ['light', 'dark'] as const) {
      for (const depth of ['truecolor', '256', '16', 'none'] as const) {
        expect((await screen({ mode, depth })).frame()).toBe(plain);
      }
    }
  });

  test('take their keys while they have the focus, and only then', async () => {
    const s = await screen({ focus: 'list' });
    await s.press(KEY.down);
    expect(s.frame()).toMatch(/▸ Today/);
    await s.press(KEY.enter);
    expect(s.frame()).toMatch(/Opened Today/);
    await s.focus('tabs');
    await s.press(KEY.right, KEY.down);
    expect(s.frame()).toMatch(/tab 1/);
    expect(s.frame()).toMatch(/▸ Today/);
    await s.focus('field');
    await s.press('A', 'd', 'a');
    expect(s.frame()).toMatch(/Ada/);
    await s.focus('checkbox');
    await s.press(KEY.space);
    expect(s.frame()).toMatch(/\[✓\] Send me the notes/);
    await s.focus('radio');
    await s.press(KEY.right);
    expect(s.frame()).toMatch(/\(•\) Medium/);
    await s.focus('select');
    await s.press(KEY.right);
    expect(s.frame()).toMatch(/Pear/);
    await s.focus('button');
    await s.press(KEY.enter);
    expect(s.frame()).toMatch(/Saved\./);
    await s.focus('dialog');
    await s.press(KEY.right, KEY.enter);
    expect(s.frame()).toMatch(/The dialog is chose 1\./);
  });
});

describe('the agent components', () => {
  test('wait for a message, then draw the exchange the demo plays', async () => {
    const s = await screen();
    expect(s.frame()).toMatch(/Write a message/);
    expect(s.frame()).toMatch(/demo-model · ready/);
    const { asked, done } = await exchange(s);
    has(asked, ['You', MESSAGE, 'Assistant', 'Thought for 4 s', 'Plan 1/3', 'read_file', 'Allow edit_file?', 'low risk', '[ Allow once ]', 'waiting for approval']);
    has(done, ['allowed once', 'Plan 3/3', 'run_tests', '3.4 s', '15.1k / 200k (8%)', '· ready']);
    expect(done).not.toContain('Allow edit_file?');
    // The tool calls fold and unfold: the last one shows its result.
    await s.focus('conversation');
    await s.press(KEY.enter);
    expect(s.frame()).toMatch(/cargo test --all/);
  });

  test('show their texts in French, none by its key', async () => {
    const { asked, done } = await exchange(await screen({ language: 'fr' }));
    has(asked, ['Vous', 'Réflexion de 4 s', 'Autoriser edit_file ?', '[ Autoriser une fois ]', 'attend votre accord']);
    has(done, ['autorisé une fois', 'Plan 3/3', '3,4 s', '· prêt']);
    expect(asked + done).not.toMatch(/agent\.[A-Za-z]+/);
  });

  test('draw their marks in ASCII', async () => {
    const { asked, done } = await exchange(await screen({ ascii: true }));
    for (const mark of ['▸', '▾', '✓', '●', '○', '…', '·', '┌']) expect(asked + done).not.toContain(mark);
    expect(asked).toMatch(/> Thought for 4 s/);
    expect(done).toMatch(/\| ready/);
  });
});
