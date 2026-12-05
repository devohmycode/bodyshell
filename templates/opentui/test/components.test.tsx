// The base components, alone: how each is drawn and how it answers the keyboard and the mouse.

import { afterEach, describe, expect, test } from 'bun:test';
import { useState } from 'react';
import { Button } from '../src/components/button.tsx';
import { Checkbox } from '../src/components/checkbox.tsx';
import { Choice } from '../src/components/choice.tsx';
import { Dialog } from '../src/components/dialog.tsx';
import { ProgressBar } from '../src/components/progress-bar.tsx';
import { Select } from '../src/components/select.tsx';
import { SelectList } from '../src/components/select-list.tsx';
import { Spinner } from '../src/components/spinner.tsx';
import { Table } from '../src/components/table.tsx';
import { Tabs } from '../src/components/tabs.tsx';
import { TextField } from '../src/components/text-field.tsx';
import { Toast, useToast } from '../src/components/toast.tsx';
import { describeColor, INVERSE } from '../src/theme/palette.ts';
import { T } from '../src/ui.tsx';
import { cleanup, KEY, renderUi } from './helpers.tsx';

afterEach(cleanup);

describe('selectable list', () => {
  function List({ onSubmit, focused = true }: { onSubmit?: (i: number) => void; focused?: boolean }) {
    const [selected, setSelected] = useState(0);
    return <SelectList items={['Inbox', 'Today', 'Upcoming']} selected={selected} onChange={setSelected} onSubmit={onSubmit} focused={focused} width={14} />;
  }

  test('marks the selected row with the pointer', async () => {
    expect((await renderUi(<List />)).lines()).toEqual(['▸ Inbox', '  Today', '  Upcoming']);
    expect((await renderUi(<List />, { ascii: true })).lines()).toEqual(['> Inbox', '  Today', '  Upcoming']);
  });

  test('moves with ↑↓ and k j, and chooses with Enter', async () => {
    const chosen: number[] = [];
    const view = await renderUi(<List onSubmit={(i) => chosen.push(i)} />);
    await view.press(KEY.down, 'j', 'j');
    expect(view.lines()).toEqual(['  Inbox', '  Today', '▸ Upcoming']);
    await view.press('k', KEY.enter);
    expect(chosen).toEqual([1]);
    await view.press(KEY.home, KEY.space);
    expect(chosen).toEqual([1, 0]);
  });

  test('does not move without the focus, but a click selects a row', async () => {
    const view = await renderUi(<List focused={false} />);
    await view.press(KEY.down);
    expect(view.frame()).toContain('▸ Inbox');
    await view.click(3, 2);
    expect(view.lines()).toEqual(['  Inbox', '  Today', '▸ Upcoming']);
  });

  test('scrolls a list longer than its height with the selection', async () => {
    function Long() {
      const [selected, setSelected] = useState(0);
      return <SelectList items={['a', 'b', 'c', 'd', 'e']} selected={selected} onChange={setSelected} focused width={6} height={2} />;
    }
    const view = await renderUi(<Long />);
    expect(view.lines()).toEqual(['▸ a', '  b']);
    await view.press(KEY.end);
    expect(view.lines()).toEqual(['  d', '▸ e']);
  });

  test('shows the selected row in reverse video where colours are missing, on the accent colour where they are not', async () => {
    const plain = (await renderUi(<List />)).spans().lines[0]!.spans[0]!;
    expect(plain.attributes & INVERSE).toBe(INVERSE);
    const rich = (await renderUi(<List />, { depth: 'truecolor' })).spans().lines[0]!.spans[0]!;
    expect([describeColor(rich.fg), describeColor(rich.bg), rich.attributes & INVERSE]).toEqual(['#1c1f25', '#79b4cf', 0]);
  });
});

