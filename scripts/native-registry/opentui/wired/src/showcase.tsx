// A screen of every component of the registry, for the tests: the base components, each with a state of its own, and
// the agent components around a session that the demo plays. `focus` names the control that takes the keys. The
// dialog takes every key while it is open, so it is open only when it has the focus or when nothing has it.

import { useState } from 'react';
import { Composer } from './agent/components/composer.tsx';
import { Conversation } from './agent/components/conversation.tsx';
import { StatusLine } from './agent/components/status-line.tsx';
import { createDemoSource } from './agent/demo.ts';
import { isBusy } from './agent/events.ts';
import { AgentSession, useAgentSession } from './agent/session.tsx';
import { Button } from './components/button.tsx';
import { Checkbox } from './components/checkbox.tsx';
import { Choice, type Option } from './components/choice.tsx';
import { Dialog } from './components/dialog.tsx';
import { ProgressBar } from './components/progress-bar.tsx';
import { SelectList } from './components/select-list.tsx';
import { Select } from './components/select.tsx';
import { Spinner } from './components/spinner.tsx';
import { Table, type Column, type Row } from './components/table.tsx';
import { Tabs } from './components/tabs.tsx';
import { TextField } from './components/text-field.tsx';
import { Toast, useToast } from './components/toast.tsx';
import { Rule, T } from './ui.tsx';

export type Control =
  | 'tabs'
  | 'list'
  | 'table'
  | 'field'
  | 'checkbox'
  | 'radio'
  | 'select'
  | 'button'
  | 'dialog'
  | 'composer'
  | 'conversation'
  | 'approval';

type Size = 'small' | 'medium' | 'large';
type Fruit = 'apple' | 'pear';

const ITEMS = ['Inbox', 'Today', 'Upcoming'];
const COLUMNS: Column[] = [
  { title: 'Name', width: 10 },
  { title: 'Size', width: 6, align: 'right' },
];
const ROWS: Row[] = [{ cells: ['notes.md', '2 KB'] }, { cells: ['todo.md', '11 KB'], tones: [undefined, 'warning'] }];
const SIZES: Option<Size>[] = [
  { value: 'small', label: 'Small' },
  { value: 'medium', label: 'Medium' },
  { value: 'large', label: 'Large' },
];
const FRUITS: Option<Fruit>[] = [
  { value: 'apple', label: 'Apple' },
  { value: 'pear', label: 'Pear' },
];

function Base({ focus, width }: { focus: Control | undefined; width: number }) {
  const [tab, setTab] = useState(0);
  const [item, setItem] = useState(0);
  const [row, setRow] = useState(0);
  const [name, setName] = useState('');
  const [ticked, setTicked] = useState(false);
  const [size, setSize] = useState<Size>('small');
  const [fruit, setFruit] = useState<Fruit>('apple');
  const [answer, setAnswer] = useState('open');
  const { toast, notify } = useToast(60_000);
  return (
    <box flexDirection="column" width={width} alignItems="flex-start">
      <Tabs tabs={['Lists', 'Inputs']} selected={tab} onChange={setTab} focused={focus === 'tabs'} />
      <T>{`tab ${tab}`}</T>
      <SelectList items={ITEMS} selected={item} onChange={setItem} onSubmit={(i) => notify(`Opened ${ITEMS[i] ?? ''}`, 'success')} focused={focus === 'list'} width={20} />
      <Table columns={COLUMNS} rows={ROWS} selected={row} onChange={setRow} focused={focus === 'table'} />
      <TextField value={name} onChange={setName} placeholder="Type your name" focused={focus === 'field'} width={24} />
      <Checkbox checked={ticked} onChange={setTicked} label="Send me the notes" focused={focus === 'checkbox'} />
      <Choice options={SIZES} value={size} onChange={setSize} focused={focus === 'radio'} />
      <Select options={FRUITS} value={fruit} onChange={setFruit} focused={focus === 'select'} width={12} />
      <ProgressBar value={0.6} width={30} />
      <Spinner label="Working" />
      <Spinner label="Stopped" active={false} />
      <Button label="Save" onPress={() => notify('Saved.')} focused={focus === 'button'} />
      {toast ? <Toast message={toast.message} tone={toast.tone} maxWidth={40} /> : null}
      {focus === undefined || focus === 'dialog' ? (
        <Dialog title="Delete the draft?" width={40} actions={['Cancel', 'Delete']} danger={1} onChoose={(i) => setAnswer(`chose ${i}`)} onCancel={() => setAnswer('cancelled')}>
          <T>{`The dialog is ${answer}.`}</T>
        </Dialog>
      ) : (
        <T>{`The dialog is ${answer}.`}</T>
      )}
    </box>
  );
}

function Agent({ focus, width }: { focus: Control | undefined; width: number }) {
  const session = useAgentSession();
  const c = session.conversation;
  return (
    <box flexDirection="column" width={width}>
      <Conversation
        conversation={c}
        width={width}
        height={30}
        now={session.now}
        open={session.open}
        onToggle={session.toggle}
        focused={focus === 'conversation'}
        approvalFocused={focus === 'approval'}
        onAnswer={session.answer}
      />
      <Rule width={width} />
      <Composer
        value={session.draft}
        onChange={session.setDraft}
        onSubmit={session.send}
        recall={session.history.at(-1)}
        placeholder="Write a message"
        busy={isBusy(c)}
        focused={focus === 'composer'}
        width={width}
      />
      <StatusLine model={session.model} usage={c.usage} status={c.status} />
    </box>
  );
}

export function Showcase({ focus, width = 76 }: { focus?: Control; width?: number }) {
  return (
    <box flexDirection="column" width={width}>
      <Base focus={focus} width={width} />
      <AgentSession source={createDemoSource}>
        <Agent focus={focus} width={width} />
      </AgentSession>
    </box>
  );
}
