// The Agent page in the shell, its demo played on the renderer's clock, which the tests move by hand: the drawing at
// 80 × 24 and 120 × 40, the page at 60 × 20, a whole path by keyboard, stopping, denying, Always allow, following the
// latest line, and French.

import { afterEach, describe, expect, test } from 'bun:test';
import { APP_MARK, APP_NAME } from '../src/app-info.ts';
import { translator } from '../src/i18n/index.ts';
import { PAGES } from '../src/pages/index.ts';
import type { Settings } from '../src/settings.ts';
import { cleanup, KEY, renderApp } from './helpers.tsx';

afterEach(cleanup);

const en = translator('en');
const MESSAGE = 'Rename the settings module and update its tests.';
const agentNumber = String(PAGES.findIndex((p) => p.id === 'agent') + 1);
const homeNumber = String(PAGES.findIndex((p) => p.id === 'home') + 1);
const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The app on the Agent page; its demo plays on the renderer's clock, which only the test moves. */
async function agent(o: { columns?: number; rows?: number; settings?: Partial<Settings> } = {}) {
  const view = await renderApp({ columns: o.columns ?? 80, rows: o.rows ?? 24, initialPage: 'agent', ...(o.settings ? { settings: o.settings } : {}) });
  return {
    ...view,
    status: () => view.lines().at(-1)!,
    /** Moves the demo on by `ms`, and draws the app again. */
    play: (ms: number) => view.advance(ms),
    /** Types a message in the composer, at once as a terminal sends a burst, and sends it. */
    send: async (text: string) => {
      await view.run(() => {
        view.setup.renderer.stdin.emit('data', Buffer.from(text));
      });
      await view.press(KEY.enter);
    },
  };
}

const header = (page: string, state: string, columns: number) => {
  const left = ` ${APP_MARK} ${APP_NAME}  ›  ${page}`;
  return `${left}${' '.repeat(Math.max(1, columns - 1 - [...left].length - [...state].length))}${state}`;
};

describe('the Agent page', () => {
  for (const language of ['en', 'fr'] as const) {
    for (const [columns, rows] of [[80, 24], [120, 40]] as const) {
      test('actions keep the draft and the original target ' + language + ' ' + columns, async () => {
        const app = await agent({ columns, rows, settings: { language, symbols: 'ascii' } });
        const t = translator(language);
        const actions = '\u0010';
        const screen = () => app.lines().join('\n');
        await app.press(...'draft', actions, ...'zzzz');
        expect(screen()).toContain(t('actions.empty'));
        await app.press(KEY.escape);
        expect(screen()).toContain('draft');
        await app.press(actions, KEY.enter);
        await app.play(300);
        await app.press(actions, ...t('actions.failure').toLowerCase(), KEY.enter);
        await app.press(...'next', actions, ...t('actions.resume').toLowerCase(), KEY.enter);
        await app.play(9000);
        expect(screen()).toContain(t('agent.waitingApproval'));
        await app.press('n');
        await app.play(3000);
        expect(screen()).toContain('next');
      });
    }
  }
  test('comes second in the pane', () => {
    expect(PAGES[1]?.id).toBe('agent');
  });

  test('is drawn at 80 × 24, waiting for an approval, as docs/tui-agent.md draws it', async () => {
    const app = await agent();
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
    expect(app.lines()).toEqual([
      header('Agent', 'dark · English', 80),
      `┌─ Pages ${'─'.repeat(10)}┐┌${'─'.repeat(58)}┐`,
      ...content.map((line, i) => `${pane(i + 1)}│ ${line.padEnd(56)} │`),
      `└${'─'.repeat(18)}┘└${'─'.repeat(58)}┘`,
      ' ←→ choose  Enter answer  y once  a always  n deny  ? help',
    ]);
  });

  test('is drawn at 120 × 40, while the second answer arrives, as docs/tui-agent.md draws it', async () => {
    const app = await agent({ columns: 120, rows: 40 });
    await app.send(MESSAGE);
    await app.play(9000);
    await app.press('y');
    await app.play(20_000);
    // From the conversation, unfold the reasoning and the edit_file call; then back to the composer.
    await app.press(KEY.tab, KEY.up, KEY.up, KEY.up, KEY.enter, KEY.down, KEY.down, KEY.enter, KEY.tab);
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
    expect(app.lines()).toEqual([
      header('Agent', 'dark · English', 120),
      `┌─ Pages ${'─'.repeat(16)}┐┌${'─'.repeat(92)}┐`,
      ...content.map((line, i) => `${pane(i)}│ ${line.padEnd(90)} │`),
      `└${'─'.repeat(24)}┘└${'─'.repeat(92)}┘`,
      ' Esc stop  Tab conversation  PgUp PgDn scroll  Ctrl+B pane  ? help',
    ]);
  });

  test('fits 60 × 20, the composer at the bottom and the approval in view', async () => {
    const app = await agent({ columns: 60, rows: 20 });
    await app.send(MESSAGE);
    await app.play(9000);
    const shown = app.lines();
    expect(shown.length).toBe(20);
    expect(shown.every((l) => [...l].length <= 60)).toBe(true);
    expect(shown.slice(15, 19)).toEqual([
      `│ ${'─'.repeat(56)} │`,
      `│ ${'> Waiting for your answer…'.padEnd(56)} │`,
      `│ ${'  demo-model · 12.4k / 200k (6%) · waiting for approval'.padEnd(56)} │`,
      `└${'─'.repeat(58)}┘`,
    ]);
    expect(app.frame()).toMatch(/│ {3}│ \[ Allow once \] {2}\[ Always allow \] {2}\[ Deny \] {7}│ {3}│/);
    // The card ends just above the composer: the conversation follows its latest line.
    expect(app.frame()).toMatch(/└─+┘ {3}│\n│ ─+ │/);
  });
});

