// The Components page (module gallery): each of the nine base components is shown and works with the keyboard.

import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { cleanup } from 'ink-testing-library';
import { KEY, lines, press, renderApp, wait } from './helpers.js';

afterEach(cleanup);

/** The page, with the focus on its tabs. */
async function gallery() {
  const view = renderApp({ initialPage: 'components' });
  await press(view.stdin, KEY.tab);
  return { ...view, status: () => lines(view.frame()).at(-1)! };
}

describe('the Components page', () => {
  it('shows the nine base components across its tabs', async () => {
    const { frame, stdin } = await gallery();
    assert.match(frame(), / Lists {3}Inputs {3}Feedback/, 'tabs');
    assert.match(frame(), /Selectable list[\s│]+▸ Inbox/, 'selectable list');
    assert.match(frame(), /Name +Size +Status/, 'table');
    await press(stdin, KEY.right);
    assert.match(frame(), /Text field[\s│]+Type your name/, 'text field');
    assert.match(frame(), /\[✓\] Send me the release notes/, 'checkbox');
    await press(stdin, KEY.right);
    assert.match(frame(), /█+░+ +60%/, 'progress bar');
    assert.match(frame(), /[⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏] Working…/, 'spinner');
    assert.match(frame(), /\[ Show a notification \]/, 'notification');
    assert.match(frame(), /\[ Delete the draft… \]/, 'dialog');
  });

  it('goes from one control to the next with Tab, the status bar following', async () => {
    const { stdin, status } = await gallery();
    assert.match(status(), /←→ switch/);
    await press(stdin, KEY.tab);
    assert.match(status(), /↑↓ move {2}Enter choose/);
    await press(stdin, KEY.tab);
    assert.match(status(), /↑↓ move {2}Enter choose/);
    await press(stdin, KEY.tab);
    assert.match(status(), /Enter open/, 'back to the pane');
  });

  it('the list and the table move with ↑↓ and choose with Enter', async () => {
    const { frame, stdin } = await gallery();
    await press(stdin, KEY.tab, KEY.down, KEY.enter);
    assert.match(frame(), /▸ Today/);
    assert.match(frame(), /Opened: Today/);
    await press(stdin, KEY.tab, KEY.down, KEY.down, KEY.enter);
    assert.match(frame(), /▸ photo\.png/);
    assert.match(frame(), /Opened: photo\.png/);
  });

  it('the text field takes q, digits and ? as text, and Enter greets', async () => {
    const { frame, stdin, exits } = await gallery();
    await press(stdin, KEY.right, KEY.tab, 'A', 'd', 'a', ' ', 'q', '2', '?');
    assert.equal(exits.length, 0, 'q did not quit');
    assert.match(lines(frame())[0]!, /Components/, '2 did not change the page');
    assert.match(lines(frame()).at(-1)!, /type to edit/);
    await press(stdin, KEY.enter);
    assert.match(frame(), /Hello, Ada q2\?!/);
  });

  it('the checkbox ticks with Space', async () => {
    const { frame, stdin } = await gallery();
    await press(stdin, KEY.right, KEY.tab, KEY.tab, KEY.space);
    assert.match(frame(), /\[ \] Send me the release notes/);
  });

  it('the progress bar changes with ← →, the spinner stops and starts with Space', async () => {
    const { frame, stdin } = await gallery();
    await press(stdin, KEY.right, KEY.right, KEY.tab, KEY.right, KEY.right);
    assert.match(frame(), /80%/);
    await press(stdin, KEY.left);
    assert.match(frame(), /70%/);
    await press(stdin, KEY.tab, KEY.space);
    assert.match(frame(), /Stopped; Space starts it again\./);
    await press(stdin, KEY.space);
    assert.match(frame(), /Working…/);
  });

  it('the notification shows and goes away by itself', async () => {
    const { frame, stdin } = await gallery();
    await press(stdin, KEY.right, KEY.right, KEY.tab, KEY.tab, KEY.tab, KEY.enter);
    assert.match(frame(), /Saved\. This notice goes away by itself\./);
    await wait(3200);
    assert.doesNotMatch(frame(), /Saved\. This notice/);
  });

  it('the dialog asks for a confirmation: Esc keeps, Delete deletes', async () => {
    const { frame, stdin, status } = await gallery();
    await press(stdin, KEY.right, KEY.right, KEY.tab, KEY.tab, KEY.tab, KEY.tab, KEY.enter);
    assert.match(frame(), /┌ Delete the draft\? ─/);
    assert.match(frame(), /\[ Cancel \] {2}\[ Delete \]/);
    assert.match(status(), /←→ choose {2}Enter confirm {2}Esc cancel/);
    await press(stdin, 'q', '1');
    assert.match(frame(), /┌ Delete the draft\? ─/, 'the dialog keeps the keyboard');
    await press(stdin, KEY.escape);
    assert.doesNotMatch(frame(), /┌ Delete the draft\? ─/);
    assert.match(frame(), /The draft is kept\./);
    await press(stdin, KEY.enter, KEY.right, KEY.enter);
    assert.match(frame(), /Draft deleted\./);
  });
});
