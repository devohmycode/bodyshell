// The registry's items in a project set up as the base item's docs say: every component draws, light and dark, at
// each colour depth, with Unicode and ASCII symbols, in English and in French with its texts found; the base components
// take their keys, and the demo plays an exchange into the agent components.

import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { cleanup, render } from 'ink-testing-library';
import { ManualClock } from '../src/agent/clock.js';
import { AgentOptions } from '../src/agent/session.js';
import { translator, type Language } from '../src/i18n/index.js';
import { Showcase, type Control } from '../src/showcase.js';
import { makeTheme, type ColorDepth, type Mode } from '../src/theme/palette.js';
import { ASCII, UNICODE } from '../src/theme/symbols.js';
import { UiContext, type Ui } from '../src/ui.js';

afterEach(cleanup);

const KEY = { down: '\u001B[B', right: '\u001B[C', enter: '\r', space: ' ' } as const;
const MESSAGE = 'Rename the settings module.';

const wait = (ms = 30): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));
const strip = (text: string | undefined): string => (text ?? '').replace(/\u001B\[[\d;?]*[A-Za-z]/g, '');

interface Options {
  focus?: Control;
  ascii?: boolean;
  language?: Language;
  mode?: Mode;
  depth?: ColorDepth;
}

/** The screen of every component, its demo on a clock the test moves. */
function screen({ focus, ascii = false, language = 'en', mode = 'dark', depth = 'none' }: Options = {}) {
  const clock = new ManualClock();
  const ui: Ui = { theme: makeTheme(mode, depth), sym: ascii ? ASCII : UNICODE, t: translator(language), language };
  const tree = (control: Control | undefined) => (
    <UiContext.Provider value={ui}>
      <AgentOptions.Provider value={{ clock }}>{control ? <Showcase focus={control} /> : <Showcase />}</AgentOptions.Provider>
    </UiContext.Provider>
  );
  const view = render(tree(focus));
  return {
    stdin: view.stdin,
    frame: () => strip(view.lastFrame()),
    /** Gives the keys to another control. */
    focus: async (control: Control) => {
      view.rerender(tree(control));
      await wait();
    },
    press: async (...keys: string[]) => {
      for (const key of keys) {
        view.stdin.write(key);
        await wait();
      }
    },
    /** Moves the demo on by `ms`, then lets the screen draw. */
    play: async (ms: number) => {
      clock.advance(ms);
      await wait(50);
    },
  };
}

/** Sends a message, plays the demo up to its approval, allows it once and plays the rest. */
async function exchange(s: ReturnType<typeof screen>): Promise<{ asked: string; done: string }> {
  await s.focus('composer');
  await s.press(MESSAGE, KEY.enter);
  await s.play(9000);
  const asked = s.frame();
  await s.focus('approval');
  await s.press('y');
  await s.play(60_000);
  return { asked, done: s.frame() };
}

describe('the base components', () => {
  it('draw with Unicode symbols', () => {
    const shown = screen({ focus: 'list' }).frame();
    for (const text of ['Lists', 'Inputs', '▸ Inbox', 'Name', 'notes.md', '2 KB', 'Type your name', '[ ] Send me the notes']) assert.ok(shown.includes(text), text);
    for (const text of ['(•) Small', '( ) Large', 'Apple', '▾', '█', '░', '60%', 'Working', 'Stopped', '[ Save ]']) assert.ok(shown.includes(text), text);
    for (const text of ['Delete the draft?', 'The dialog is open.', 'Cancel', 'Delete', '┌', '┘']) assert.ok(shown.includes(text), text);
  });

  it('draw with ASCII symbols', () => {
    const shown = screen({ focus: 'list', ascii: true }).frame();
    for (const text of ['> Inbox', '(*) Small', '#', '60%', '+', '|']) assert.ok(shown.includes(text), text);
    for (const mark of ['▸', '•', '▾', '█', '░', '┌', '│', '…', '⠋']) assert.ok(!shown.includes(mark), `${mark} in ASCII`);
  });

  it('draw in light and in dark at every colour depth', () => {
    const plain = screen().frame();
    for (const mode of ['light', 'dark'] as const) {
      for (const depth of ['truecolor', '256', '16', 'none'] as const) {
        assert.equal(screen({ mode, depth }).frame(), plain, `${mode}, ${depth}`);
        cleanup();
      }
    }
  });

  it('take their keys while they have the focus, and only then', async () => {
    const s = screen({ focus: 'list' });
    await s.press(KEY.down);
    assert.match(s.frame(), /▸ Today/);
    await s.press(KEY.enter);
    assert.match(s.frame(), /Opened Today/, 'the toast');
    await s.focus('tabs');
    await s.press(KEY.right, KEY.down);
    assert.match(s.frame(), /tab 1/);
    assert.match(s.frame(), /▸ Today/, 'the list no longer moves');
    await s.focus('field');
    await s.press('Ada');
    assert.match(s.frame(), /Ada/);
    await s.focus('checkbox');
    await s.press(KEY.space);
    assert.match(s.frame(), /\[✓\] Send me the notes/);
    await s.focus('radio');
    await s.press(KEY.right);
    assert.match(s.frame(), /\(•\) Medium/);
    await s.focus('select');
    await s.press(KEY.right);
    assert.match(s.frame(), /Pear/);
    await s.focus('button');
    await s.press(KEY.enter);
    assert.match(s.frame(), /Saved\./);
    await s.focus('dialog');
    await s.press(KEY.right, KEY.enter);
    assert.match(s.frame(), /The dialog is chose 1\./);
  });
});

describe('the agent components', () => {
  it('wait for a message, then draw the exchange the demo plays', async () => {
    const s = screen();
    assert.match(s.frame(), /Write a message/);
    assert.match(s.frame(), /demo-model · ready/);
    const { asked, done } = await exchange(s);
    for (const text of ['You', MESSAGE, 'Assistant', 'Thought for 4 s', 'Plan 1/3', 'read_file', 'Allow edit_file?', 'low risk', '[ Allow once ]', 'waiting for approval']) {
      assert.ok(asked.includes(text), text);
    }
    for (const text of ['allowed once', 'Plan 3/3', 'run_tests', '3.4 s', 'the 12 tests pass.', '15.1k / 200k (8%)', '· ready']) assert.ok(done.includes(text), text);
    assert.ok(!done.includes('Allow edit_file?'), 'the approval card is gone');
    // The tool calls fold and unfold: the last one shows its result.
    await s.focus('conversation');
    await s.press(KEY.enter);
    assert.match(s.frame(), /cargo test --all/);
  });

  it('show their texts in French, none by its key', async () => {
    const { asked, done } = await exchange(screen({ language: 'fr' }));
    for (const text of ['Vous', 'Réflexion de 4 s', 'Autoriser edit_file ?', '[ Autoriser une fois ]', 'attend votre accord']) assert.ok(asked.includes(text), text);
    for (const text of ['autorisé une fois', 'Plan 3/3', '3,4 s', '· prêt']) assert.ok(done.includes(text), text);
    assert.doesNotMatch(asked + done, /agent\.[A-Za-z]+/);
  });

  it('draw their marks in ASCII', async () => {
    const { asked, done } = await exchange(screen({ ascii: true }));
    for (const mark of ['▸', '▾', '✓', '●', '○', '…', '·', '┌']) assert.ok(!(asked + done).includes(mark), `${mark} in ASCII`);
    assert.match(asked, /> Thought for 4 s/);
    assert.match(done, /\| ready/);
  });
});