describe('a path by keyboard', () => {
  test('sends a message, plays the demo, answers the approval with y, and takes text again', async () => {
    const app = await agent();
    // The composer has the focus when the page opens.
    expect(app.status()).toMatch(/^ Enter send {2}Ctrl\+J new line {2}Tab conversation/);

    // q, the digits and ? are text while a message is written.
    await app.press('q', '3', '?');
    expect(app.frame()).toMatch(/> q3\?/);
    expect(app.exits.length).toBe(0);
    expect(app.lines()[0]).toMatch(/Agent/);
    await app.press(KEY.backspace, KEY.backspace, KEY.backspace);

    await app.send(MESSAGE);
    expect(app.status()).toMatch(/^ Esc stop {2}Tab conversation {2}PgUp PgDn scroll/);
    expect(app.frame()).toMatch(/demo-model · thinking…/);
    await app.play(9000);
    // The approval takes the focus.
    expect(app.status()).toMatch(/^ ←→ choose {2}Enter answer {2}y once/);

    await app.press('y');
    expect(app.frame()).not.toMatch(/Allow edit_file\?/);
    // The focus goes back to the composer, which waits for the answer to end.
    expect(app.status()).toMatch(/^ Esc stop/);
    await app.play(20_000);
    // At 80 columns the summary gives way to the counts and the note.
    expect(app.frame()).toMatch(/✓ edit_file {2}src\/settings… {2}\+1 -1 allowed once · 0\.1 s/);
    expect(app.frame()).toMatch(/Done: `Settings\.theme` is now a `Theme`/);
    expect(app.frame()).toMatch(/demo-model · 15\.1k \/ 200k \(8%\) · ready/);
    expect(app.status()).toMatch(/^ Enter send/);

    // The composer takes text again.
    await app.press('o', 'k');
    expect(app.frame()).toMatch(/> ok/);
  });

  test('brings back the last message with ↑ in an empty composer', async () => {
    const app = await agent();
    await app.send(MESSAGE);
    await app.press(KEY.escape);
    await app.press(KEY.up);
    expect(app.frame()).toMatch(new RegExp(`> ${escaped(MESSAGE)}`));
  });

  test('goes between the composer and the conversation with Tab, and back to the pane with Esc', async () => {
    const app = await agent();
    await app.press(KEY.tab);
    expect(app.status()).toMatch(/^ ↑↓ move {2}Enter fold {2}PgUp PgDn scroll {2}End latest {2}Tab composer/);
    await app.press(KEY.tab);
    // Tab never goes to the pane from the page.
    expect(app.status()).toMatch(/^ Enter send/);
    await app.press(KEY.shiftTab, KEY.escape);
    expect(app.status()).toMatch(/^ ↑↓ move {2}Enter open/);
  });

  test('gives the focus to the conversation or the composer with a click', async () => {
    const app = await agent();
    await app.click(40, 5);
    expect(app.status()).toMatch(/^ ↑↓ move {2}Enter fold/);
    await app.click(40, 20);
    expect(app.status()).toMatch(/^ Enter send/);
  });

  test('answers an approval with a click on a choice, and gives the focus back to the composer', async () => {
    const app = await agent();
    await app.send(MESSAGE);
    await app.play(9000);
    // [ Deny ] on the card's line of choices, the 16th line of the screen.
    expect(app.lines()[15]).toMatch(/\[ Deny \]/);
    await app.click(app.lines()[15]!.indexOf('[ Deny ]') + 2, 15);
    await app.play(2000);
    expect(app.frame()).toMatch(/– edit_file {2}src\/settings\.rs {2}\+1 -1 +denied/);
    expect(app.status()).toMatch(/^ Enter send/);
  });

  test('keeps the conversation, and the demo going, while another page is open', async () => {
    const app = await agent();
    await app.send(MESSAGE);
    await app.press(KEY.tab, homeNumber);
    expect(app.lines()[0]).toMatch(/Home/);
    await app.play(9000);
    await app.press(agentNumber);
    expect(app.frame()).toMatch(new RegExp(escaped(MESSAGE)));
    expect(app.frame()).toMatch(/Allow edit_file\?/);
    // The approval takes the focus when the page opens again.
    expect(app.status()).toMatch(/^ ←→ choose/);
  });
});

