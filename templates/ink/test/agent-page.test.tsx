// The Agent page in the shell, its demo played on a clock the tests drive: the drawing at 80 × 24, the page at
// 60 × 20, a whole path by keyboard, stopping, denying, Always allow, following the latest line, and French.

import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { cleanup } from 'ink-testing-library';
import { ManualClock } from '../src/agent/clock.js';
import { AgentOptions } from '../src/agent/session.js';
import { APP_MARK, APP_NAME } from '../src/app-info.js';
import { translator } from '../src/i18n/index.js';
import { PAGES } from '../src/pages/index.js';
import type { Settings } from '../src/settings.js';
import { KEY, lines, press, renderApp, until, wait } from './helpers.js';

afterEach(cleanup);

const en = translator('en');
const actions = '\u0010';

describe('the action list and run history without colour', () => {
  for (const language of ['en', 'fr'] as const) {
    for (const [columns, rows] of [[80, 24], [120, 40]] as const) {
      it(`filters by focus and preserves decisions and retries in ${language} at ${columns} × ${rows}`, async () => {
        const t = translator(language);
        const app = agent({ columns, rows, settings: { language, symbols: 'ascii' } });
        const keys = (...sequence: string[]) => press(app.stdin, ...sequence);
        const see = (text: string) => assert.ok(app.frame().includes(text), text + '\n' + app.frame());
        try {
          await wait(50);
          await keys(actions);
          see(t('actions.send'));
          see(t('actions.disabled'));
          see(t('actions.blank'));
          assert.equal(lines(app.frame()).length, rows);
          assert.ok(lines(app.frame()).every(line => [...line].length <= columns));
          if (columns === 120) for (const scope of ['actions.item', 'actions.page', 'actions.app'] as const) see(t(scope));
          await keys(KEY.enter, 'zzzz');
          see(t('actions.empty'));
          await keys(KEY.escape, 'draft?', actions, KEY.escape, '2');
          see('draft?2');
          await keys(KEY.tab, actions);
          see(t('actions.compose'));
          assert.ok(!app.frame().includes(t('actions.send')));
          await keys(KEY.escape, KEY.tab, KEY.enter);
          await app.play(9000);
          await keys(actions, t('agent.deny'));
          see('edit_file');
          await keys(KEY.enter);
          await app.play(1000);
          see(t('agent.denied'));
          see('- edit_file');
          await keys('draft', actions, language === 'fr' ? 'echec' : 'failure', KEY.enter);
          await app.play(500);
          see('* run_tests');
          await app.play(1000);
          see('x run_tests');
          see('Test runner offline.');
          see('draft');
          await keys(actions, language === 'fr' ? 'reessayer' : 'retry', KEY.enter);
          await app.play(1500);
          await until(() => app.frame().includes('12 passed, 0 failed.'));
          see('Test runner offline.');
          see('12 passed, 0 failed.');
          see('+ run_tests');
          see(t('agent.ready'));
          await keys('2');
          see('draft2');
        } finally {
          app.unmount();
        }
      });
    }
  }

  it('refuses to stop a different target when approval takes focus during search', async () => {
    const app = agent();
    await wait(40);
    await app.send(MESSAGE);
    await app.play(500);
    await press(app.stdin, actions, 'stop');
    await app.play(9000);
    await press(app.stdin, KEY.enter);
    assert.match(app.frame(), /Target changed/);
    await press(app.stdin, KEY.escape);
    assert.match(app.frame(), /Allow edit_file/);
    await press(app.stdin, 'n');
    await app.play(1000);
    assert.match(app.frame(), /denied/);
  });

  it('uses the captured caret and folding block, then returns to the composer', async () => {
    const app = agent();
    await wait(40);
    await press(app.stdin, 'AB', KEY.left, actions, 'new line', KEY.enter, 'C');
    assert.match(app.frame(), /> A +│\n[^\n]* CB/);
    await press(app.stdin, KEY.enter);
    await app.play(9000);
    await press(app.stdin, 'n');
    await app.play(1000);
    await press(app.stdin, KEY.tab, KEY.up, actions, 'fold', KEY.enter);
    await until(() => app.frame().includes('pub struct Settings'));
    assert.match(app.frame(), /pub struct Settings/);
    await press(app.stdin, actions, 'latest', KEY.enter, actions, 'composer', KEY.enter, 'ready?');
    assert.match(app.frame(), /> ready\?/);
  });
});
const MESSAGE = 'Rename the settings module and update its tests.';
const agentNumber = String(PAGES.findIndex((p) => p.id === 'agent') + 1);
const homeNumber = String(PAGES.findIndex((p) => p.id === 'home') + 1);