describe('table', () => {
  function Files({ onSubmit }: { onSubmit?: (i: number) => void }) {
    const [selected, setSelected] = useState(0);
    return (
      <Table
        columns={[
          { title: 'Name', width: 10 },
          { title: 'Size', width: 6, align: 'right' },
        ]}
        rows={[{ cells: ['report.pdf', '120 KB'] }, { cells: ['a-very-long-name.txt', '4 KB'], tones: [undefined, 'text-muted'] }]}
        selected={selected}
        onChange={setSelected}
        onSubmit={onSubmit}
        focused
      />
    );
  }

  test('draws a header, a rule and the rows, cutting what does not fit', async () => {
    expect((await renderUi(<Files />)).lines()).toEqual(['  Name          Size', '─'.repeat(20), '▸ report.pdf  120 KB', '  a-very-lo…    4 KB']);
  });

  test('moves the selected row with ↑↓ and chooses it with Enter', async () => {
    const chosen: number[] = [];
    const view = await renderUi(<Files onSubmit={(i) => chosen.push(i)} />);
    await view.press(KEY.down, KEY.enter);
    expect(view.lines()[3]).toMatch(/^▸ a-very/);
    expect(chosen).toEqual([1]);
    await view.press(KEY.up);
    expect(view.lines()[2]).toMatch(/^▸ report/);
  });
});

describe('text field', () => {
  function Field({ focused = true, onSubmit }: { focused?: boolean; onSubmit?: (v: string) => void }) {
    const [value, setValue] = useState('');
    return <TextField value={value} onChange={setValue} onSubmit={onSubmit} placeholder="Type your name" focused={focused} width={20} />;
  }

  test('shows its placeholder while empty', async () => {
    expect((await renderUi(<Field focused={false} />)).lines()[0]).toBe(' Type your name');
  });

  test('takes every printable key, q and digits included, and edits at the cursor', async () => {
    const submitted: string[] = [];
    const view = await renderUi(<Field onSubmit={(v) => submitted.push(v)} />);
    await view.press('q', '1', '?', 'x');
    expect(view.lines()[0]).toBe(' q1?x');
    await view.press(KEY.backspace, KEY.left, KEY.left, 'A', KEY.end, '!');
    expect(view.lines()[0]).toBe(' qA1?!');
    await view.press(KEY.home, KEY.delete);
    expect(view.lines()[0]).toBe(' A1?!');
    await view.press(KEY.enter);
    expect(submitted).toEqual(['A1?!']);
  });

  test('takes a paste whole', async () => {
    const view = await renderUi(<Field />);
    await view.run(() => view.setup.mockInput.pasteBracketedText('Ada Lovelace'));
    expect(view.lines()[0]).toBe(' Ada Lovelace');
  });

  test('takes nothing without the focus', async () => {
    const view = await renderUi(<Field focused={false} />);
    await view.press('a', 'b');
    expect(view.lines()[0]).toBe(' Type your name');
  });

  test('keeps the cursor in view when the text is longer than the field', async () => {
    const view = await renderUi(<Field />);
    await view.press(...'abcdefghijklmnopqrstuvwxyz');
    const shown = view.lines()[0]!;
    expect(shown.length).toBeLessThanOrEqual(19);
    expect(shown).toMatch(/xyz$/);
    await view.press(KEY.home);
    expect(view.lines()[0]).toMatch(/^ abcdefghijklmnop/);
  });

  test("shows the terminal's cursor in the accent colour where the terminal has colours", async () => {
    const view = await renderUi(<Field />, { depth: 'truecolor' });
    await view.press('a', 'b', KEY.left);
    const cursor = view.setup.renderer.getCursorState();
    expect([cursor.visible, cursor.x, cursor.y]).toEqual([true, 3, 1]);
    expect(describeColor(cursor.color)).toBe('#79b4cf');
  });

  test('draws its cursor itself, in reverse video, in 16 colours and without colour', async () => {
    const view = await renderUi(<Field />);
    await view.press('a', 'b', KEY.left);
    expect(view.setup.renderer.getCursorState().visible).toBe(false);
    const cells = view.spans().lines[0]!.spans.filter((span) => span.attributes & INVERSE);
    expect(cells.map((span) => span.text)).toEqual(['b']);
    await view.press(KEY.end);
    // After the last character, the cursor is a blank cell in reverse video.
    const after = view.spans().lines[0]!.spans;
    const at = after.findIndex((span) => span.attributes & INVERSE);
    expect(after.slice(0, at).map((span) => span.text).join('')).toBe(' ab');
    expect(after[at]!.text).toBe(' ');
  });
});