describe('stopping and answering', () => {
  test('Esc stops the answer in progress, and the composer takes text again', async () => {
    const app = await agent();
    await app.send(MESSAGE);
    await app.play(1500);
    expect(app.frame()).toMatch(/Thinking… [01] s/);
    await app.press(KEY.escape);
    expect(app.frame()).toMatch(/Stopped\./);
    expect(app.frame()).toMatch(/demo-model · stopped/);
    expect(app.status()).toMatch(/^ Enter send/);
    await app.play(20_000);
    // Nothing comes after the stop.
    expect(app.frame()).not.toMatch(/I'll rename the module/);
  });

  test('Esc at an approval stops the answer: the tool call is cancelled', async () => {
    const app = await agent();
    await app.send(MESSAGE);
    await app.play(9000);
    await app.press(KEY.escape);
    expect(app.frame()).toMatch(/– edit_file {2}src\/settings\.rs {2}\+1 -1/);
    expect(app.frame()).toMatch(/demo-model · 12\.4k \/ 200k \(6%\) · stopped/);
    expect(app.status()).toMatch(/^ Enter send/);
  });

  test('Deny cancels the call and closes the turn', async () => {
    const app = await agent();
    await app.send(MESSAGE);
    await app.play(9000);
    await app.press('n');
    await app.play(2000);
    expect(app.frame()).toMatch(/– edit_file {2}src\/settings\.rs {2}\+1 -1 +denied/);
    expect(app.frame()).toMatch(/– Rename it/);
    expect(app.frame()).toMatch(/· ready/);
    expect(app.status()).toMatch(/^ Enter send/);
  });

  test('Always allow spares the second question, until the app closes', async () => {
    const app = await agent();
    await app.send(MESSAGE);
    await app.play(9000);
    await app.press(KEY.right, KEY.enter);
    await app.play(20_000);
    expect(app.frame()).toMatch(/✓ edit_file {2}src\/settin… {2}\+1 -1 always allowed · 0\.1 s/);
    await app.send('Show me the new type.');
    for (let i = 0; i < 40; i++) {
      await app.play(250);
      // No card, and no question in the status bar.
      expect(app.frame()).not.toMatch(/Allow edit_file\?/);
      expect(app.status()).not.toMatch(/y once/);
    }
    expect(app.frame()).toMatch(/✓ edit_file {2}src\/theme\.… {2}\+1 -0 always allowed · 0\.1 s/);
    expect(app.frame()).toMatch(/· ready/);
  });
});

describe('the conversation', () => {
  test('follows the latest line, lets go when scrolled up, says what is new, and comes back with End', async () => {
    const app = await agent();
    await app.send(MESSAGE);
    await app.play(9000);
    await app.press('y');
    await app.play(20_000);
    await app.send('Show me the new type.');
    await app.play(1500);
    // It follows the answer as it grows; the first message is above the view.
    expect(app.frame()).toMatch(/It is an enum with the three choices/);
    expect(app.frame()).not.toMatch(new RegExp(escaped(MESSAGE)));

    await app.press(KEY.tab, KEY.pageUp);
    expect(app.frame()).toMatch(/Plan 3\/3/);
    expect(app.frame()).not.toMatch(/↓ new/);
    await app.play(2000);
    // The mark sits in the bottom right corner of the conversation.
    expect(app.frame()).toMatch(/↓ new │/);

    await app.press(KEY.end);
    expect(app.frame()).not.toMatch(/↓ new/);
    expect(app.frame()).toMatch(/pub enum Theme \{/);
  });

  test('scrolls with the wheel too, and follows again once back at the bottom', async () => {
    const app = await agent({ columns: 60, rows: 20 });
    await app.send(MESSAGE);
    await app.play(9000);
    await app.press('y');
    await app.play(20_000);
    expect(app.frame()).not.toMatch(new RegExp(escaped(MESSAGE)));
    for (let i = 0; i < 10; i++) await app.wheel(30, 6, 'up');
    expect(app.frame()).toMatch(new RegExp(escaped(MESSAGE)));
    for (let i = 0; i < 20; i++) await app.wheel(30, 6, 'down');
    await app.send('Show me the new type.');
    await app.play(1500);
    expect(app.frame()).toMatch(/It is an enum with the three choices/);
    expect(app.frame()).not.toMatch(/↓ new/);
  });
});

describe('in French', () => {
  test('every label of the page changes with the language', async () => {
    const app = await agent({ settings: { language: 'fr' } });
    expect(app.frame()).toMatch(/> {2}Écrivez un message/);
    expect(app.status()).toMatch(/^ Entrée envoyer {2}Ctrl\+J nouvelle ligne/);
    await app.send(MESSAGE);
    await app.play(9000);
    const frame = app.frame();
    for (const text of ['Vous', 'Assistant', '▸ Réflexion de 4 s', 'Plan 1/3', '┌ Autoriser edit_file ? ', ' risque faible ─┐', '[ Autoriser une fois ]', '> En attente de votre réponse…']) {
      expect(frame).toContain(text);
    }
    expect(frame).toMatch(/demo-model · 12,4k \/ 200k \(6 %\) · attend votre accord/);
    expect(app.status()).toMatch(/^ ←→ choisir {2}Entrée répondre {2}y une fois {2}a toujours {2}n refuser/);
  });
});