/** The app on the Agent page, its demo on a manual clock. */
function agent(o: { columns?: number; rows?: number; settings?: Partial<Settings>; page?: string } = {}) {
  const clock = new ManualClock();
  const view = renderApp({
    columns: o.columns ?? 80,
    rows: o.rows ?? 24,
    initialPage: o.page ?? 'agent',
    ...(o.settings ? { settings: o.settings } : {}),
    wrap: (app) => <AgentOptions.Provider value={{ clock }}>{app}</AgentOptions.Provider>,
  });
  return {
    ...view,
    clock,
    status: () => lines(view.frame()).at(-1)!,
    /** Moves the demo on by `ms`, then lets the app draw. */
    play: async (ms: number) => {
      clock.advance(ms);
      await wait(40);
    },
    /** Types a message in the composer and sends it. */
    send: async (text: string) => {
      view.stdin.write(text);
      await wait(25);
      await press(view.stdin, KEY.enter);
    },
  };
}

const header = (page: string, state: string, columns: number) => {
  const left = ` ${APP_MARK} ${APP_NAME}  ›  ${page}`;
  return `${left}${' '.repeat(Math.max(1, columns - 1 - [...left].length - [...state].length))}${state}`;
};

describe('the Agent page', () => {
  it('comes second in the pane', () => {
    assert.equal(PAGES[1]?.id, 'agent');
  });

  it('is drawn at 80 × 24, waiting for an approval, as docs/tui-agent.md draws it', async () => {
    const app = agent();
    await wait(30);
    await app.send(MESSAGE);
    await app.play(9000);
    const pane = (i: number) => {
      const page = PAGES[i - 2];
      const title = page ? `${page.id === 'agent' ? '▸' : ' '} ${en(page.title)}` : '';
      return `│ ${title.padEnd(16)} │`;
    };
    const content = [
      'You',
      `  ${MESSAGE}`,
      '',
      'Assistant',
      '  ▸ Thought for 4 s',
      "  I'll rename the module, then run the tests.",
      '  Plan 1/3',
      '    ✓ Read the module',
      '    ● Rename it',
      '    ○ Run the tests',
      `  ✓ read_file  src/settings.rs${' '.repeat(21)}0.2 s`,
      '  ┌ Allow edit_file? ───────────────────── low risk ─┐',
      '  │ src/settings.rs  +1 -1                           │',
      '  │ [ Allow once ]  [ Always allow ]  [ Deny ]       │',
      '  └──────────────────────────────────────────────────┘',
      '',
      '',
      '─'.repeat(56),
      '> Waiting for your answer…',
      '  demo-model · 12.4k / 200k (6%) · waiting for approval',
    ];
    assert.deepEqual(lines(app.frame()), [
      header('Agent', 'dark · English', 80),
      `┌─ Pages ${'─'.repeat(10)}┐┌${'─'.repeat(58)}┐`,
      ...content.map((line, i) => `${pane(i + 1)}│ ${line.padEnd(56)} │`),
      `└${'─'.repeat(18)}┘└${'─'.repeat(58)}┘`,
      ' ←→ choose  Enter answer  y once  a always  n deny  ? help',
    ]);
  });

  it('is drawn at 120 × 40, while the second answer arrives, as docs/tui-agent.md draws it', async () => {
    const app = agent({ columns: 120, rows: 40 });
    try {
      await wait(30);
      await app.send(MESSAGE);
      await app.play(9000);
      await press(app.stdin, 'y');
      await app.play(20_000);
      // From the conversation, unfold the reasoning and the edit_file call; then back to the composer.
      await press(app.stdin, KEY.tab, KEY.up, KEY.up, KEY.up, KEY.enter, KEY.down, KEY.down, KEY.enter, KEY.tab);
      await app.send('Show me the new type.');
      await app.play(4100);
      const content = [
        'You',
        `  ${MESSAGE}`,
        '',
        'Assistant',
        '  ▾ Thought for 4 s',
        '    The field is read in two places, and one test names it.',
        "  I'll rename the module, then run the tests.",
        '  Plan 3/3',
        '    ✓ Read the module',
        '    ✓ Rename it',
        '    ✓ Run the tests',
        `  ✓ read_file  src/settings.rs${' '.repeat(55)}0.2 s`,
        `  ✓ edit_file  src/settings.rs  +1 -1${' '.repeat(33)}allowed once · 0.1 s`,
        '      src/settings.rs',
        '      12   pub struct Settings {',
        '      13 -     pub theme: String,',
        '      13 +     pub theme: Theme,',
        '      14       pub language: String,',
        `  ✓ run_tests  cargo test${' '.repeat(60)}3.4 s`,
        '  Done: `Settings.theme` is now a `Theme`, and the 12 tests pass.',
        '',
        'You',
        '  Show me the new type.',
        '',
        'Assistant',
        '  It is an enum with the three choices of the Appearance page:',
        '    rust',
        '    1  pub enum Theme {',
        '    2      System,',
        '    3      Dark,',
        '    4      Light▍',
        '',
        '',
        '─'.repeat(90),
        '>',
        '  demo-model · 18.2k / 200k (9%) · writing…',
      ];
      const pane = (i: number) => {
        const page = PAGES[i - 1];
        return `│ ${(page ? `${page.id === 'agent' ? '▸' : ' '} ${en(page.title)}` : '').padEnd(22)} │`;
      };
      assert.deepEqual(lines(app.frame()), [
        header('Agent', 'dark · English', 120),
        `┌─ Pages ${'─'.repeat(16)}┐┌${'─'.repeat(92)}┐`,
        ...content.map((line, i) => `${pane(i)}│ ${line.padEnd(90)} │`),
        `└${'─'.repeat(24)}┘└${'─'.repeat(92)}┘`,
        ' Esc stop  Tab conversation  PgUp PgDn scroll  Ctrl+B pane  ? help',
      ]);
    } finally {
      app.unmount();
    }
  });

  it('fits 60 × 20, the composer at the bottom and the approval in view', async () => {
    const app = agent({ columns: 60, rows: 20 });
    await wait(30);
    await app.send(MESSAGE);
    await app.play(9000);
    await wait(40);
    const shown = lines(app.frame());
    assert.equal(shown.length, 20);
    assert.ok(shown.every((l) => [...l].length <= 60));
    assert.deepEqual(shown.slice(15, 19), [
      `│ ${'─'.repeat(56)} │`,
      `│ ${'> Waiting for your answer…'.padEnd(56)} │`,
      `│ ${'  demo-model · 12.4k / 200k (6%) · waiting for approval'.padEnd(56)} │`,
      `└${'─'.repeat(58)}┘`,
    ]);
    assert.match(app.frame(), /│ {3}│ \[ Allow once \] {2}\[ Always allow \] {2}\[ Deny \] {7}│ {3}│/);
    assert.match(app.frame(), /└─+┘ {3}│\n│ ─+ │/, 'the card ends just above the composer: the conversation follows its latest line');
  });
});

