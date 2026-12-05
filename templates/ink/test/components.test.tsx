// The base components, alone: how each is drawn and how it answers the keyboard.

import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { cleanup } from 'ink-testing-library';
import { useState } from 'react';
import { Button } from '../src/components/button.js';
import { Checkbox } from '../src/components/checkbox.js';
import { Choice } from '../src/components/choice.js';
import { Dialog } from '../src/components/dialog.js';
import { ProgressBar } from '../src/components/progress-bar.js';
import { Select } from '../src/components/select.js';
import { SelectList } from '../src/components/select-list.js';
import { Spinner } from '../src/components/spinner.js';
import { Table } from '../src/components/table.js';
import { Tabs } from '../src/components/tabs.js';
import { TextField } from '../src/components/text-field.js';
import { Toast, useToast } from '../src/components/toast.js';
import { T } from '../src/ui.js';
import { KEY, lines, press, renderUi, wait } from './helpers.js';

afterEach(cleanup);

describe('selectable list', () => {
  function List({ onSubmit, focused = true }: { onSubmit?: (i: number) => void; focused?: boolean }) {
    const [selected, setSelected] = useState(0);
    return <SelectList items={['Inbox', 'Today', 'Upcoming']} selected={selected} onChange={setSelected} onSubmit={onSubmit} focused={focused} width={14} />;
  }

  it('marks the selected row with the pointer', () => {
    assert.deepEqual(lines(renderUi(<List />).frame()), ['▸ Inbox', '  Today', '  Upcoming']);
    assert.deepEqual(lines(renderUi(<List />, { ascii: true }).frame()), ['> Inbox', '  Today', '  Upcoming']);
  });

  it('moves with ↑↓ and k j, and chooses with Enter', async () => {
    const chosen: number[] = [];
    const { frame, stdin } = renderUi(<List onSubmit={(i) => chosen.push(i)} />);
    await press(stdin, KEY.down, 'j', 'j');
    assert.deepEqual(lines(frame()), ['  Inbox', '  Today', '▸ Upcoming'], 'stops at the last row');
    await press(stdin, 'k', KEY.enter);
    assert.deepEqual(chosen, [1]);
    await press(stdin, KEY.home, KEY.space);
    assert.deepEqual(chosen, [1, 0]);
  });

  it('does not move without the focus', async () => {
    const { frame, stdin } = renderUi(<List focused={false} />);
    await press(stdin, KEY.down);
    assert.match(frame(), /▸ Inbox/);
  });

  it('scrolls a list longer than its height with the selection', async () => {
    function Long() {
      const [selected, setSelected] = useState(0);
      return <SelectList items={['a', 'b', 'c', 'd', 'e']} selected={selected} onChange={setSelected} focused width={6} height={2} />;
    }
    const { frame, stdin } = renderUi(<Long />);
    assert.deepEqual(lines(frame()), ['▸ a', '  b']);
    await press(stdin, KEY.end);
    assert.deepEqual(lines(frame()), ['  d', '▸ e']);
  });
});

describe('table', () => {
  function Files({ onSubmit }: { onSubmit?: (i: number) => void }) {
    const [selected, setSelected] = useState(0);
    return (
      <Table
        columns={[{ title: 'Name', width: 10 }, { title: 'Size', width: 6, align: 'right' }]}
        rows={[{ cells: ['report.pdf', '120 KB'] }, { cells: ['a-very-long-name.txt', '4 KB'], tones: [undefined, 'text-muted'] }]}
        selected={selected}
        onChange={setSelected}
        onSubmit={onSubmit}
        focused
      />
    );
  }

  it('draws a header, a rule and the rows, cutting what does not fit', () => {
    assert.deepEqual(lines(renderUi(<Files />).frame()), ['  Name          Size', '─'.repeat(20), '▸ report.pdf  120 KB', '  a-very-lo…    4 KB']);
  });

  it('moves the selected row with ↑↓ and chooses it with Enter', async () => {
    const chosen: number[] = [];
    const { frame, stdin } = renderUi(<Files onSubmit={(i) => chosen.push(i)} />);
    await press(stdin, KEY.down, KEY.enter);
    assert.match(lines(frame())[3]!, /^▸ a-very/);
    assert.deepEqual(chosen, [1]);
    await press(stdin, KEY.up);
    assert.match(lines(frame())[2]!, /^▸ report/);
  });
});

