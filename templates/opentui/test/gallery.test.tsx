// The Components page (module gallery): each of the nine base components is shown and works with the keyboard.

import { afterEach, describe, expect, test } from 'bun:test';
import { cleanup, KEY, renderApp } from './helpers.tsx';

afterEach(cleanup);

/** The page, with the focus on its tabs. */
async function gallery() {
  const app = await renderApp({ initialPage: 'components' });
  await app.press(KEY.tab);
  return { ...app, status: () => app.lines().at(-1)! };
}

describe('the Components page', () => {
  test('shows the nine base components across its tabs', async () => {
    const app = await gallery();
    // 1 tabs, 2 selectable list, 3 table
    expect(app.frame()).toMatch(/ Lists {3}Inputs {3}Feedback/);
    expect(app.frame()).toMatch(/Selectable list[\s│]+▸ Inbox/);
    expect(app.frame()).toMatch(/Name +Size +Status/);
    await app.press(KEY.right);
    // 4 text field, 5 checkbox
    expect(app.frame()).toMatch(/Text field[\s│]+Type your name/);
    expect(app.frame()).toContain('[✓] Send me the release notes');
    await app.press(KEY.right);
    // 6 progress bar, 7 spinner, 8 notification, 9 dialog
    expect(app.frame()).toMatch(/█+░+ +60%/);
    expect(app.frame()).toMatch(/[⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏] Working…/);
    expect(app.frame()).toContain('[ Show a notification ]');
    await app.press(KEY.pageDown);
    expect(app.frame()).toContain('[ Delete the draft… ]');
  });

  test('goes from one control to the next with Tab, the status bar following', async () => {
    const app = await gallery();
    expect(app.status()).toContain('←→ switch');
    await app.press(KEY.tab);
    expect(app.status()).toMatch(/↑↓ move {2}Enter choose/);
    await app.press(KEY.tab);
    expect(app.status()).toMatch(/↑↓ move {2}Enter choose/);
    await app.press(KEY.tab);
    expect(app.status()).toContain('Enter open');
  });

  test('the list and the table move with ↑↓ and choose with Enter', async () => {
    const app = await gallery();
    await app.press(KEY.tab, KEY.down, KEY.enter);
    expect(app.frame()).toContain('▸ Today');
    expect(app.frame()).toContain('Opened: Today');
    await app.press(KEY.tab, KEY.down, KEY.down, KEY.enter);
    expect(app.frame()).toContain('▸ photo.png');
    expect(app.frame()).toContain('Opened: photo.png');
  });

  test('the text field takes q, digits and ? as text, and Enter greets', async () => {
    const app = await gallery();
    await app.press(KEY.right, KEY.tab, 'A', 'd', 'a', ' ', 'q', '2', '?');
    expect(app.exits.length).toBe(0);
    expect(app.lines()[0]).toContain('Components');
    expect(app.frame()).not.toContain('┌ Keys ─');
    expect(app.status()).toContain('type to edit');
    await app.press(KEY.enter);
    expect(app.frame()).toContain('Hello, Ada q2?!');
    // Tab and Esc leave the field; q is then the shell's again.
    await app.press(KEY.escape, 'q');
    expect(app.exits.length).toBe(1);
  });

  test('the checkbox ticks with Space', async () => {
    const app = await gallery();
    await app.press(KEY.right, KEY.tab, KEY.tab, KEY.space);
    expect(app.frame()).toContain('[ ] Send me the release notes');
  });

  test('the progress bar changes with ← →, the spinner turns, stops and starts with Space', async () => {
    const app = await gallery();
    await app.press(KEY.right, KEY.right, KEY.tab, KEY.right, KEY.right);
    expect(app.frame()).toContain('80%');
    await app.press(KEY.left);
    expect(app.frame()).toContain('70%');
    const mark = () => /([⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏]) Working…/.exec(app.frame())?.[1];
    const before = mark();
    await app.advance(100);
    expect(mark()).not.toBe(before);
    await app.press(KEY.tab, KEY.space);
    expect(app.frame()).toContain('Stopped; Space starts it again.');
    await app.press(KEY.space);
    expect(app.frame()).toContain('Working…');
  });

  test('the notification shows and goes away by itself', async () => {
    const app = await gallery();
    await app.press(KEY.right, KEY.right, KEY.tab, KEY.tab, KEY.tab, KEY.enter);
    expect(app.frame()).toContain('Saved. This notice goes away by itself.');
    await app.advance(2900);
    expect(app.frame()).toContain('Saved. This notice goes away by itself.');
    await app.advance(100);
    expect(app.frame()).not.toContain('Saved. This notice');
  });

  test('the dialog asks for a confirmation: Esc keeps, Delete deletes', async () => {
    const app = await gallery();
    await app.press(KEY.right, KEY.right, KEY.tab, KEY.tab, KEY.tab, KEY.tab, KEY.enter);
    expect(app.frame()).toContain('┌ Delete the draft? ─');
    expect(app.frame()).toMatch(/\[ Cancel \] {2}\[ Delete \]/);
    expect(app.status()).toMatch(/←→ choose {2}Enter confirm {2}Esc cancel/);
    await app.press('q', '1');
    expect(app.frame()).toContain('┌ Delete the draft? ─');
    await app.press(KEY.escape);
    expect(app.frame()).not.toContain('┌ Delete the draft? ─');
    expect(app.frame()).toContain('The draft is kept.');
    await app.press(KEY.enter, KEY.right, KEY.enter);
    expect(app.frame()).toContain('Draft deleted.');
  });

  test('a click works a control and gives it the focus', async () => {
    const app = await gallery();
    const tabs = app.lines().findIndex((l) => l.includes('Inputs'));
    await app.click(app.lines()[tabs]!.indexOf('Inputs'), tabs);
    expect(app.frame()).toContain('Text field');
    const box = app.lines().findIndex((l) => l.includes('[✓]'));
    await app.click(app.lines()[box]!.indexOf('[✓]') + 1, box);
    expect(app.frame()).toContain('[ ] Send me the release notes');
    expect(app.status()).toContain('Space tick');
  });
});