describe('checkbox', () => {
  function Box({ label = 'Send me the notes' }: { label?: string }) {
    const [checked, setChecked] = useState(false);
    return <Checkbox checked={checked} onChange={setChecked} label={label} focused />;
  }

  test('ticks and unticks with Space or Enter, or a click', async () => {
    const view = await renderUi(<Box />);
    expect(view.frame()).toBe('[ ] Send me the notes');
    await view.press(KEY.space);
    expect(view.frame()).toBe('[✓] Send me the notes');
    await view.press(KEY.enter);
    expect(view.frame()).toBe('[ ] Send me the notes');
    await view.click(1, 0);
    expect(view.frame()).toBe('[✓] Send me the notes');
  });

  test('draws its check with [x] in ASCII', async () => {
    const view = await renderUi(<Box label="ASCII" />, { ascii: true });
    await view.press(KEY.space);
    expect(view.frame()).toBe('[x] ASCII');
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

  test('change the open tab with ← → (and wrap around), Home and End, or a click', async () => {
    const view = await renderUi(<Three />);
    expect(view.lines()).toEqual([' Lists   Inputs   Feedback', 'open: 0']);
    await view.press(KEY.right, 'l');
    expect(view.frame()).toContain('open: 2');
    await view.press(KEY.right);
    expect(view.frame()).toContain('open: 0');
    await view.press(KEY.left, 'h');
    expect(view.frame()).toContain('open: 1');
    await view.press(KEY.end);
    expect(view.frame()).toContain('open: 2');
    await view.click(2, 0);
    expect(view.frame()).toContain('open: 0');
  });
});

describe('dialog', () => {
  test('draws a framed box with its title, its body and its buttons', async () => {
    const view = await renderUi(
      <Dialog title="Delete the draft?" width={40} actions={['Cancel', 'Delete']} danger={1} onCancel={() => undefined}>
        <T>This cannot be undone.</T>
      </Dialog>,
    );
    expect(view.lines()).toEqual([
      '┌ Delete the draft? ───────────────────┐',
      '│                                      │',
      '│ This cannot be undone.               │',
      '│                                      │',
      '│               [ Cancel ]  [ Delete ] │',
      '│                                      │',
      '└──────────────────────────────────────┘',
    ]);
  });

  test('moves between buttons with ← → or Tab, confirms with Enter, cancels with Esc; a click presses a button', async () => {
    const events: string[] = [];
    const view = await renderUi(
      <Dialog title="Delete?" width={40} actions={['Cancel', 'Delete']} onChoose={(i) => events.push(`choose ${i}`)} onCancel={() => events.push('cancel')}>
        <T>Sure?</T>
      </Dialog>,
    );
    await view.press(KEY.enter);
    await view.press(KEY.right, KEY.enter);
    await view.press(KEY.tab, KEY.space);
    await view.press(KEY.shiftTab, KEY.enter);
    await view.press(KEY.escape);
    await view.click(30, 4);
    expect(events).toEqual(['choose 0', 'choose 1', 'choose 0', 'choose 1', 'cancel', 'choose 1']);
  });

  test('hides what lies beneath it, with or without colours', async () => {
    for (const depth of ['none', 'truecolor'] as const) {
      const view = await renderUi(
        <box width={30} height={5}>
          <T>{'x'.repeat(150)}</T>
          <box position="absolute" top={1} left={2}>
            <Dialog title="Over" width={20} onCancel={() => undefined}>
              <T>Body</T>
            </Dialog>
          </box>
        </box>,
        { depth },
      );
      expect(view.lines().slice(1, 4)).toEqual(['xx┌ Over ────────────┐xxxxxxxx','xx│                  │xxxxxxxx', 'xx│ Body             │xxxxxxxx']);
    }
  });
});

describe('progress bar', () => {
  test('fills its track in proportion to its value, with the percentage', async () => {
    expect((await renderUi(<ProgressBar value={0.6} width={25} />)).frame()).toBe(`${'█'.repeat(12)}${'░'.repeat(8)}  60%`);
    expect((await renderUi(<ProgressBar value={1.4} width={15} />)).frame()).toBe(`${'█'.repeat(10)} 100%`);
    expect((await renderUi(<ProgressBar value={0.5} width={15} />, { ascii: true })).frame()).toBe('#####-----  50%');
  });
});

describe('spinner', () => {
  test('turns while active and shows its label alone when stopped', async () => {
    const running = await renderUi(<Spinner label="Working…" />);
    const first = running.frame();
    expect(first).toMatch(/^[⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏] Working…$/);
    await running.advance(100);
    expect(running.frame()).toMatch(/^[⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏] Working…$/);
    expect(running.frame()).not.toBe(first);
    expect((await renderUi(<Spinner label="Stopped" active={false} />)).frame()).toBe('  Stopped');
    const ascii = await renderUi(<Spinner label="Working..." />, { ascii: true });
    expect(ascii.frame()).toMatch(/^[|/\\-] Working\.\.\.$/);
  });
});

describe('notification', () => {
  test('shows its message in a framed box, and wraps a long one', async () => {
    expect((await renderUi(<Toast message="Saved." maxWidth={30} />)).lines()).toEqual(['┌────────┐', '│ Saved. │', '└────────┘']);
    expect((await renderUi(<Toast message="The settings could not be saved" maxWidth={20} />)).lines()).toEqual([
      '┌──────────────────┐',
      '│ The settings     │',
      '│ could not be     │',
      '│ saved            │',
      '└──────────────────┘',
    ]);
  });

  test('goes away by itself, and a new one replaces it', async () => {
    function Notifier() {
      const { toast, notify } = useToast(3000);
      const [count, setCount] = useState(1);
      return (
        <>
          <Button
            label="Notify"
            onPress={() => {
              notify(`Saved ${count}.`);
              setCount(count + 1);
            }}
            focused
          />
          {toast ? <Toast message={toast.message} maxWidth={30} /> : null}
        </>
      );
    }
    const view = await renderUi(<Notifier />);
    await view.press(KEY.enter);
    expect(view.frame()).toContain('│ Saved 1. │');
    await view.advance(2000);
    await view.press(KEY.enter);
    expect(view.frame()).toContain('│ Saved 2. │');
    // The second one counts its own three seconds.
    await view.advance(2000);
    expect(view.frame()).toContain('│ Saved 2. │');
    await view.advance(1000);
    expect(view.frame()).not.toContain('Saved');
  });
});

describe('the controls of the settings', () => {
  test('radio buttons change with ← → and Enter, or a click', async () => {
    function Theme() {
      const [value, setValue] = useState<'system' | 'dark' | 'light'>('system');
      const options = [
        { value: 'system', label: 'System' },
        { value: 'dark', label: 'Dark' },
        { value: 'light', label: 'Light' },
      ] as const;
      return <Choice options={options} value={value} onChange={setValue} focused />;
    }
    const view = await renderUi(<Theme />);
    expect(view.frame()).toBe('(•) System   ( ) Dark   ( ) Light');
    await view.press(KEY.right, KEY.right, KEY.right);
    expect(view.frame()).toBe('( ) System   ( ) Dark   (•) Light');
    await view.press(KEY.enter);
    expect(view.frame()).toBe('(•) System   ( ) Dark   ( ) Light');
    await view.click(15, 0);
    expect(view.frame()).toBe('( ) System   (•) Dark   ( ) Light');
  });

  test('a drop-down value steps through its choices', async () => {
    function Language() {
      const [value, setValue] = useState<'en' | 'fr'>('en');
      return (
        <Select
          options={[
            { value: 'en', label: 'English' },
            { value: 'fr', label: 'Français' },
          ]}
          value={value}
          onChange={setValue}
          focused
          width={10}
        />
      );
    }
    const view = await renderUi(<Language />);
    expect(view.frame()).toBe('[ English    ▾ ]');
    await view.press(KEY.right);
    expect(view.frame()).toBe('[ Français   ▾ ]');
    await view.press(KEY.left);
    expect(view.frame()).toBe('[ English    ▾ ]');
  });

  test('a button is pressed with Enter or Space, or a click', async () => {
    let pressed = 0;
    const view = await renderUi(<Button label="Restore the defaults" onPress={() => pressed++} focused />);
    expect(view.frame()).toBe('[ Restore the defaults ]');
    await view.press(KEY.enter, KEY.space, 'x');
    expect(pressed).toBe(2);
    await view.click(4, 0);
    expect(pressed).toBe(3);
  });
});