describe('a path by keyboard', () => {
  it('sends a message, plays the demo, answers the approval with y, and takes text again', async () => {
    const app = agent();
    await wait(30);
    assert.match(app.status(), /^ Enter send {2}Ctrl\+J new line {2}Tab conversation/, 'the composer has the focus when the page opens');

    // q, the digits and ? are text while a message is written.
    await press(app.stdin, 'q', '3', '?');
    assert.match(app.frame(), /> q3\?/);
    assert.equal(app.exits.length, 0);
    assert.match(lines(app.frame())[0]!, /Agent/);
    await press(app.stdin, KEY.backspace, KEY.backspace, KEY.backspace);

    await app.send(MESSAGE);
    assert.match(app.status(), /^ Esc stop {2}Tab conversation {2}PgUp PgDn scroll/);
    assert.match(app.frame(), /demo-model · thinking…/);
    await app.play(9000);
    assert.match(app.status(), /^ ←→ choose {2}Enter answer {2}y once/, 'the approval takes the focus');

    await press(app.stdin, 'y');
    assert.doesNotMatch(app.frame(), /Allow edit_file\?/);
    assert.match(app.status(), /^ Esc stop/, 'the focus goes back to the composer, which waits for the answer to end');
    await app.play(20_000);
    // At 80 columns the summary gives way to the counts and the note.
    assert.match(app.frame(), /✓ edit_file {2}src\/settings… {2}\+1 -1 allowed once · 0\.1 s/);
    assert.match(app.frame(), /Done: `Settings\.theme` is now a `Theme`/);
    assert.match(app.frame(), /demo-model · 15\.1k \/ 200k \(8%\) · ready/);
    assert.match(app.status(), /^ Enter send/);

    await press(app.stdin, 'o', 'k');
    assert.match(app.frame(), /> ok/, 'the composer takes text again');
  });

  it('brings back the last message with ↑ in an empty composer', async () => {
    const app = agent();
    await wait(30);
    await app.send(MESSAGE);
    await press(app.stdin, KEY.escape);
    await press(app.stdin, KEY.up);
    assert.match(app.frame(), new RegExp(`> ${MESSAGE.replace(/\./g, '\\.')}`));
  });

  it('goes between the composer and the conversation with Tab, and back to the pane with Esc', async () => {
    const app = agent();
    await wait(30);
    await press(app.stdin, KEY.tab);
    assert.match(app.status(), /^ ↑↓ move {2}Enter fold {2}PgUp PgDn scroll {2}End latest {2}Tab composer/);
    await press(app.stdin, KEY.tab);
    assert.match(app.status(), /^ Enter send/, 'Tab never goes to the pane from the page');
    await press(app.stdin, KEY.shiftTab, KEY.escape);
    assert.match(app.status(), /^ ↑↓ move {2}Enter open/);
  });

  it('keeps the conversation, and the demo going, while another page is open', async () => {
    const app = agent();
    await wait(30);
    await app.send(MESSAGE);
    await press(app.stdin, KEY.tab, homeNumber);
    assert.match(lines(app.frame())[0]!, /Home/);
    await app.play(9000);
    await press(app.stdin, agentNumber);
    assert.match(app.frame(), new RegExp(MESSAGE.replace(/\./g, '\\.')));
    assert.match(app.frame(), /Allow edit_file\?/);
    assert.match(app.status(), /^ ←→ choose/, 'the approval takes the focus when the page opens again');
  });
});