describe('text field', () => {
  function Field({ focused = true, onSubmit }: { focused?: boolean; onSubmit?: (v: string) => void }) {
    const [value, setValue] = useState('');
    return <TextField value={value} onChange={setValue} onSubmit={onSubmit} placeholder="Type your name" focused={focused} width={20} />;
  }

  it('shows its placeholder while empty and without the focus', () => {
    assert.equal(lines(renderUi(<Field focused={false} />).frame())[0], ' Type your name');
  });

  it('takes every printable key, q and digits included, and edits at the cursor', async () => {
    const submitted: string[] = [];
    const { frame, stdin } = renderUi(<Field onSubmit={(v) => submitted.push(v)} />);
    await press(stdin, 'q', '1', '?', 'x');
    assert.match(frame(), /^ q1\?x/);
    await press(stdin, KEY.backspace, KEY.left, KEY.left, 'A', KEY.end, '!');
    assert.match(frame(), /^ qA1\?!/);
    await press(stdin, KEY.home, KEY.right, KEY.backspace);
    assert.match(frame(), /^ A1\?!/);
    await press(stdin, KEY.enter);
    assert.deepEqual(submitted, ['A1?!']);
  });

  it('keeps the cursor in view when the text is longer than the field', async () => {
    const { frame, stdin } = renderUi(<Field />);
    await press(stdin, 'abcdefghijklmnopqrstuvwxyz');
    assert.equal(frame().trimEnd(), ' jklmnopqrstuvwxyz');
  });
});

describe('checkbox', () => {
  function Box({ ascii = false }: { ascii?: boolean }) {
    const [checked, setChecked] = useState(false);
    return <Checkbox checked={checked} onChange={setChecked} label={ascii ? 'ASCII' : 'Send me the notes'} focused />;
  }

  it('ticks and unticks with Space or Enter', async () => {
    const { frame, stdin } = renderUi(<Box />);
    assert.equal(frame(), '[ ] Send me the notes');
    await press(stdin, KEY.space);
    assert.equal(frame(), '[✓] Send me the notes');
    await press(stdin, KEY.enter);
    assert.equal(frame(), '[ ] Send me the notes');
  });

  it('draws its check with [x] in ASCII', async () => {
    const { frame, stdin } = renderUi(<Box ascii />, { ascii: true });
    await press(stdin, KEY.space);
    assert.equal(frame(), '[x] ASCII');
  });
});

describe('tabs', () => {
  function Three() {
    const [selected, setSelected] = useState(0);
    return (
      <>
        <Tabs tabs={['Lists', 'Inputs', 'Feedback']} selected={selected} onChange={setSelected} focused />
        <T>{`open: ${selected}`}</T>
      </>
    );
  }

  it('change the open tab with ← → (and wrap around), Home and End', async () => {
    const { frame, stdin } = renderUi(<Three />);
    assert.deepEqual(lines(frame()), [' Lists   Inputs   Feedback', 'open: 0']);
    await press(stdin, KEY.right, 'l');
    assert.match(frame(), /open: 2/);
    await press(stdin, KEY.right);
    assert.match(frame(), /open: 0/);
    await press(stdin, KEY.left, 'h');
    assert.match(frame(), /open: 1/);
    await press(stdin, KEY.end);
    assert.match(frame(), /open: 2/);
  });
});

describe('dialog', () => {
  it('draws a framed box with its title, its body and its buttons', () => {
    const { frame } = renderUi(
      <Dialog title="Delete the draft?" width={40} actions={['Cancel', 'Delete']} danger={1} onCancel={() => undefined}>
        <T>This cannot be undone.</T>
      </Dialog>,
    );
    assert.deepEqual(lines(frame()), [
      '┌ Delete the draft? ───────────────────┐',
      '│                                      │',
      '│ This cannot be undone.               │',
      '│                                      │',
      '│               [ Cancel ]  [ Delete ] │',
      '│                                      │',
      '└──────────────────────────────────────┘',
    ]);
  });

  it('moves between buttons with ← → or Tab, confirms with Enter, cancels with Esc', async () => {
    const events: string[] = [];
    const { stdin } = renderUi(
      <Dialog title="Delete?" width={40} actions={['Cancel', 'Delete']} onChoose={(i) => events.push(`choose ${i}`)} onCancel={() => events.push('cancel')}>
        <T>Sure?</T>
      </Dialog>,
    );
    await press(stdin, KEY.enter);
    await press(stdin, KEY.right, KEY.enter);
    await press(stdin, KEY.tab, KEY.space);
    await press(stdin, KEY.escape);
    assert.deepEqual(events, ['choose 0', 'choose 1', 'choose 0', 'cancel']);
  });
});