describe('stopping and answering', () => {
  it('Esc stops the answer in progress, and the composer takes text again', async () => {
    const app = agent();
    await wait(30);
    await app.send(MESSAGE);
    await app.play(1500);
    assert.match(app.frame(), /Thinking… 0 s|Thinking… 1 s/);
    await press(app.stdin, KEY.escape);
    assert.match(app.frame(), /Stopped\./);
    assert.match(app.frame(), /demo-model · stopped/);
    assert.match(app.status(), /^ Enter send/);
    await app.play(20_000);
    assert.doesNotMatch(app.frame(), /I'll rename the module/, 'nothing comes after the stop');
  });

  it('Esc at an approval stops the answer: the tool call is cancelled', async () => {
    const app = agent();
    await wait(30);
    await app.send(MESSAGE);
    await app.play(9000);
    await press(app.stdin, KEY.escape);
    assert.match(app.frame(), /– edit_file {2}src\/settings\.rs {2}\+1 -1/);
    assert.match(app.frame(), /demo-model · 12\.4k \/ 200k \(6%\) · stopped/);
  });

  it('Deny cancels the call and closes the turn', async () => {
    const app = agent();
    await wait(30);
    await app.send(MESSAGE);
    await app.play(9000);
    await press(app.stdin, 'n');
    await app.play(2000);
    assert.match(app.frame(), /– edit_file {2}src\/settings\.rs {2}\+1 -1 +denied/);
    assert.match(app.frame(), /– Rename it/);
    assert.match(app.frame(), /· ready/);
    assert.match(app.status(), /^ Enter send/);
  });

  it('Always allow spares the second question, until the app closes', async () => {
    const app = agent();
    await wait(30);
    await app.send(MESSAGE);
    await app.play(9000);
    await press(app.stdin, KEY.right, KEY.enter);
    await app.play(20_000);
    assert.match(app.frame(), /✓ edit_file {2}src\/settin… {2}\+1 -1 always allowed · 0\.1 s/);
    const before = app.frames.length;
    await app.send('Show me the new type.');
    for (let i = 0; i < 40; i++) await app.play(250);
    const later = app.frames.slice(before).join('\n');
    assert.doesNotMatch(later, /Allow edit_file\?/, 'no card');
    assert.doesNotMatch(later, /y once/, 'no question in the status bar');
    assert.match(app.frame(), /✓ edit_file {2}src\/theme\.… {2}\+1 -0 always allowed · 0\.1 s/);
    assert.match(app.frame(), /· ready/);
  });
});

describe('the conversation', () => {
  it('follows the latest line, lets go when scrolled up, says what is new, and comes back with End', async () => {
    const app = agent();
    await wait(30);
    await app.send(MESSAGE);
    await app.play(9000);
    await press(app.stdin, 'y');
    await app.play(20_000);
    await app.send('Show me the new type.');
    await app.play(1500);
    await wait(40);
    assert.match(app.frame(), /It is an enum with the three choices/, 'it follows the answer as it grows');
    assert.doesNotMatch(app.frame(), new RegExp(MESSAGE.replace(/\./g, '\\.')), 'the first message is above the view');

    await press(app.stdin, KEY.tab, KEY.pageUp);
    assert.match(app.frame(), /Plan 3\/3/);
    assert.doesNotMatch(app.frame(), /↓ new/);
    await app.play(2000);
    await wait(40);
    assert.match(app.frame(), /↓ new │/, 'the mark sits in the bottom right corner of the conversation');

    await press(app.stdin, KEY.end);
    await wait(40);
    assert.doesNotMatch(app.frame(), /↓ new/);
    assert.match(app.frame(), /pub enum Theme \{/);
  });
});

describe('in French', () => {
  it('every label of the page changes with the language', async () => {
    const app = agent({ settings: { language: 'fr' } });
    await wait(30);
    assert.match(app.frame(), /> █?Écrivez un message|> {2}Écrivez un message/);
    assert.match(app.status(), /^ Entrée envoyer {2}Ctrl\+J nouvelle ligne/);
    await app.send(MESSAGE);
    await app.play(9000);
    const frame = app.frame();
    for (const text of ['Vous', 'Assistant', '▸ Réflexion de 4 s', 'Plan 1/3', '┌ Autoriser edit_file ? ', ' risque faible ─┐', '[ Autoriser une fois ]', '> En attente de votre réponse…']) {
      assert.ok(frame.includes(text), text);
    }
    assert.match(frame, /demo-model · 12,4k \/ 200k \(6 %\) · attend votre accord/);
    assert.match(app.status(), /^ ←→ choisir {2}Entrée répondre {2}y une fois {2}a toujours {2}n refuser/);
  });
});