describe('progress bar', () => {
  it('fills its track in proportion to its value, with the percentage', () => {
    assert.equal(renderUi(<ProgressBar value={0.6} width={25} />).frame(), `${'█'.repeat(12)}${'░'.repeat(8)}  60%`);
    assert.equal(renderUi(<ProgressBar value={1.4} width={15} />).frame(), `${'█'.repeat(10)} 100%`);
    assert.equal(renderUi(<ProgressBar value={0.5} width={15} />, { ascii: true }).frame(), `#####-----  50%`);
  });
});

describe('spinner', () => {
  it('turns while active and shows its label alone when stopped', async () => {
    const running = renderUi(<Spinner label="Working…" interval={20} />);
    const first = running.frame();
    assert.match(first, /^[⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏] Working…$/);
    await wait(120);
    assert.notEqual(running.frame(), first);
    assert.equal(renderUi(<Spinner label="Stopped" active={false} />).frame(), '  Stopped');
  });
});

describe('notification', () => {
  it('shows its message in a framed box', () => {
    assert.deepEqual(lines(renderUi(<Toast message="Saved." maxWidth={30} />).frame()), ['┌────────┐', '│ Saved. │', '└────────┘']);
  });

  it('goes away by itself, and a new one replaces it', async () => {
    function Notifier() {
      const { toast, notify } = useToast(80);
      return (
        <>
          <Button label="Notify" onPress={() => notify('Saved.')} focused />
          {toast ? <Toast message={toast.message} maxWidth={30} /> : null}
        </>
      );
    }
    const { frame, stdin } = renderUi(<Notifier />);
    await press(stdin, KEY.enter);
    assert.match(frame(), /│ Saved\. │/);
    await wait(150);
    assert.doesNotMatch(frame(), /Saved/);
  });
});

describe('the controls of the settings', () => {
  it('radio buttons change with ← → and Enter', async () => {
    function Theme() {
      const [value, setValue] = useState<'system' | 'dark' | 'light'>('system');
      const options = [
        { value: 'system', label: 'System' },
        { value: 'dark', label: 'Dark' },
        { value: 'light', label: 'Light' },
      ] as const;
      return <Choice options={options} value={value} onChange={setValue} focused />;
    }
    const { frame, stdin } = renderUi(<Theme />);
    assert.equal(frame(), '(•) System   ( ) Dark   ( ) Light');
    await press(stdin, KEY.right, KEY.right, KEY.right);
    assert.equal(frame(), '( ) System   ( ) Dark   (•) Light', 'stops at the last');
    await press(stdin, KEY.enter);
    assert.equal(frame(), '(•) System   ( ) Dark   ( ) Light', 'Enter goes round');
  });

  it('a drop-down value steps through its choices', async () => {
    function Language() {
      const [value, setValue] = useState<'en' | 'fr'>('en');
      return <Select options={[{ value: 'en', label: 'English' }, { value: 'fr', label: 'Français' }]} value={value} onChange={setValue} focused width={10} />;
    }
    const { frame, stdin } = renderUi(<Language />);
    assert.equal(frame(), '[ English    ▾ ]');
    await press(stdin, KEY.right);
    assert.equal(frame(), '[ Français   ▾ ]');
    await press(stdin, KEY.left);
    assert.equal(frame(), '[ English    ▾ ]');
  });

  it('a button is pressed with Enter or Space', async () => {
    let pressed = 0;
    const { frame, stdin } = renderUi(<Button label="Restore the defaults" onPress={() => pressed++} focused />);
    assert.equal(frame(), '[ Restore the defaults ]');
    await press(stdin, KEY.enter, KEY.space, 'x');
    assert.equal(pressed, 2);
  });
});
